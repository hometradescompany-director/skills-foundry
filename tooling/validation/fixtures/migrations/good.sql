-- Fixture: correct ordering and completeness. Expected: no errors.

create table public.inspection (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.property(id) on delete restrict,
  occurred_at timestamptz not null,
  recorded_at timestamptz not null default now()
);

grant select, insert, update, delete on public.inspection to authenticated;
grant all on public.inspection to service_role;

alter table public.inspection enable row level security;

create policy "inspectors read inspections"
  on public.inspection for select to authenticated
  using (public.has_role(auth.uid(), 'inspector'));
