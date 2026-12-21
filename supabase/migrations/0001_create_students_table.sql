create table if not exists public.students (
  id uuid primary key default gen_random_uuid(),
  admission_no text not null,
  name text not null,
  class_name text not null,
  team_id text not null default 'team-haritha',
  active boolean not null default true,
  attendance_pct integer not null default 100 check (attendance_pct >= 0 and attendance_pct <= 100),
  days_present integer not null default 0 check (days_present >= 0),
  total_days integer not null default 0 check (total_days >= 0),
  roles_count integer not null default 0 check (roles_count >= 0),
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists students_admission_no_upper_uidx
  on public.students (upper(trim(admission_no)));

create index if not exists students_team_id_active_idx
  on public.students (team_id, active);

create index if not exists students_class_name_idx
  on public.students (class_name);

create index if not exists students_created_at_idx
  on public.students (created_at desc);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_students_updated_at on public.students;
create trigger set_students_updated_at
  before update on public.students
  for each row
  execute function public.set_updated_at();

alter table public.students enable row level security;

grant select, insert, update, delete on public.students to authenticated;

create policy "Authenticated users can view students"
  on public.students for select
  to authenticated
  using (true);

create policy "Authenticated users can insert students"
  on public.students for insert
  to authenticated
  with check (true);

create policy "Authenticated users can update students"
  on public.students for update
  to authenticated
  using (true)
  with check (true);

create policy "Authenticated users can delete students"
  on public.students for delete
  to authenticated
  using (true);
