-- ReUse · migrasi 015 · notifikasi push (Web Push)
-- Alur: trigger database → net.http_post ke Edge Function "push" (dengan kode rahasia) → Web Push ke HP/laptop.
-- Kunci VAPID & kode rahasia dibuat otomatis oleh sistem, disimpan di skema privat (tidak bisa dibaca aplikasi).

do $$ begin create extension if not exists pg_net; exception when others then raise notice 'pg_net tidak tersedia: %', sqlerrm; end $$;
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table if not exists private.push_cfg (
  id            int primary key default 1 check (id = 1),
  secret        text not null default encode(extensions.gen_random_bytes(24), 'hex'),
  fn_url        text not null,
  vapid_public  text,
  vapid_private text
);
insert into private.push_cfg (fn_url) values ('https://bztmvkbwqxgscximthcn.supabase.co/functions/v1/push')
on conflict (id) do nothing;

-- Langganan notifikasi per perangkat
create table if not exists public.push_subscriptions (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  endpoint   text not null unique check (char_length(endpoint) <= 1000 and endpoint like 'https://%'),
  p256dh     text not null check (char_length(p256dh) <= 200),
  auth       text not null check (char_length(auth) <= 100),
  created_at timestamptz not null default now()
);
create index if not exists push_subs_user_idx on public.push_subscriptions (user_id);
alter table public.push_subscriptions enable row level security;
drop policy if exists "push: milik sendiri" on public.push_subscriptions;
create policy "push: milik sendiri" on public.push_subscriptions for select to authenticated using (user_id = auth.uid());
drop policy if exists "push: daftar" on public.push_subscriptions;
create policy "push: daftar" on public.push_subscriptions for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "push: hapus" on public.push_subscriptions;
create policy "push: hapus" on public.push_subscriptions for delete to authenticated using (user_id = auth.uid());
grant select, insert, delete on public.push_subscriptions to authenticated;
revoke all on public.push_subscriptions from anon;

