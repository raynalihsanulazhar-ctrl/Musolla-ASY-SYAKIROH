alter table mosque_settings add column qris_url text, add column iqamah_menit int not null default 10;
alter table profiles add column email text;
update profiles p set email=u.email from auth.users u where u.id=p.id;
create or replace function new_user() returns trigger language plpgsql security definer set search_path=public as $$begin insert into profiles(id,email) values(new.id,new.email);return new;end$$;
create function guard_self() returns trigger language plpgsql as $$begin
 if old.id=auth.uid() and (new.role is distinct from old.role or new.active<>old.active) then raise exception 'Tidak boleh mengubah role sendiri';end if;return new;end$$;
create trigger self_guard before update on profiles for each row execute function guard_self();

create table tpa_teachers(id uuid primary key default gen_random_uuid(),name text not null,phone text,created_at timestamptz default now());
create table tpa_classes(id uuid primary key default gen_random_uuid(),name text not null,teacher_id uuid references tpa_teachers,schedule text,material text,created_at timestamptz default now());
create table tpa_students(id uuid primary key default gen_random_uuid(),name text not null,class_id uuid references tpa_classes,guardian text,phone text,progress text,created_at timestamptz default now());
create table tpa_attendance(id uuid primary key default gen_random_uuid(),student_id uuid not null references tpa_students on delete cascade,date date not null,status text not null,created_at timestamptz default now(),unique(student_id,date));
create table tpa_payments(id uuid primary key default gen_random_uuid(),student_id uuid not null references tpa_students,month text not null,amount bigint not null check(amount>0),created_at timestamptz default now());
create table inventory(id uuid primary key default gen_random_uuid(),code text unique not null,name text not null,category text,qty int not null default 1 check(qty>=0),condition text not null default 'Baik',location text,bought_at date,maintenance text,created_at timestamptz default now());
insert into role_permissions values('pengelola_tpa','tpa.write'),('pengelola_inventaris','inventory.write') on conflict do nothing;

do $$declare t text;p text;begin
 foreach t in array array['tpa_teachers','tpa_classes','tpa_students','tpa_attendance','tpa_payments','inventory'] loop
  p:=case when t='inventory' then 'inventory.write' else 'tpa.write' end;
  execute format('alter table %I enable row level security',t);
  execute format('create policy m on %I for all using(public.can(%L)) with check(public.can(%L))',t,p,p);
  execute format('grant select,insert,update,delete on %I to authenticated',t);
  execute format('grant all on %I to service_role',t);
  execute format('create trigger log after insert or update or delete on %I for each row execute function audit()',t);
 end loop;end$$;
