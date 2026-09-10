-- Fixture: deliberately defective. Used by tooling/validation/run-all.mjs.
-- Expected findings: missing-grant, public-table-without-rls, rls-without-policy,
-- role-on-user-table.

create table public.widget (
  id uuid primary key default gen_random_uuid(),
  label text not null
);

create table public.gadget (
  id uuid primary key default gen_random_uuid(),
  label text not null
);

alter table public.gadget enable row level security;

create table public.profiles (
  id uuid primary key,
  display_name text,
  role text not null default 'user'
);
