begin;
-- Issued quotations are snapshots. They never count as amounts owed.
create table public.quotations (
  id uuid primary key,
  number integer generated always as identity unique,
  request_id uuid references public.requests(id) on delete set null,
  created_at timestamptz not null default now(),
  issued date not null,
  due date not null check (due >= issued),
  status text not null default 'Issued' check (status = 'Issued'),
  bill jsonb not null check (public.valid_bill(bill))
);
comment on column public.quotations.due is 'Last date the quotation is valid, inclusive';
alter table public.quotations enable row level security;
revoke all on public.quotations from public, anon, authenticated;
grant select, insert(id,request_id,issued,due,bill) on public.quotations to authenticated;
create policy quotations_read on public.quotations for select to authenticated
  using (public.workshop_role()='admin');
create policy quotations_issue on public.quotations for insert to authenticated
  with check (public.workshop_role()='admin');
commit;
