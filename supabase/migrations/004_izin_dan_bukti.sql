-- Izin akses tabel (Supabase proyek baru tidak memberikannya otomatis)
grant usage on schema public to anon,authenticated,service_role;
grant select on mosque_settings,announcements,events to anon;
grant insert on donations to anon;
grant select,insert,update,delete on roles,role_permissions,profiles,mosque_settings,announcements,events,donations,financial_transactions,service_requests to authenticated;
grant select on audit_logs to authenticated;
grant all on all tables in schema public to service_role;
grant execute on function can(text),submit_request(text,text,text,text),check_request(text) to anon,authenticated;
-- Bukti transaksi kas
alter table financial_transactions add column if not exists proof_path text;
create policy see_kas on storage.objects for select using(bucket_id='proofs' and name like 'kas-%' and (public.can('finance.write') or public.can('finance.approve')));
