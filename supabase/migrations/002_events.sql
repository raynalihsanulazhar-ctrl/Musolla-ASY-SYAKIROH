create table events(id uuid primary key default gen_random_uuid(),title text not null,category text not null,date date not null,time time,location text,contact text,description text,status text not null default 'terjadwal' check(status in('terjadwal','selesai','dibatalkan')),poster_url text,created_at timestamptz default now());
create index on events(date);
alter table events enable row level security;
create policy e1 on events for select using(true);
create policy e2 on events for all using(public.can('content.write')) with check(public.can('content.write'));
create trigger a6 after insert or update or delete on events for each row execute function audit();
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('posters','posters',true,2000000,array['image/jpeg','image/png']);
create policy poster_up on storage.objects for insert with check(bucket_id='posters' and public.can('content.write'));
