create table if not exists public.teams (
  id text primary key,
  name text not null,
  short_name text not null,
  color text not null default 'emerald' check (color in ('emerald', 'sky', 'amber', 'rose')),
  rotation_order integer not null default 1 check (rotation_order >= 1),
  motto text not null default '',
  attendance_pct integer not null default 80 check (attendance_pct >= 0 and attendance_pct <= 100),
  programmes_handled integer not null default 0 check (programmes_handled >= 0),
  target_attendance_pct integer not null default 85 check (target_attendance_pct >= 50 and target_attendance_pct <= 100),
  default_venue text not null default 'Main Samajam Hall',
  watchlist_alerts boolean not null default true,
  auto_poster_theme boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists teams_rotation_order_idx
  on public.teams (rotation_order asc);

drop trigger if exists set_teams_updated_at on public.teams;
create trigger set_teams_updated_at
  before update on public.teams
  for each row
  execute function public.set_updated_at();

create table if not exists public.team_leaders (
  id text primary key,
  name text not null,
  email text not null,
  team_id text references public.teams(id) on delete set null,
  availability_pct integer not null default 85 check (availability_pct >= 0 and availability_pct <= 100),
  tasks_count integer not null default 0 check (tasks_count >= 0),
  avatar_gradient text not null default 'from-sky-500 to-blue-600',
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists team_leaders_email_lower_uidx
  on public.team_leaders (lower(trim(email)));

create index if not exists team_leaders_team_id_idx
  on public.team_leaders (team_id);

drop trigger if exists set_team_leaders_updated_at on public.team_leaders;
create trigger set_team_leaders_updated_at
  before update on public.team_leaders
  for each row
  execute function public.set_updated_at();

alter table public.teams enable row level security;
alter table public.team_leaders enable row level security;

grant select, insert, update, delete on public.teams to authenticated;
grant select, insert, update, delete on public.team_leaders to authenticated;

create policy "Authenticated users can view teams"
  on public.teams for select
  to authenticated
  using (true);

create policy "Authenticated users can insert teams"
  on public.teams for insert
  to authenticated
  with check (true);

create policy "Authenticated users can update teams"
  on public.teams for update
  to authenticated
  using (true)
  with check (true);

create policy "Authenticated users can delete teams"
  on public.teams for delete
  to authenticated
  using (true);

create policy "Authenticated users can view team leaders"
  on public.team_leaders for select
  to authenticated
  using (true);

create policy "Authenticated users can insert team leaders"
  on public.team_leaders for insert
  to authenticated
  with check (true);

create policy "Authenticated users can update team leaders"
  on public.team_leaders for update
  to authenticated
  using (true)
  with check (true);

create policy "Authenticated users can delete team leaders"
  on public.team_leaders for delete
  to authenticated
  using (true);
