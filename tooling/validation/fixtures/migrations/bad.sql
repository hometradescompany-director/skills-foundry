-- Fixture for .agents/skills/migration-author/scripts/check-migration.mjs
-- Deliberately defective: order is wrong, grants are absent, RLS has no policy,
-- and it drops a table with no stated way back.

alter table public.legacy_widget enable row level security;

create table public.widget (
  id uuid primary key default gen_random_uuid(),
  label text not null
);

drop table public.legacy_widget;
