create table if not exists public.programmes (
  id text primary key default gen_random_uuid()::text,
  sequence_no integer not null default 1,
  date date not null default current_date,
  date_display text not null default '',
  meeting_time text not null default '02:30 PM',
  venue text not null default 'Main Samajam Hall',
  type text not null default 'team' check (type in ('general', 'team', 'special')),
  team_id uuid references public.teams(id) on delete set null,
  title text not null,
  topic text not null default '',
  status text not null default 'planned' check (status in ('planned', 'done')),
  poster_done boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists programmes_team_id_idx on public.programmes (team_id);
create index if not exists programmes_date_idx on public.programmes (date asc);

drop trigger if exists set_programmes_updated_at on public.programmes;
create trigger set_programmes_updated_at
  before update on public.programmes
  for each row
  execute function public.set_updated_at();

create table if not exists public.programme_roles (
  id uuid primary key default gen_random_uuid(),
  programme_id text not null references public.programmes(id) on delete cascade,
  role text not null,
  student_id uuid references public.students(id) on delete set null,
  student_name text not null,
  class_name text not null default '',
  team_id uuid references public.teams(id) on delete set null,
  speech_title text,
  created_at timestamptz not null default now()
);

create index if not exists programme_roles_programme_id_idx on public.programme_roles (programme_id);
create index if not exists programme_roles_team_id_idx on public.programme_roles (team_id);

create table if not exists public.attendance_sessions (
  id text primary key default gen_random_uuid()::text,
  date date not null default current_date,
  date_short text not null default '',
  date_display text not null default '',
  sequence_no integer not null default 1,
  type text not null default 'team' check (type in ('general', 'team', 'special')),
  team_id uuid references public.teams(id) on delete set null,
  title text not null,
  topic text not null default '',
  submitted_by_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists attendance_sessions_date_idx on public.attendance_sessions (date asc);
create index if not exists attendance_sessions_team_id_idx on public.attendance_sessions (team_id);

drop trigger if exists set_attendance_sessions_updated_at on public.attendance_sessions;
create trigger set_attendance_sessions_updated_at
  before update on public.attendance_sessions
  for each row
  execute function public.set_updated_at();

create table if not exists public.attendance_records (
  id uuid primary key default gen_random_uuid(),
  session_id text not null references public.attendance_sessions(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  status text not null default 'present' check (status in ('present', 'absent', 'late', 'excused')),
  note text,
  marked_by text not null default 'Admin',
  marked_at text not null default '',
  created_at timestamptz not null default now()
);

create unique index if not exists attendance_records_session_student_uidx
  on public.attendance_records (session_id, student_id);

alter table public.programmes enable row level security;
alter table public.programme_roles enable row level security;
alter table public.attendance_sessions enable row level security;
alter table public.attendance_records enable row level security;

grant select, insert, update, delete on public.programmes to authenticated;
grant select, insert, update, delete on public.programme_roles to authenticated;
grant select, insert, update, delete on public.attendance_sessions to authenticated;
grant select, insert, update, delete on public.attendance_records to authenticated;

create policy "Authenticated users can manage programmes"
  on public.programmes for all to authenticated using (true) with check (true);

create policy "Authenticated users can manage programme roles"
  on public.programme_roles for all to authenticated using (true) with check (true);

create policy "Authenticated users can manage attendance sessions"
  on public.attendance_sessions for all to authenticated using (true) with check (true);

create policy "Authenticated users can manage attendance records"
  on public.attendance_records for all to authenticated using (true) with check (true);
