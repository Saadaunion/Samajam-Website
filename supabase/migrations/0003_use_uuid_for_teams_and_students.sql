-- 1. Add temporary UUID column to public.teams
alter table public.teams
  add column if not exists uuid_id uuid not null default gen_random_uuid();

-- 2. Add temporary UUID FK columns to team_leaders and students
alter table public.team_leaders
  add column if not exists team_uuid uuid;

alter table public.students
  add column if not exists team_uuid uuid;

update public.team_leaders tl
set team_uuid = t.uuid_id
from public.teams t
where tl.team_id = t.id;

update public.students s
set team_uuid = t.uuid_id
from public.teams t
where s.team_id = t.id;

-- 3. Drop old FK, indexes, and PK
alter table public.team_leaders
  drop constraint if exists team_leaders_team_id_fkey;

drop index if exists public.team_leaders_team_id_idx;
drop index if exists public.students_team_id_active_idx;

alter table public.teams
  drop constraint if exists teams_pkey;

-- 4. Swap id and team_id columns to UUID
alter table public.teams
  drop column id;

alter table public.teams
  rename column uuid_id to id;

alter table public.teams
  add primary key (id);

alter table public.team_leaders
  drop column team_id;

alter table public.team_leaders
  rename column team_uuid to team_id;

alter table public.team_leaders
  add constraint team_leaders_team_id_fkey
  foreign key (team_id) references public.teams(id) on delete set null;

alter table public.students
  drop column team_id;

alter table public.students
  rename column team_uuid to team_id;

alter table public.students
  add constraint students_team_id_fkey
  foreign key (team_id) references public.teams(id) on delete set null;

-- 5. Recreate indexes on UUID columns
create index if not exists team_leaders_team_id_idx
  on public.team_leaders (team_id);

create index if not exists students_team_id_active_idx
  on public.students (team_id, active);
