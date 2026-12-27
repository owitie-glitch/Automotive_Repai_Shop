begin;
-- Match the billing form's integer cents, quantities and tax basis points.
create function public.valid_bill(b jsonb) returns boolean
language plpgsql immutable set search_path='' as $$
declare
  item jsonb;
  subtotal bigint := 0;
  field text;
begin
  if jsonb_typeof(b) is distinct from 'object' or octet_length(b::text)>=100000
    or jsonb_typeof(b->'shop') is distinct from 'object'
    or jsonb_typeof(b->'items') is distinct from 'array'
    or jsonb_typeof(b->'discount') is distinct from 'number'
    or jsonb_typeof(b->'taxRate') is distinct from 'number'
    then return false; end if;
  foreach field in array array['customer','phone','email','vehicle','registration','notes'] loop
    if jsonb_typeof(b->field) is distinct from 'string' then return false; end if;
  end loop;
  foreach field in array array['name','phone','email','address'] loop
    if jsonb_typeof(b->'shop'->field) is distinct from 'string' then return false; end if;
  end loop;
  if trim(b->>'customer')='' or jsonb_array_length(b->'items') not between 1 and 100
    or b->>'discount' !~ '^[0-9]{1,12}$' or b->>'taxRate' !~ '^[0-9]{1,5}$'
    then return false; end if;
  for item in select value from jsonb_array_elements(b->'items') loop
    if jsonb_typeof(item->'description') is distinct from 'string' or trim(item->>'description')=''
      or jsonb_typeof(item->'price') is distinct from 'number'
      or jsonb_typeof(item->'quantity') is distinct from 'number'
      or item->>'quantity' !~ '^[1-9][0-9]{0,3}$' or item->>'price' !~ '^[0-9]{1,10}$'
      then return false; end if;
    subtotal := subtotal + (item->>'price')::bigint * (item->>'quantity')::integer;
    if subtotal > 900000000000 then return false; end if;
  end loop;
  return subtotal > (b->>'discount')::bigint and (b->>'taxRate')::integer <= 10000;
end;
$$;
revoke execute on function public.valid_bill(jsonb) from public;
grant execute on function public.valid_bill(jsonb) to authenticated;
create table public.invoices (
  id uuid primary key,
  number integer generated always as identity unique,
  request_id uuid references public.requests(id) on delete set null,
  created_at timestamptz not null default now(),
  issued date not null,
  due date not null check (due >= issued),
  status text not null default 'Unpaid' check (status in ('Unpaid','Paid','Void')),
  bill jsonb not null check (public.valid_bill(bill))
);
alter table public.invoices enable row level security;
revoke all on public.invoices from public, anon, authenticated;
grant select, insert(id,request_id,issued,due,bill), update(status) on public.invoices to authenticated;
create policy invoices_read on public.invoices for select to authenticated
 using(public.workshop_role()='admin');
create policy invoices_issue on public.invoices for insert to authenticated
 with check(public.workshop_role()='admin' and status='Unpaid');
create policy invoices_settle on public.invoices for update to authenticated
 using(public.workshop_role()='admin' and status='Unpaid')
 with check(public.workshop_role()='admin' and status in ('Paid','Void'));
commit;
