-- Fixture: the corrected counterpart of fixtures/failing. Expected: no errors.

create table public.widget (
  id uuid primary key default gen_random_uuid(),
  label text not null
);

grant select, insert, update, delete on public.widget to authenticated;
grant all on public.widget to service_role;

alter table public.widget enable row level security;

create policy "authenticated read widgets"
  on public.widget for select to authenticated
  using (true);

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  app_role text not null,
  unique (user_id, app_role)
);

grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;

alter table public.user_roles enable row level security;

create policy "read own roles"
  on public.user_roles for select to authenticated
  using (user_id = auth.uid());