-- Satu perangkat (endpoint) hanya milik satu akun: daftar ulang memindahkan kepemilikan
create or replace function public.push_subscribe(p_endpoint text, p_p256dh text, p_auth text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Masuk dulu'; end if;
  delete from public.push_subscriptions where endpoint = p_endpoint;
  insert into public.push_subscriptions (user_id, endpoint, p256dh, auth) values (auth.uid(), p_endpoint, p_p256dh, p_auth);
end $$;
revoke all on function public.push_subscribe(text, text, text) from public, anon;
grant execute on function public.push_subscribe(text, text, text) to authenticated;

-- Hanya untuk Edge Function (service role)
create or replace function public.push_config() returns jsonb
language sql stable security definer set search_path = public, private as $$
  select jsonb_build_object('secret', secret, 'vapid_public', vapid_public, 'vapid_private', vapid_private) from private.push_cfg where id = 1
$$;
create or replace function public.push_save_vapid(p_pub text, p_priv text) returns void
language plpgsql security definer set search_path = public, private as $$
begin
  update private.push_cfg set vapid_public = p_pub, vapid_private = p_priv where id = 1 and vapid_public is null;
  insert into public.settings (key, value) values ('vapid_public', to_jsonb((select vapid_public from private.push_cfg where id = 1)))
  on conflict (key) do update set value = excluded.value;
end $$;
revoke all on function public.push_config(), public.push_save_vapid(text, text) from public, anon, authenticated;
grant execute on function public.push_config(), public.push_save_vapid(text, text) to service_role;

-- Kirim notifikasi (tidak pernah menggagalkan transaksi utama)
create or replace function public.push_send(p_user uuid, p_title text, p_body text, p_url text, p_tag text) returns void
language plpgsql security definer set search_path = public, private as $$
declare c private.push_cfg;
begin
  if p_user is null or not exists (select 1 from public.push_subscriptions where user_id = p_user) then return; end if;
  select * into c from private.push_cfg where id = 1;
  perform net.http_post(url := c.fn_url,
    body := jsonb_build_object('user_id', p_user, 'title', left(p_title, 80), 'body', left(coalesce(p_body, ''), 160), 'url', p_url, 'tag', p_tag),
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-push-secret', c.secret),
    timeout_milliseconds := 5000);
exception when others then
  raise warning 'push_send gagal: %', sqlerrm;
end $$;
revoke all on function public.push_send(uuid, text, text, text, text) from public, anon, authenticated;

-- Pemicu notifikasi
create or replace function public.push_on_event() returns trigger
language plpgsql security definer set search_path = public as $$
declare cv record; who text; other uuid;
begin
  if tg_table_name = 'messages' then
    select c.*, i.title as item_title into cv from public.conversations c left join public.items i on i.id = c.item_id where c.id = new.conversation_id;
    other := case when cv.buyer_id = new.sender then cv.seller_id else cv.buyer_id end;
    select name into who from public.profiles where id = new.sender;
    perform public.push_send(other, coalesce(who, 'Pesan baru') || ' · ' || coalesce(cv.item_title, 'ReUse'),
      case when new.image_path is not null and new.body = '📷 Foto' then '📷 Mengirim foto' else new.body end,
      '/?open=chat&id=' || new.conversation_id, 'chat-' || new.conversation_id);
  elsif tg_table_name = 'deals' then
    select c.* into cv from public.conversations c where c.id = new.conversation_id;
    if tg_op = 'INSERT' then
      other := case when cv.buyer_id = new.proposer then cv.seller_id else cv.buyer_id end;
      perform public.push_send(other, 'Ajakan COD baru', new.place || ' · ' || to_char(new.meet_at at time zone 'Asia/Jakarta', 'DD/MM HH24:MI'),
        '/?open=chat&id=' || new.conversation_id, 'deal-' || new.id);
    elsif new.status is distinct from old.status and new.status in ('accepted','declined') then
      perform public.push_send(new.proposer, case when new.status = 'accepted' then 'Ajakan COD diterima ✓' else 'Ajakan COD ditolak' end,
        new.place, '/?open=chat&id=' || new.conversation_id, 'deal-' || new.id);
    end if;
  elsif tg_table_name = 'items' then
    if new.status = 'done' and old.status <> 'done' and new.taken_by is not null then
      perform public.push_send(new.taken_by, '“' || new.title || '” sudah jadi milikmu', 'Beri rating penjual di Profil.', '/?open=profile', 'done-' || new.id);
    end if;
  elsif tg_table_name = 'reviews' then
    perform public.push_send(new.seller, 'Kamu dapat rating ' || new.stars || '★', coalesce(new.comment, 'Dari pembeli barangmu.'), '/?open=profile', 'review-' || new.id);
  elsif tg_table_name = 'reports' then
    if tg_op = 'INSERT' then
      perform public.push_send(a.user_id, case when new.reason = 'Bantuan' then 'Pertanyaan baru ke admin' else 'Komplain baru: ' || new.reason end,
        left(coalesce(new.detail, ''), 100), '/?open=admin', 'report-' || new.id) from public.admins a;
    elsif new.status is distinct from old.status or new.admin_note is distinct from old.admin_note then
      perform public.push_send(new.reporter,
        case when new.reason = 'Bantuan' then 'Admin menjawab pertanyaanmu' else 'Komplainmu ' || case new.status when 'process' then 'sedang diproses' when 'resolved' then 'selesai' when 'rejected' then 'ditolak' else 'diperbarui' end end,
        coalesce(new.admin_note, ''), '/?open=profile', 'report-' || new.id);
    end if;
  elsif tg_table_name = 'payments' then
    if old.status = 'pending' and new.status <> 'pending' then
      perform public.push_send(new.owner,
        case when new.status = 'approved' then case when new.kind = 'sundul' then 'Sundul aktif 24 jam' else 'Pembayaran disetujui, barangmu tampil' end
             else 'Pembayaran ditolak' end,
        coalesce(new.note, ''), '/?open=item&id=' || new.item_id, 'pay-' || new.id);
    end if;
  end if;
  return null;
exception when others then
  raise warning 'push_on_event gagal: %', sqlerrm;
  return null;
end $$;
revoke all on function public.push_on_event() from public, anon, authenticated;

drop trigger if exists messages_push on public.messages;
create trigger messages_push after insert on public.messages for each row execute function public.push_on_event();
drop trigger if exists deals_push on public.deals;
create trigger deals_push after insert or update of status on public.deals for each row execute function public.push_on_event();
drop trigger if exists items_push on public.items;
create trigger items_push after update of status on public.items for each row execute function public.push_on_event();
drop trigger if exists reviews_push on public.reviews;
create trigger reviews_push after insert on public.reviews for each row execute function public.push_on_event();
drop trigger if exists reports_push on public.reports;
create trigger reports_push after insert or update on public.reports for each row execute function public.push_on_event();
drop trigger if exists payments_push on public.payments;
create trigger payments_push after update on public.payments for each row execute function public.push_on_event();
