-- ReUse · migrasi 014 · keamanan & kepercayaan
--  1. Verifikasi email sungguhan (bukti klik link/kode dari email), kampus wajib sesuai domain email
--  2. Persetujuan Ketentuan & Privasi
--  3. Tangguhkan akun (admin) & blokir pengguna (siapa saja)
--  4. Edit barang aman (kampus/pemilik tidak bisa diubah)
--  5. Komplain dengan foto bukti + isi chat (atas izin pelapor) + tiket bantuan ke admin
--  6. Bayar otomatis hanya berlaku untuk QRIS demo
--  7. Favorit, foto di chat
-- Aman dijalankan ulang.

-- =========================================================
-- 1. VERIFIKASI & KAMPUS
-- =========================================================
alter table public.profiles add column if not exists verified_at    timestamptz;
alter table public.profiles add column if not exists suspended_at   timestamptz;
alter table public.profiles add column if not exists suspend_reason text check (char_length(suspend_reason) <= 200);
alter table public.profiles add column if not exists terms_at       timestamptz;
grant select (verified_at, suspended_at) on public.profiles to authenticated;

-- Domain email cocok dengan kampus (boleh subdomain, mis. mail.unpad.ac.id → unpad.ac.id)
create or replace function public.email_campus_ok(p_email text, p_campus text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.campuses c
                 where c.id = p_campus
                   and (lower(split_part(p_email, '@', 2)) = lower(c.domain)
                        or lower(split_part(p_email, '@', 2)) like '%.' || lower(c.domain)))
$$;

-- Sesi ini dibuka lewat link/kode yang dikirim ke email → terbukti pemilik email
create or replace function public.email_proven() returns boolean
language sql stable set search_path = public as $$
  select exists (select 1 from jsonb_array_elements(
                   case when jsonb_typeof(auth.jwt() -> 'amr') = 'array' then auth.jwt() -> 'amr' else '[]'::jsonb end) e
                 where e ->> 'method' in ('otp','magiclink','email/signup','recovery','email_change','invite'))
$$;

-- Wajib verifikasi email: dinyalakan admin setelah SMTP sendiri terpasang
-- (tanpa SMTP sendiri, Supabase hanya mengirim email ke anggota tim proyek)
insert into public.settings (key, value) values ('require_verified', 'false'::jsonb) on conflict (key) do nothing;
create or replace function public.require_verified() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select value = 'true'::jsonb from public.settings where key = 'require_verified'), false)
$$;

-- Boleh bertransaksi: email terverifikasi (bila diwajibkan), kampus sesuai, setuju ketentuan, tidak ditangguhkan
create or replace function public.can_act() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles p
                 where p.id = auth.uid() and (p.verified_at is not null or not public.require_verified())
                   and p.suspended_at is null
                   and p.terms_at is not null and public.email_campus_ok(p.email, p.campus))
$$;

create or replace function public.profiles_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if coalesce(current_setting('reuse.sys', true), '') = '1' or auth.uid() is null then return new; end if;
  if tg_op = 'INSERT' then
    new.email := lower(coalesce(auth.jwt() ->> 'email', new.email));
    new.suspended_at := null; new.suspend_reason := null;
    new.verified_at := case when public.email_proven() then now() else null end;
    if new.terms_at is null then raise exception 'Setujui Ketentuan & Kebijakan Privasi dulu'; end if;
    new.terms_at := now();
  else
    if new.email <> old.email then raise exception 'Email tidak bisa diubah'; end if;
    if new.verified_at is distinct from old.verified_at or new.suspended_at is distinct from old.suspended_at
       or new.suspend_reason is distinct from old.suspend_reason then
      raise exception 'Status akun hanya bisa diubah sistem';
    end if;
    if new.terms_at is distinct from old.terms_at then
      if new.terms_at is null then raise exception 'Persetujuan tidak bisa dicabut di sini'; end if;
      new.terms_at := now();
    end if;
  end if;
  if (tg_op = 'INSERT' or new.campus is distinct from old.campus)
     and not public.email_campus_ok(new.email, new.campus) then
    raise exception 'Kampus harus sesuai domain email kampusmu';
  end if;
  return new;
