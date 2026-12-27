begin;
create table public.workshop(
 id integer primary key check(id=1),
 content jsonb not null check(jsonb_typeof(content)='object')
);
create table public.requests(
 id uuid primary key default gen_random_uuid(),
 created_at timestamptz not null default now(),
 kind text not null check(kind in ('booking','quote','contact')),
 status text not null default 'Pending' check(status in
 ('Pending','Confirmed','Rescheduled','Completed','Cancelled','In progress','Closed')),
 details jsonb not null check(jsonb_typeof(details)='object' and octet_length(details::text)<20000),
 photos text[] not null default '{}' check(cardinality(photos)<=3),
 check(kind <> 'booking' or (details ?& array['date','time'] and
 details->>'date' ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' and details->>'time' ~ '^[0-9]{2}:[0-9]{2}$'))
);
create index by_creation on public.requests(created_at desc);
create unique index active_slot on public.requests ((details->>'date'),(details->>'time'))
 where kind='booking' and status<>'Cancelled';
alter table public.workshop enable row level security;
alter table public.requests enable row level security;
revoke all on public.requests,public.workshop from public,anon,authenticated;
grant select on public.workshop to anon,authenticated;
grant insert,update on public.workshop to authenticated;
grant select,update(status,details) on public.requests to authenticated;
grant all on public.requests,public.workshop to service_role;

create function public.workshop_role() returns text language sql stable
 set search_path='' as $$ select auth.jwt()->'app_metadata'->>'workshop_role' $$;
create policy read_content on public.workshop for select using(true);
create policy manage_content on public.workshop for all to authenticated
 using(public.workshop_role()='admin') with check(public.workshop_role()='admin');
create policy staff_read on public.requests for select to authenticated
 using (public.workshop_role() in ('staff','admin'));
create policy staff_update on public.requests for update to authenticated
 using (public.workshop_role() in ('staff','admin')) with check (public.workshop_role() in ('staff','admin'));

create function public.occupied(day text) returns text[] language sql stable security definer
 set search_path='' as $$
 select coalesce(array_agg(details->>'time'),'{}'::text[]) from public.requests
 where kind='booking' and status<>'Cancelled' and details->>'date'=day;
$$;
revoke execute on function public.occupied(text) from public;
grant execute on function public.occupied(text) to anon,authenticated;

create table public.intake_limits (
 client_key text primary key,
 bucket timestamptz not null,
 hits integer not null
);
alter table public.intake_limits enable row level security;
revoke all on public.intake_limits from public,anon,authenticated;
create function public.allow_intake(client text) returns boolean language plpgsql
 security definer set search_path='' as $$
declare n integer;
begin
 delete from public.intake_limits where bucket<now()-interval '24 hours';
 insert into public.intake_limits as lim values(client,date_trunc('hour',now()),1)
 on conflict (client_key) do update set bucket=excluded.bucket,
 hits=case when lim.bucket=excluded.bucket then lim.hits+1 else 1 end
 returning hits into n;
 return n<=20;
end;
$$;
revoke execute on function public.allow_intake(text) from public,anon,authenticated;
grant execute on function public.allow_intake(text) to service_role;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values
 ('requests','requests',false,1500000,array['image/jpeg']),
 ('gallery','gallery',true,1500000,array['image/jpeg']);
create policy staff_photos on storage.objects for select to authenticated
 using(bucket_id='requests' and public.workshop_role() in ('staff','admin'));
create policy gallery_admin on storage.objects for all to authenticated
 using(bucket_id='gallery' and public.workshop_role()='admin')
 with check(bucket_id='gallery' and public.workshop_role()='admin');
commit;
