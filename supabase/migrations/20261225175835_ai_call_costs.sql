-- What each AI call used, to price fairly. Counts only: no user, no contract text.
create table public.ai_calls (
  id bigint generated always as identity primary key,
  kind text not null check (kind in ('check', 'read', 'question')),
  size int not null,          -- characters of contract (check, question) or pages (read)
  input_tokens int not null,
  cached_tokens int not null,
  output_tokens int not null,
  created_at timestamptz not null default now()
);
alter table public.ai_calls enable row level security; -- no policies: only the server touches it
revoke all on public.ai_calls from anon, authenticated;
