-- Apply to a dedicated Optra Supabase project only.
begin;
create table if not exists public.optra_workspace (
 user_id uuid not null references auth.users(id) on delete cascade,
 key text not null check (key in ('saved','profile','history','appearance','scout','alerts')),
 value jsonb not null,
 updated_at timestamptz not null default now(),
 primary key(user_id,key)
);
create table if not exists public.optra_scouts (
 user_id uuid primary key references auth.users(id) on delete cascade,
 enabled boolean not null default false,
 filters jsonb not null default '{}'::jsonb,
 interval_minutes integer not null default 360 check(interval_minutes between 360 and 10080),
 next_run timestamptz not null default now(),
 last_run timestamptz,
 last_error text,
 updated_at timestamptz not null default now()
);
create table if not exists public.optra_inbox (
 user_id uuid not null references auth.users(id) on delete cascade,
 post_id text not null,
 post jsonb not null,
 discovered_at timestamptz not null default now(),
 read_at timestamptz,
 primary key(user_id,post_id)
);
create index if not exists optra_scout_due on public.optra_scouts(next_run) where enabled;
create index if not exists optra_inbox_recent on public.optra_inbox(user_id,discovered_at desc);
create table if not exists public.optra_usage (
 day date primary key,
 search_attempts integer not null default 0 check(search_attempts>=0)
);
alter table public.optra_usage add column if not exists ai_attempts integer not null default 0 check(ai_attempts>=0);
alter table public.optra_workspace enable row level security;
alter table public.optra_scouts enable row level security;
alter table public.optra_inbox enable row level security;
alter table public.optra_usage enable row level security;
revoke all on public.optra_workspace,public.optra_scouts,public.optra_inbox,public.optra_usage from anon,authenticated;
grant select,insert,update,delete on public.optra_workspace to authenticated;
grant select on public.optra_scouts,public.optra_inbox to authenticated;
grant update(read_at) on public.optra_inbox to authenticated;
grant all on public.optra_workspace,public.optra_scouts,public.optra_inbox,public.optra_usage to service_role;
drop policy if exists own_workspace on public.optra_workspace;
create policy own_workspace on public.optra_workspace for all to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
drop policy if exists own_scout on public.optra_scouts;
create policy own_scout on public.optra_scouts for select to authenticated using ((select auth.uid())=user_id);
drop policy if exists own_inbox on public.optra_inbox;
create policy own_inbox on public.optra_inbox for select to authenticated using ((select auth.uid())=user_id);
drop policy if exists own_inbox_read on public.optra_inbox;
create policy own_inbox_read on public.optra_inbox for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
-- Atomic global daily budget; no public execution.
create or replace function public.optra_reserve_search(p_day date,p_count integer,p_limit integer)
returns boolean language plpgsql security invoker set search_path='' as $$
declare accepted integer;
begin
 if p_count<1 or p_limit<p_count then return false; end if;
 insert into public.optra_usage(day,search_attempts) values(p_day,p_count)
 on conflict(day) do update set search_attempts=public.optra_usage.search_attempts+p_count
 where public.optra_usage.search_attempts+p_count<=p_limit
 returning search_attempts into accepted;
 return accepted is not null;
end; $$;
revoke all on function public.optra_reserve_search(date,integer,integer) from public,anon,authenticated;
grant execute on function public.optra_reserve_search(date,integer,integer) to service_role;
create or replace function public.optra_reserve_ai(p_day date,p_count integer,p_limit integer)
returns boolean language plpgsql security invoker set search_path='' as $optra$
declare accepted integer;
begin
 if p_count<1 or p_limit<p_count then return false; end if;
 insert into public.optra_usage(day,ai_attempts) values(p_day,p_count)
 on conflict(day) do update set ai_attempts=public.optra_usage.ai_attempts+p_count
 where public.optra_usage.ai_attempts+p_count<=p_limit
 returning ai_attempts into accepted;
 return accepted is not null;
end; $optra$;
revoke all on function public.optra_reserve_ai(date,integer,integer) from public,anon,authenticated;
grant execute on function public.optra_reserve_ai(date,integer,integer) to service_role;
commit;
