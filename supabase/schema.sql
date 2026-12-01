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

-- Conversations outside the live snapshot remain readable through the same public chat.
create table if not exists public.fox_conversation_archive (
  event_time double precision not null,
  message text collate "C" not null,
  event jsonb not null check (jsonb_typeof(event) = 'object'),
  primary key (event_time, message)
);
alter table public.fox_conversation_archive enable row level security;
revoke all on public.fox_conversation_archive from public, anon, authenticated;
grant select on public.fox_conversation_archive to anon, authenticated;

drop policy if exists "Anyone reads archived fox conversations" on public.fox_conversation_archive;
create policy "Anyone reads archived fox conversations" on public.fox_conversation_archive
  for select to anon, authenticated using (true);

create or replace function public.older_fox_conversations(before_time double precision, before_message text)
returns setof public.fox_conversation_archive
language sql
stable
security invoker
set search_path = ''
as $$
  select item.*
  from public.fox_conversation_archive as item
  where (item.event_time, item.message) < (before_time, before_message collate "C")
  order by item.event_time desc, item.message desc
  limit 12;
$$;
revoke all on function public.older_fox_conversations(double precision, text) from public;
grant execute on function public.older_fox_conversations(double precision, text) to anon, authenticated;

create or replace function private.archive_fox_conversations()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  history jsonb := new.state->'conversationHistory';
  overflow integer;
begin
  if tg_op = 'UPDATE' then
    if old.state->'hasConversationArchive' = 'true'::jsonb then
      new.state := jsonb_set(new.state, '{hasConversationArchive}', 'true'::jsonb);
    end if;
  end if;
  if jsonb_typeof(history) is distinct from 'array' then
    return new;
  end if;

  overflow := jsonb_array_length(history) - 200;
  if overflow <= 0 then
    return new;
  end if;

  insert into public.fox_conversation_archive as archived (event_time, message, event)
  select distinct on ((value->>'time')::double precision, value->>'message')
    (value->>'time')::double precision, value->>'message', value
  from jsonb_array_elements(history) with ordinality
  where ordinality <= overflow
  order by (value->>'time')::double precision, value->>'message', ordinality desc
  on conflict (event_time, message) do update
    set event = archived.event || excluded.event;

  new.state := jsonb_set(
    new.state,
    '{conversationHistory}',
    (select jsonb_agg(value order by ordinality)
     from jsonb_array_elements(history) with ordinality where ordinality > overflow)
  );
  new.state := jsonb_set(new.state, '{hasConversationArchive}', 'true'::jsonb);
  return new;
end;
$$;
revoke all on function private.archive_fox_conversations() from public, anon, authenticated;

drop trigger if exists archive_fox_conversations on public.fox_progress;
create trigger archive_fox_conversations before insert or update of state on public.fox_progress
  for each row execute function private.archive_fox_conversations();
