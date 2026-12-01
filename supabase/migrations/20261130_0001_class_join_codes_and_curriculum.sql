-- A join code per class: students who were missed by the invite sheet can join with it.
alter table public.courses add column if not exists join_code text;
alter table public.courses add column if not exists join_code_enabled boolean not null default false;
create unique index if not exists idx_courses_join_code_unique on public.courses (upper(join_code)) where join_code is not null;

-- The curriculum an administrator sets for a class: a semester plan and/or a list of units.
-- Educators assign from it. Null means no curriculum set yet (educators can assign any live unit).
alter table public.courses add column if not exists curriculum jsonb;