end $$;
drop trigger if exists profiles_guard_trg on public.profiles;
create trigger profiles_guard_trg before insert or update on public.profiles
  for each row execute function public.profiles_guard();

-- Dipanggil aplikasi setelah masuk lewat link/kode email
create or replace function public.verify_me() returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return false; end if;
  if public.email_proven() then
    perform set_config('reuse.sys', '1', true);
    update public.profiles set verified_at = coalesce(verified_at, now()) where id = auth.uid();
    perform set_config('reuse.sys', '', true);
  end if;
  return exists (select 1 from public.profiles where id = auth.uid() and verified_at is not null);
end $$;

-- Status akun sendiri (alasan tangguhan hanya untuk pemiliknya)
create or replace function public.my_account() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('verified', p.verified_at is not null, 'suspended_at', p.suspended_at,
                            'suspend_reason', p.suspend_reason, 'terms', p.terms_at is not null,
                            'campus_ok', public.email_campus_ok(p.email, p.campus),
                            'domain', split_part(p.email, '@', 2), 'required', public.require_verified())
  from public.profiles p where p.id = auth.uid()
$$;

-- Penjaga semua aksi tulis penting
create or replace function public.require_active() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or public.is_admin()
     or coalesce(current_setting('reuse.sys', true), '') = '1'
     or coalesce(current_setting('reuse.pay_trigger', true), '') = '1' then
    return new;
  end if;
  if tg_table_name = 'reports' then
    if new.reason = 'Bantuan' then return new; end if;
  end if;
  if not public.can_act() then
    if exists (select 1 from public.profiles where id = auth.uid() and suspended_at is not null) then
      raise exception 'Akunmu sedang ditangguhkan admin';
    elsif exists (select 1 from public.profiles where id = auth.uid() and terms_at is null) then
      raise exception 'Setujui Ketentuan & Kebijakan Privasi dulu';
    elsif exists (select 1 from public.profiles p where id = auth.uid() and not public.email_campus_ok(p.email, p.campus)) then
      raise exception 'Kampus di profilmu tidak sesuai domain email';
    end if;
    raise exception 'Verifikasi email kampusmu dulu';
  end if;
  return new;
end $$;

do $$ declare t text; begin
  foreach t in array array['items','conversations','messages','deals','payments','reviews','reports'] loop
    execute format('drop trigger if exists %I on public.%I', t || '_require_active', t);
    execute format('create trigger %I before insert on public.%I for each row execute function public.require_active()',
                   t || '_require_active', t);
  end loop;
end $$;
drop trigger if exists items_require_active_upd on public.items;
create trigger items_require_active_upd before update on public.items
  for each row execute function public.require_active();

-- =========================================================
-- 2. TANGGUHKAN AKUN (admin)
-- =========================================================
create or replace function public.owner_hidden(p_owner uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = p_owner and suspended_at is not null)
$$;

drop policy if exists "items: baca semua akun login" on public.items;
create policy "items: baca semua akun login" on public.items
  for select to authenticated using (
    (pay_status = 'approved' and not public.owner_hidden(owner)) or owner = auth.uid() or public.is_admin());

create or replace function public.admin_set_suspend(p_user uuid, p_reason text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Khusus admin'; end if;
  if exists (select 1 from public.admins where user_id = p_user) then raise exception 'Admin tidak bisa ditangguhkan'; end if;
  perform set_config('reuse.sys', '1', true);
  update public.profiles
     set suspended_at = case when p_reason is null then null else now() end,
         suspend_reason = left(p_reason, 200)
   where id = p_user;
  perform set_config('reuse.sys', '', true);
  if not found then raise exception 'Pengguna tidak ditemukan'; end if;
end $$;

drop function if exists public.admin_users();
create function public.admin_users()
returns table (id uuid, name text, email text, campus text, created_at timestamptz, items bigint, done bigint,
               is_admin boolean, verified boolean, suspended_at timestamptz, suspend_reason text, campus_ok boolean,
               reports_against bigint)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Khusus admin'; end if;
  return query
    select p.id, p.name, p.email, p.campus, p.created_at,
           (select count(*) from items i where i.owner = p.id),
           (select count(*) from items i where i.owner = p.id and i.status = 'done'),
           exists (select 1 from admins a where a.user_id = p.id),
           p.verified_at is not null, p.suspended_at, p.suspend_reason,
           public.email_campus_ok(p.email, p.campus),
           (select count(*) from reports r where r.target = p.id)
    from profiles p order by p.created_at desc;
end $$;

-- =========================================================
-- 3. BLOKIR PENGGUNA
-- =========================================================
create table if not exists public.blocks (
  blocker    uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  blocked    uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker, blocked),
  check (blocker <> blocked)
);
create index if not exists blocks_blocked_idx on public.blocks (blocked);
alter table public.blocks enable row level security;
drop policy if exists "blocks: milik sendiri" on public.blocks;
create policy "blocks: milik sendiri" on public.blocks for select to authenticated using (blocker = auth.uid());
drop policy if exists "blocks: blokir" on public.blocks;
create policy "blocks: blokir" on public.blocks for insert to authenticated with check (blocker = auth.uid());
drop policy if exists "blocks: buka blokir" on public.blocks;
create policy "blocks: buka blokir" on public.blocks for delete to authenticated using (blocker = auth.uid());
grant select, insert, delete on public.blocks to authenticated;
revoke all on public.blocks from anon;

