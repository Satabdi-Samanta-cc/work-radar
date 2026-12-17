-- WorkRadar schema (already applied to the project). Run in the Supabase SQL editor to rebuild.

-- Shared sample data (read-only for everyone signed in)
create table public.items (
  id text primary key,
  type text not null check (type in ('Incident','Blocker','Decision','Request','Review','Update')),
  title text not null,
  owner text not null,
  priority text not null check (priority in ('P1','P2','P3')),
  due_offset int,                      -- days from today; null = no date
  hours_blocked int not null default 0,
  waiting_on text not null default '',
  customer_impact boolean not null default false,
  sources text[] not null default '{}',
  summary text not null,
  why text not null,
  next_step text not null
);

create table public.messages (
  item_id text not null references public.items(id) on delete cascade,
  id text not null,
  position int not null,
  source text not null check (source in ('Slack','Jira','GitHub','Email')),
  author text not null,
  day_offset int not null default 0,   -- 0 = today, -1 = yesterday
  time_of_day text not null,           -- 'HH:MM'
  body text not null,
  url text not null,                   -- sample example.com link
  primary key (item_id, id)
);

-- Each visitor's own changes and preferences
create table public.user_changes (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  item_id text not null references public.items(id) on delete cascade,
  status text not null default 'open' check (status in ('open','done','snoozed')),
  assignee text,
  until_label text,
  until_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (user_id, item_id)
);

create table public.user_prefs (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  urgent boolean not null default true,
  blockers boolean not null default true,
  briefing boolean not null default true,
  updates boolean not null default false,
  theme text not null default 'system' check (theme in ('system','light','dark')),
  sources_off text[] not null default '{}',
  read_keys text[] not null default '{}',
  updated_at timestamptz not null default now()
);

-- Row Level Security
alter table public.items enable row level security;
alter table public.messages enable row level security;
alter table public.user_changes enable row level security;
alter table public.user_prefs enable row level security;

create policy "signed-in users read items" on public.items for select to authenticated using (true);
create policy "signed-in users read messages" on public.messages for select to authenticated using (true);

create policy "own changes: read" on public.user_changes for select to authenticated using (user_id = (select auth.uid()));
create policy "own changes: insert" on public.user_changes for insert to authenticated with check (user_id = (select auth.uid()));
create policy "own changes: update" on public.user_changes for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own changes: delete" on public.user_changes for delete to authenticated using (user_id = (select auth.uid()));

create policy "own prefs: read" on public.user_prefs for select to authenticated using (user_id = (select auth.uid()));
create policy "own prefs: insert" on public.user_prefs for insert to authenticated with check (user_id = (select auth.uid()));
create policy "own prefs: update" on public.user_prefs for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own prefs: delete" on public.user_prefs for delete to authenticated using (user_id = (select auth.uid()));

-- Belt and braces: sample data cannot be written through the public API, and signed-out visitors get nothing.
revoke all on public.items, public.messages from anon, authenticated;
grant select on public.items, public.messages to authenticated;
revoke all on public.user_changes, public.user_prefs from anon;
grant select, insert, update, delete on public.user_changes, public.user_prefs to authenticated;

create index user_changes_item_idx on public.user_changes(item_id);
