alter table public.team_leaders
  add column if not exists role text not null default 'team_leader' check (role in ('main_admin', 'team_leader')),
  add column if not exists status text not null default 'active' check (status in ('active', 'suspended')),
  add column if not exists google_verified boolean not null default true,
  add column if not exists permissions jsonb not null default '{"canMarkAttendance":true,"canEditRoles":true,"canExportPosters":true,"canManageCalendar":false}'::jsonb,
  add column if not exists joined_label text not null default 'Term 2 · Dec 2026',
  add column if not exists last_login_label text not null default 'Active recently';

create index if not exists team_leaders_role_status_idx
  on public.team_leaders (role, status);