create or replace function public.blocked_between(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.blocks where (blocker = a and blocked = b) or (blocker = b and blocked = a))
$$;

-- Apakah lawan bicara memblokirku / kublokir (tanpa membuka siapa memblokir siapa ke pihak lain)
create or replace function public.chat_blocked(p_conv uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.conversations c
                 where c.id = p_conv and auth.uid() in (c.buyer_id, c.seller_id)
                   and public.blocked_between(c.buyer_id, c.seller_id))
$$;

create or replace function public.no_block() returns trigger
language plpgsql security definer set search_path = public as $$
declare a uuid; b uuid;
begin
  if tg_table_name = 'conversations' then a := new.buyer_id; b := new.seller_id;
  else select c.buyer_id, c.seller_id into a, b from public.conversations c where c.id = new.conversation_id;
  end if;
  if public.blocked_between(a, b) then raise exception 'Tidak bisa menghubungi pengguna ini'; end if;
  return new;
end $$;
do $$ declare t text; begin
  foreach t in array array['conversations','messages','deals'] loop
    execute format('drop trigger if exists %I on public.%I', t || '_no_block', t);
    execute format('create trigger %I before insert on public.%I for each row execute function public.no_block()',
                   t || '_no_block', t);
  end loop;
end $$;

-- =========================================================
-- 4. EDIT BARANG
-- =========================================================
alter table public.items add column if not exists edited_at timestamptz;
create or replace function public.items_guard_edit() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if public.is_admin() or coalesce(current_setting('reuse.sys', true), '') = '1' then return new; end if;
  if new.owner <> old.owner or new.campus <> old.campus or new.created_at <> old.created_at then
    raise exception 'Pemilik, kampus, dan tanggal posting tidak bisa diubah';
  end if;
  if (new.title, new.description, new.price, new.mode, new.wish, new.category, new.condition, new.photos, new.cod, new.cod_place, new.area)
     is distinct from
     (old.title, old.description, old.price, old.mode, old.wish, old.category, old.condition, old.photos, old.cod, old.cod_place, old.area) then
    if old.status = 'done' then raise exception 'Barang yang sudah selesai tidak bisa diedit'; end if;
    new.edited_at := now();
  end if;
  return new;
end $$;
drop trigger if exists items_guard_edit_trg on public.items;
create trigger items_guard_edit_trg before update on public.items
  for each row execute function public.items_guard_edit();

-- =========================================================
-- 5. KOMPLAIN: BUKTI + TIKET BANTUAN
-- =========================================================
alter table public.reports alter column target drop not null;
alter table public.reports add column if not exists photos       text[] not null default '{}';
alter table public.reports add column if not exists include_chat boolean not null default false;
alter table public.reports add column if not exists chat_log     jsonb;
do $$ begin
  alter table public.reports drop constraint if exists reports_reason_check;
  alter table public.reports add constraint reports_reason_check check (reason in
    ('Penipuan','Barang tidak sesuai','Tidak datang saat COD','Kata-kata kasar','Konten tidak pantas','Lainnya','Bantuan'));
  alter table public.reports drop constraint if exists reports_photos_max;
  alter table public.reports add constraint reports_photos_max check (cardinality(photos) <= 3);
  alter table public.reports drop constraint if exists reports_help_shape;
  alter table public.reports add constraint reports_help_shape check (
    (reason = 'Bantuan' and target is null and item_id is null and conversation_id is null)
    or (reason <> 'Bantuan' and target is not null));
