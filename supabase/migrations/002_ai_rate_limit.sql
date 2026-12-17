-- AI rate limiting (already applied to the project).
-- Nobody can read or write this table through the API; only the function below touches it.
create table public.ai_calls (
  id bigint generated always as identity primary key,
  user_id uuid not null,
  created_at timestamptz not null default now()
);
alter table public.ai_calls enable row level security;
revoke all on public.ai_calls from anon, authenticated;
create index ai_calls_user_time_idx on public.ai_calls (user_id, created_at desc);
create index ai_calls_time_idx on public.ai_calls (created_at desc);

-- Returns true and records the call if the signed-in visitor is under both limits.
create or replace function public.ai_check_and_log(per_user_per_hour int, per_day_total int)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then return false; end if;
  if (select count(*) from public.ai_calls where user_id = uid and created_at > now() - interval '1 hour') >= per_user_per_hour then return false; end if;
  if (select count(*) from public.ai_calls where created_at > now() - interval '1 day') >= per_day_total then return false; end if;
  insert into public.ai_calls (user_id) values (uid);
  delete from public.ai_calls where created_at < now() - interval '2 days';
  return true;
end $$;

revoke all on function public.ai_check_and_log(int, int) from public, anon;
grant execute on function public.ai_check_and_log(int, int) to authenticated;
