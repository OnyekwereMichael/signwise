-- Saved checks, their questions, and the monthly usage that limits cost.
-- People can read and delete their own rows. Only the Edge Functions (service role) write.

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(title) <= 120),
  contract_text text not null check (char_length(contract_text) <= 60000),
  analysis jsonb not null,
  created_at timestamptz not null default now()
);
create index reports_user_created_idx on public.reports (user_id, created_at desc);

create table public.messages (
  id bigint generated always as identity primary key,
  report_id uuid not null references public.reports (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  question text not null,
  answer text not null,
  quotes jsonb not null default '[]',
  needs_lawyer boolean not null default false,
  created_at timestamptz not null default now()
);
create index messages_report_idx on public.messages (report_id);
create index messages_user_idx on public.messages (user_id);

-- Kept apart from reports, so deleting a report doesn't give the check back.
create table public.usage_events (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('check', 'read', 'question')),
  created_at timestamptz not null default now()
);
create index usage_events_user_idx on public.usage_events (user_id, kind, created_at);

alter table public.reports enable row level security;
alter table public.messages enable row level security;
alter table public.usage_events enable row level security;

create policy "Users read their own reports" on public.reports
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Users delete their own reports" on public.reports
  for delete to authenticated using ((select auth.uid()) = user_id);
create policy "Users read their own messages" on public.messages
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Users read their own usage" on public.usage_events
  for select to authenticated using ((select auth.uid()) = user_id);

revoke all on public.reports, public.messages, public.usage_events from anon, authenticated;
grant select, delete on public.reports to authenticated;
grant select on public.messages, public.usage_events to authenticated;
grant select, insert, update, delete on public.reports, public.messages, public.usage_events to service_role;

-- Records one use if the person is under this month's limit; returns null if not.
-- The lock stops two requests at once from both taking the last one.
create function public.use_quota(p_user uuid, p_kind text, p_limit int)
returns bigint language plpgsql security definer set search_path = '' as $$
declare
  event_id bigint;
begin
  perform pg_advisory_xact_lock(hashtext(p_user::text || p_kind));
  if (select count(*) from public.usage_events
      where user_id = p_user and kind = p_kind and created_at >= date_trunc('month', now())) >= p_limit then
    return null;
  end if;
  insert into public.usage_events (user_id, kind) values (p_user, p_kind) returning id into event_id;
  return event_id;
end;
$$;
revoke execute on function public.use_quota(uuid, text, int) from public, anon, authenticated;
grant execute on function public.use_quota(uuid, text, int) to service_role;