end $$;
drop index if exists public.reports_one_open;
create unique index reports_one_open on public.reports
  (reporter, coalesce(target, '00000000-0000-0000-0000-000000000000'::uuid),
   coalesce(item_id, '00000000-0000-0000-0000-000000000000'::uuid))
  where status in ('open','process');

drop policy if exists "reports: pengguna melapor" on public.reports;
create policy "reports: pengguna melapor" on public.reports
  for insert to authenticated with check (
    reporter = auth.uid() and status = 'open' and admin_note is null and decided_by is null
    and (target is null or target <> auth.uid())
    and not exists (select 1 from unnest(photos) ph where ph not like auth.uid()::text || '/%')
    and (item_id is null or exists (select 1 from public.items i where i.id = reports.item_id
                                    and (i.owner = reports.target or (i.owner = auth.uid() and i.taken_by = reports.target))))
    and (conversation_id is null or exists (select 1 from public.conversations c where c.id = reports.conversation_id
                                            and auth.uid() in (c.buyer_id, c.seller_id)
                                            and reports.target in (c.buyer_id, c.seller_id))));

create or replace function public.reports_before() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    new.item_title := (select title from public.items where id = new.item_id);
    new.created_at := now(); new.updated_at := now();
    new.chat_log := null;
    if new.include_chat and new.conversation_id is not null then
      select jsonb_agg(jsonb_build_object('me', t.sender = new.reporter, 'body', t.body, 'img', t.image_path, 'at', t.created_at) order by t.created_at)
        into new.chat_log
        from (select m.sender, m.body, m.image_path, m.created_at from public.messages m
              where m.conversation_id = new.conversation_id order by m.created_at desc limit 60) t;
    else
      new.include_chat := false;
    end if;
  else
    if new.reporter <> old.reporter or new.target is distinct from old.target or new.reason <> old.reason
       or new.detail is distinct from old.detail or new.item_title is distinct from old.item_title
       or new.created_at <> old.created_at or new.photos <> old.photos
       or new.chat_log is distinct from old.chat_log or new.include_chat <> old.include_chat then
      raise exception 'Hanya status dan catatan admin yang boleh diubah';
    end if;
    new.updated_at := now(); new.decided_by := auth.uid();
  end if;
  return new;
end $$;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('report-evidence', 'report-evidence', false, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = false;
drop policy if exists "evidence: upload ke folder sendiri" on storage.objects;
create policy "evidence: upload ke folder sendiri" on storage.objects for insert to authenticated
  with check (bucket_id = 'report-evidence' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "evidence: pemilik & admin lihat" on storage.objects;
create policy "evidence: pemilik & admin lihat" on storage.objects for select to authenticated
  using (bucket_id = 'report-evidence' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));

-- =========================================================
-- 6. BAYAR OTOMATIS HANYA UNTUK QRIS DEMO
-- =========================================================
create or replace function public.pay_auto() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select value = 'true'::jsonb from public.settings where key = 'pay_auto'), false)
     and coalesce((select value = 'true'::jsonb from public.settings where key = 'qris_demo'), false)
$$;

