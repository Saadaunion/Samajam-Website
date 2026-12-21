create table if not exists public.calendar_events (
  id text primary key default gen_random_uuid()::text,
  date date not null,
  type text not null default 'general' check (type in ('general', 'team', 'special')),
  team_id uuid references public.teams(id) on delete set null,
  title text not null,
  topic text not null default '',
  status text not null default 'planned' check (status in ('planned', 'done', 'postponed', 'cancelled')),
  sequence_no integer not null default 1,
  roles_count integer not null default 0 check (roles_count >= 0),
  poster_ready boolean not null default false,
  attendance_count integer,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists calendar_events_date_idx
  on public.calendar_events (date asc, sequence_no asc);

create index if not exists calendar_events_team_id_idx
  on public.calendar_events (team_id);

create index if not exists calendar_events_status_idx
  on public.calendar_events (status);

drop trigger if exists set_calendar_events_updated_at on public.calendar_events;
create trigger set_calendar_events_updated_at
  before update on public.calendar_events
  for each row
  execute function public.set_updated_at();

alter table public.calendar_events enable row level security;

grant select, insert, update, delete on public.calendar_events to authenticated;

create policy "Authenticated users can view calendar events"
  on public.calendar_events for select
  to authenticated
  using (true);

create policy "Authenticated users can insert calendar events"
  on public.calendar_events for insert
  to authenticated
  with check (true);

create policy "Authenticated users can update calendar events"
  on public.calendar_events for update
  to authenticated
  using (true)
  with check (true);

create policy "Authenticated users can delete calendar events"
  on public.calendar_events for delete
  to authenticated
  using (true);
