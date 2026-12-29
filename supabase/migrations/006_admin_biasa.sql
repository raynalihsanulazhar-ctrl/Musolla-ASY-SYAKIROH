insert into roles values('admin') on conflict do nothing;
insert into role_permissions(role,permission)
select 'admin',p from unnest(array['finance.write','finance.approve','donation.verify','content.write','service.write','tpa.write','inventory.write']) p
on conflict do nothing;