-- Memasang QRIS asli otomatis mematikan mode demo
create or replace function public.settings_after() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.key in ('qris_url','qris_payload') and jsonb_typeof(new.value) = 'string'
     and new.value is distinct from old.value
     and not (new.key = 'qris_payload' and new.value #>> '{}' like '%ID.REUSE.DEMO%') then
    update public.settings set value = 'false'::jsonb where key = 'qris_demo' and value <> 'false'::jsonb;
  end if;
  return new;
end $$;
drop trigger if exists settings_after_trg on public.settings;
create trigger settings_after_trg after update on public.settings
  for each row execute function public.settings_after();

create or replace function public.admin_pay_stats() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Khusus admin'; end if;
  return jsonb_build_object(
    'pending',  (select count(*) from payments where status = 'pending'),
    'approved', (select count(*) from payments where status = 'approved'),
    'revenue',  (select coalesce(sum(amount), 0) from payments where status = 'approved' and note is distinct from 'Otomatis'),
    'revenue_demo', (select coalesce(sum(amount), 0) from payments where status = 'approved' and note = 'Otomatis'),
    'sundul_paid',    (select count(*) from payments where status = 'approved' and kind = 'sundul'),
    'sundul_revenue', (select coalesce(sum(amount), 0) from payments where status = 'approved' and kind = 'sundul' and note is distinct from 'Otomatis'),
    'sundul_active',  (select count(*) from items where bumped_until > now() and status = 'available'),
    'reports_open',   (select count(*) from reports where status in ('open','process')),
    'pay_auto_active', public.pay_auto());
end $$;

-- =========================================================
-- 7. FAVORIT & FOTO DI CHAT
-- =========================================================
create table if not exists public.favorites (
  user_id    uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  item_id    uuid not null references public.items(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, item_id)
);
create index if not exists favorites_item_idx on public.favorites (item_id);
alter table public.favorites enable row level security;
drop policy if exists "favorites: milik sendiri" on public.favorites;
create policy "favorites: milik sendiri" on public.favorites for select to authenticated using (user_id = auth.uid());
drop policy if exists "favorites: simpan" on public.favorites;
create policy "favorites: simpan" on public.favorites for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "favorites: hapus" on public.favorites;
create policy "favorites: hapus" on public.favorites for delete to authenticated using (user_id = auth.uid());
grant select, insert, delete on public.favorites to authenticated;
revoke all on public.favorites from anon;

create or replace function public.fav_count(p_item uuid) returns int
language sql stable security definer set search_path = public as $$
  select count(*)::int from public.favorites where item_id = p_item
$$;

alter table public.messages add column if not exists image_path text check (char_length(image_path) <= 200);
create or replace function public.messages_check_image() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.image_path is not null and new.image_path not like new.conversation_id::text || '/' || new.sender::text || '-%' then
    raise exception 'Foto chat tidak valid';
  end if;
  return new;
end $$;
drop trigger if exists messages_check_image_trg on public.messages;
create trigger messages_check_image_trg before insert on public.messages
  for each row execute function public.messages_check_image();

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('chat-images', 'chat-images', false, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = false;
drop policy if exists "chatimg: peserta upload" on storage.objects;
create policy "chatimg: peserta upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'chat-images'
    and storage.filename(name) like auth.uid()::text || '-%'
    and exists (select 1 from public.conversations c
                where c.id::text = (storage.foldername(name))[1] and auth.uid() in (c.buyer_id, c.seller_id)));
drop policy if exists "chatimg: peserta & admin (bukti) lihat" on storage.objects;
create policy "chatimg: peserta & admin (bukti) lihat" on storage.objects for select to authenticated
  using (bucket_id = 'chat-images' and (
    exists (select 1 from public.conversations c
            where c.id::text = (storage.foldername(name))[1] and auth.uid() in (c.buyer_id, c.seller_id))
    or (public.is_admin() and exists (select 1 from public.reports r
            where r.conversation_id::text = (storage.foldername(name))[1] and r.include_chat))));

-- =========================================================
-- Hak akses fungsi
-- =========================================================
revoke execute on function public.profiles_guard(), public.require_active(), public.no_block(),
  public.items_guard_edit(), public.messages_check_image(), public.settings_after() from public, anon, authenticated;
revoke execute on function public.email_campus_ok(text, text), public.email_proven(), public.can_act(), public.require_verified(), public.verify_me(),
  public.my_account(), public.owner_hidden(uuid), public.admin_set_suspend(uuid, text), public.admin_users(),
  public.blocked_between(uuid, uuid), public.chat_blocked(uuid), public.fav_count(uuid) from public, anon;
grant execute on function public.email_campus_ok(text, text), public.email_proven(), public.can_act(), public.require_verified(), public.verify_me(),
  public.my_account(), public.owner_hidden(uuid), public.admin_set_suspend(uuid, text), public.admin_users(),
  public.blocked_between(uuid, uuid), public.chat_blocked(uuid), public.fav_count(uuid) to authenticated;
