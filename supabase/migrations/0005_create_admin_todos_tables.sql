create table if not exists public.admin_todos (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  category text not null default 'team-prep' check (category in ('team-prep', 'posters', 'attendance', 'logistics', 'admin')),
  team_id uuid references public.teams(id) on delete set null,
  priority text not null default 'medium' check (priority in ('high', 'medium', 'low')),
  due_date date not null default current_date,
  lead_assignee_id text not null default 'admin',
  assignee_ids text[] not null default array['admin']::text[],
  timeline_group text not null default 'week' check (timeline_group in ('today', 'week', 'month')),
  timeline_time_label text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists admin_todos_team_id_idx
  on public.admin_todos (team_id);

create index if not exists admin_todos_due_date_idx
  on public.admin_todos (due_date asc);

create index if not exists admin_todos_created_at_idx
  on public.admin_todos (created_at desc);

drop trigger if exists set_admin_todos_updated_at on public.admin_todos;
create trigger set_admin_todos_updated_at
  before update on public.admin_todos
  for each row
  execute function public.set_updated_at();

create table if not exists public.admin_todo_subtasks (
  id uuid primary key default gen_random_uuid(),
  todo_id uuid not null references public.admin_todos(id) on delete cascade,
  title text not null,
  done boolean not null default false,
  assignee_id text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists admin_todo_subtasks_todo_id_sort_idx
  on public.admin_todo_subtasks (todo_id, sort_order asc, created_at asc);

drop trigger if exists set_admin_todo_subtasks_updated_at on public.admin_todo_subtasks;
create trigger set_admin_todo_subtasks_updated_at
  before update on public.admin_todo_subtasks
  for each row
  execute function public.set_updated_at();

alter table public.admin_todos enable row level security;
alter table public.admin_todo_subtasks enable row level security;

grant select, insert, update, delete on public.admin_todos to authenticated;
grant select, insert, update, delete on public.admin_todo_subtasks to authenticated;

create policy "Authenticated users can view admin todos"
  on public.admin_todos for select
  to authenticated
  using (true);

create policy "Authenticated users can insert admin todos"
  on public.admin_todos for insert
  to authenticated
  with check (true);

create policy "Authenticated users can update admin todos"
  on public.admin_todos for update
  to authenticated
  using (true)
  with check (true);

create policy "Authenticated users can delete admin todos"
  on public.admin_todos for delete
  to authenticated
  using (true);

create policy "Authenticated users can view admin todo subtasks"
  on public.admin_todo_subtasks for select
  to authenticated
  using (true);

create policy "Authenticated users can insert admin todo subtasks"
  on public.admin_todo_subtasks for insert
  to authenticated
  with check (true);

create policy "Authenticated users can update admin todo subtasks"
  on public.admin_todo_subtasks for update
  to authenticated
  using (true)
  with check (true);

create policy "Authenticated users can delete admin todo subtasks"
  on public.admin_todo_subtasks for delete
  to authenticated
  using (true);
