create schema if not exists private;
create table if not exists private.fox_owner (
  singleton boolean primary key default true check (singleton),
  user_id uuid not null references auth.users (id)
);
revoke all on private.fox_owner from public, anon, authenticated;

create or replace function public.is_fox_owner()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from private.fox_owner where user_id = (select auth.uid())
  );
$$;
revoke all on function public.is_fox_owner() from public, anon;
grant execute on function public.is_fox_owner() to authenticated;

create table if not exists public.fox_progress (
  id integer primary key check (id = 1),
  revision bigint not null default 1 check (revision > 0),
  state jsonb not null check (jsonb_typeof(state) = 'object')
);
alter table public.fox_progress enable row level security;
revoke all on public.fox_progress from public, anon, authenticated;
grant select on public.fox_progress to anon, authenticated;
grant insert, update on public.fox_progress to authenticated;
grant select, update on public.fox_progress to service_role;

drop policy if exists "Anyone reads the fox" on public.fox_progress;
create policy "Anyone reads the fox" on public.fox_progress for select using (true);
drop policy if exists "Owner publishes the fox" on public.fox_progress;
create policy "Owner publishes the fox" on public.fox_progress for insert
  to authenticated with check ((select public.is_fox_owner()));
drop policy if exists "Owner updates the fox" on public.fox_progress;
create policy "Owner updates the fox" on public.fox_progress for update
  to authenticated using ((select public.is_fox_owner()))
  with check ((select public.is_fox_owner()));
