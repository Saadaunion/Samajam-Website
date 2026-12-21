create table if not exists public.samajam_settings (
  id text primary key default 'default',
  association_name text not null default 'Kuttikal Samajam',
  admin_email text not null default 'admin@samajam.org',
  academic_year text not null default '2026–2027',
  meeting_time text not null default 'Tuesday · 4:00 PM',
  avatar_url text not null default '',
  general_weeks_per_cycle integer not null default 2 check (general_weeks_per_cycle between 1 and 4),
  schedule_start_date date not null default '2026-12-08',
  require_shift_preview boolean not null default true,
  carry_linked_data_on_shift boolean not null default true,
  unicode_poster_support boolean not null default true,
  require_leader_email boolean not null default true,
  student_read_only_profile boolean not null default true,
  holidays jsonb not null default '[]'::jsonb,
  role_presets text[] not null default array[]::text[],
  topic_presets text[] not null default array[]::text[],
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists set_samajam_settings_updated_at on public.samajam_settings;
create trigger set_samajam_settings_updated_at
  before update on public.samajam_settings
  for each row
  execute function public.set_updated_at();

alter table public.samajam_settings enable row level security;

grant select, insert, update, delete on public.samajam_settings to authenticated;

create policy "Authenticated users can manage samajam settings"
  on public.samajam_settings for all
  to authenticated
  using (true)
  with check (true);
