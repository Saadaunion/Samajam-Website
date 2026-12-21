alter table public.teams
  drop constraint if exists teams_color_check;

alter table public.teams
  add constraint teams_color_check
  check (
    color in ('emerald', 'sky', 'amber', 'rose')
    or color ~ '^#[0-9A-Fa-f]{6}$'
  );
