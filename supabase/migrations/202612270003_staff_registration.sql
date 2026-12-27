begin;

-- The workshop has no customer accounts. Only Auth invitations or staff
-- provisioned by a trusted administrator can create a user. Never trust
-- raw_user_meta_data, which the person registering can supply.
create function public.require_workshop_invitation()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.invited_at is null and
     coalesce(new.raw_app_meta_data->>'workshop_role','') not in ('admin','staff') then
    raise exception 'Workshop invitation required' using errcode = '42501';
  end if;
  return new;
end;
$$;
revoke all on function public.require_workshop_invitation() from public, anon, authenticated;
create trigger require_workshop_invitation before insert on auth.users
  for each row execute function public.require_workshop_invitation();

commit;
