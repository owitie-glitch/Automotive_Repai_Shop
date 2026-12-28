begin;

-- Optional, administrator-issued Unix timestamp in seconds. Check it on each
-- statement so an already issued session cannot extend workshop access.
create or replace function public.workshop_role() returns text
language sql stable set search_path = '' as $$
  select case
    when not (claims ? 'workshop_expires_at') then claims->>'workshop_role'
    when jsonb_typeof(claims->'workshop_expires_at') = 'number'
      and (claims->>'workshop_expires_at') ~ '^[0-9]{1,12}$' then
      case when (claims->>'workshop_expires_at')::bigint > extract(epoch from statement_timestamp())
        then claims->>'workshop_role' end
  end
  from (select auth.jwt()->'app_metadata' as claims) as token;
$$;

commit;
