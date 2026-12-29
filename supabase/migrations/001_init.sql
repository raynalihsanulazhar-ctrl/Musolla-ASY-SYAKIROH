create table roles(name text primary key);
create table role_permissions(role text references roles on delete cascade,permission text,primary key(role,permission));
insert into roles values('super_admin'),('ketua_dkm'),('sekretaris'),('bendahara'),('admin_konten'),('pengelola_tpa'),('pengelola_inventaris'),('petugas_layanan');
insert into role_permissions values('bendahara','finance.write'),('bendahara','donation.verify'),('ketua_dkm','finance.write'),('ketua_dkm','finance.approve'),('sekretaris','content.write'),('sekretaris','service.write'),('admin_konten','content.write'),('petugas_layanan','service.write');
create table profiles(id uuid primary key references auth.users on delete cascade,role text references roles,active boolean not null default true,created_at timestamptz default now());
create function new_user() returns trigger language plpgsql security definer set search_path=public as $$begin insert into profiles(id) values(new.id);return new;end$$;
create trigger on_user after insert on auth.users for each row execute function new_user();
create function can(p text) returns boolean language sql stable security definer set search_path=public as $$
 select exists(select 1 from profiles u where u.id=auth.uid() and u.active and (u.role='super_admin' or exists(select 1 from role_permissions r where r.role=u.role and r.permission=p)))$$;

create table mosque_settings(id int primary key default 1 check(id=1),latitude float8 default -6.2383,longitude float8 default 106.9756,fajr_angle float8 default 20,isha_angle float8 default 18,ihtiyat int default 2,bank_account text);
insert into mosque_settings default values;
create table announcements(id uuid primary key default gen_random_uuid(),title text not null,body text not null,publish_at timestamptz default now(),created_at timestamptz default now());
create table donations(id uuid primary key default gen_random_uuid(),fund text not null check(fund in('operasional','pembangunan','jumat','wakaf','zakat','sosial')),amount bigint not null check(amount between 1000 and 1000000000),donor_name text check(length(donor_name)<=80),proof_path text not null,status text not null default 'menunggu' check(status in('menunggu','terverifikasi','ditolak')),created_at timestamptz default now());
create table financial_transactions(id uuid primary key default gen_random_uuid(),date date not null default (now() at time zone 'Asia/Jakarta')::date,direction text not null check(direction in('masuk','keluar')),fund text not null check(fund in('operasional','pembangunan','jumat','wakaf','zakat','sosial')),amount bigint not null check(amount>0),description text not null,status text not null default 'menunggu' check(status in('menunggu','disetujui','dibatalkan')),donation_id uuid unique references donations,created_by uuid default auth.uid(),created_at timestamptz default now());
create table service_requests(id uuid primary key default gen_random_uuid(),ticket text unique not null default 'AS-'||upper(substr(replace(gen_random_uuid()::text,'-',''),1,10)),kind text not null,name text not null check(length(name)<=80),phone text not null check(length(phone)<=20),detail text not null check(length(detail)<=2000),status text not null default 'menunggu' check(status in('menunggu','diproses','selesai','ditolak')),created_at timestamptz default now());
create table audit_logs(id bigint generated always as identity primary key,actor uuid,table_name text,action text,old jsonb,new jsonb,created_at timestamptz default now());

create function guard_tx() returns trigger language plpgsql security definer set search_path=public as $$begin
 if tg_op='UPDATE' then
  if new.direction<>old.direction or new.created_by is distinct from old.created_by or new.donation_id is distinct from old.donation_id then raise exception 'Kolom tidak boleh diubah';end if;
 else new.created_by:=auth.uid();end if;
 if not can('finance.approve') and new.status<>'dibatalkan' then new.status:=case when new.direction='masuk' then 'disetujui' else 'menunggu' end;
 elsif tg_op='INSERT' and new.direction='masuk' then new.status:='disetujui';end if;
 return new;end$$;
create trigger guard before insert or update on financial_transactions for each row execute function guard_tx();
create function verify_donation() returns trigger language plpgsql security definer set search_path=public as $$begin
 if old.status<>'menunggu' or new.amount<>old.amount or new.fund<>old.fund then raise exception 'Donasi sudah final';end if;
 if new.status='terverifikasi' then insert into financial_transactions(direction,fund,amount,description,donation_id) values('masuk',new.fund,new.amount,'Donasi terverifikasi',new.id);end if;
 return new;end$$;
create trigger verify before update on donations for each row execute function verify_donation();
create function audit() returns trigger language plpgsql security definer set search_path=public as $$begin
 insert into audit_logs(actor,table_name,action,old,new) values(auth.uid(),tg_table_name,tg_op,to_jsonb(old),to_jsonb(new));return null;end$$;
create trigger a1 after insert or update or delete on financial_transactions for each row execute function audit();
create trigger a2 after update on donations for each row execute function audit();
create trigger a3 after insert or update or delete on announcements for each row execute function audit();
create trigger a4 after update on service_requests for each row execute function audit();
create trigger a5 after update on profiles for each row execute function audit();

do $$declare t text;begin foreach t in array array['roles','role_permissions','profiles','mosque_settings','announcements','donations','financial_transactions','service_requests','audit_logs'] loop execute format('alter table %I enable row level security',t);end loop;end$$;
create policy r on roles for all using(can('admin')) with check(can('admin'));
create policy rp on role_permissions for all using(can('admin')) with check(can('admin'));
create policy p1 on profiles for select using(id=auth.uid() or can('admin'));
create policy p2 on profiles for update using(can('admin')) with check(can('admin'));
create policy s1 on mosque_settings for select using(true);
create policy s2 on mosque_settings for update using(can('admin'));
create policy n1 on announcements for select using(publish_at<=now() or can('content.write'));
create policy n2 on announcements for all using(can('content.write')) with check(can('content.write'));
create policy d1 on donations for insert with check(status='menunggu');
create policy d2 on donations for select using(can('donation.verify'));
create policy d3 on donations for update using(can('donation.verify'));
create policy f1 on financial_transactions for select using(can('finance.write') or can('finance.approve'));
create policy f2 on financial_transactions for insert with check(can('finance.write'));
create policy f3 on financial_transactions for update using(can('finance.write') or can('finance.approve'));
create policy v1 on service_requests for select using(can('service.write'));
create policy v2 on service_requests for update using(can('service.write'));
create policy l1 on audit_logs for select using(can('admin'));
create function submit_request(p_kind text,p_name text,p_phone text,p_detail text) returns text language sql security definer set search_path=public as $$insert into service_requests(kind,name,phone,detail) values(p_kind,p_name,p_phone,p_detail) returning ticket$$;
create function check_request(p_ticket text) returns text language sql stable security definer set search_path=public as $$select status from service_requests where ticket=p_ticket$$;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('proofs','proofs',false,2000000,array['image/jpeg','image/png','application/pdf']);
create policy up on storage.objects for insert with check(bucket_id='proofs');
create policy see on storage.objects for select using(bucket_id='proofs' and public.can('donation.verify'));
