-- Short-window limits, so one account or one connection can't hammer the AI functions.
create table public.request_log (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  ip_hash text not null, -- a salted hash, never the address itself
  created_at timestamptz not null default now()
);
create index request_log_user_idx on public.request_log (user_id, created_at);
create index request_log_ip_idx on public.request_log (ip_hash, created_at);
create index request_log_created_idx on public.request_log (created_at);

alter table public.request_log enable row level security; -- no policies: only the server touches it
revoke all on public.request_log from anon, authenticated;

create function public.allow_request(p_user uuid, p_ip text)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtext(p_ip));
  delete from public.request_log where created_at < now() - interval '1 day';
  if (select count(*) from public.request_log where user_id = p_user and created_at > now() - interval '1 minute') >= 10
     -- generous, because many mobile users share one address
     or (select count(*) from public.request_log where ip_hash = p_ip and created_at > now() - interval '1 hour') >= 120 then
    return false;
  end if;
  insert into public.request_log (user_id, ip_hash) values (p_user, p_ip);
  return true;
end;
$$;
revoke execute on function public.allow_request(uuid, text) from public, anon, authenticated;
grant execute on function public.allow_request(uuid, text) to service_role;
