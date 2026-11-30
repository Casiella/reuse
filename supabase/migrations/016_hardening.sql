-- ReUse · migrasi 016 · pengerasan kecil dari Supabase Security Advisor
-- pg_net dipindah keluar dari skema public (fungsi http_post tetap di skema net)
drop extension if exists pg_net;
create schema if not exists extensions;
create extension if not exists pg_net schema extensions;
-- Status blokir antar dua pengguna lain tidak boleh dicek dari aplikasi (dipakai trigger saja)
revoke execute on function public.blocked_between(uuid, uuid) from authenticated;
