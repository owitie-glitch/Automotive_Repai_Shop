begin;

-- Auth may set the invitation timestamp or server-owned metadata after
-- inserting the identity. Validate the final row before the transaction commits.
create or replace function public.require_workshop_invitation()
returns trigger language plpgsql set search_path = '' as $$
begin
  if not exists (
    select 1 from auth.users as u
    where u.id = new.id and (
      u.invited_at is not null
      or u.raw_app_meta_data->>'workshop_role' in ('admin','staff')
    )
  ) then
    raise exception 'Workshop invitation required' using errcode = '42501';
  end if;
  return null;
end;
$$;

drop trigger require_workshop_invitation on auth.users;
create constraint trigger require_workshop_invitation
  after insert on auth.users deferrable initially deferred
  for each row execute function public.require_workshop_invitation();

commit;
