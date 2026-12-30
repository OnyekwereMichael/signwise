-- Signwise tokens: one ledger (balance = sum of amounts) and the Paystack payments behind purchases.
-- People can read their own rows. Only the Edge Functions (service role) write.
create table public.token_ledger (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  amount int not null,
  reason text not null check (reason in ('signup', 'purchase', 'check', 'question', 'read', 'adjustment')),
  reference text unique, -- the payment, for purchases
  created_at timestamptz not null default now()
);
create index token_ledger_user_idx on public.token_ledger (user_id);
create unique index token_ledger_one_signup on public.token_ledger (user_id) where reason = 'signup';

create table public.payments (
  reference text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  pack text not null,
  amount_kobo int not null,
  tokens int not null,
  status text not null default 'pending' check (status in ('pending', 'paid')),
  created_at timestamptz not null default now(),
  paid_at timestamptz
);
create index payments_user_idx on public.payments (user_id);

alter table public.token_ledger enable row level security;
alter table public.payments enable row level security;
revoke all on public.token_ledger, public.payments from anon, authenticated;
grant select on public.token_ledger, public.payments to authenticated;
create policy "read own ledger" on public.token_ledger for select to authenticated using (user_id = (select auth.uid()));
create policy "read own payments" on public.payments for select to authenticated using (user_id = (select auth.uid()));

-- Balance, after giving a new account its free tokens (limited per month, across the whole site).
create function public.token_balance(p_user uuid, p_free int, p_free_accounts int)
returns int language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.token_ledger where user_id = p_user and reason = 'signup') then
    perform pg_advisory_xact_lock(hashtext('free-tokens'));
    if (select count(*) from public.token_ledger where reason = 'signup'
        and created_at >= date_trunc('month', now())) < p_free_accounts then
      insert into public.token_ledger (user_id, amount, reason) values (p_user, p_free, 'signup')
      on conflict do nothing;
    end if;
  end if;
  return (select coalesce(sum(amount), 0) from public.token_ledger where user_id = p_user);
end;
$$;

-- Takes tokens if there are enough. Returns the ledger row (to return them on failure), or null.
create function public.spend_tokens(p_user uuid, p_amount int, p_reason text, p_free int, p_free_accounts int)
returns bigint language plpgsql security definer set search_path = '' as $$
declare v_id bigint;
begin
  perform pg_advisory_xact_lock(hashtext(p_user::text)); -- so parallel requests can't spend the same tokens
  if p_amount <= 0 or public.token_balance(p_user, p_free, p_free_accounts) < p_amount then
    return null;
  end if;
  insert into public.token_ledger (user_id, amount, reason) values (p_user, -p_amount, p_reason) returning id into v_id;
  return v_id;
end;
$$;

-- Marks a verified payment paid and adds its tokens, once however many times it is called.
create function public.credit_payment(p_reference text)
returns void language plpgsql security definer set search_path = '' as $$
declare v record;
begin
  update public.payments set status = 'paid', paid_at = now()
  where reference = p_reference and status = 'pending'
  returning user_id, tokens into v;
  if found then
    insert into public.token_ledger (user_id, amount, reason, reference) values (v.user_id, v.tokens, 'purchase', p_reference);
  end if;
end;
$$;

revoke execute on function public.token_balance(uuid, int, int), public.spend_tokens(uuid, int, text, int, int), public.credit_payment(text) from public, anon, authenticated;
grant execute on function public.token_balance(uuid, int, int), public.spend_tokens(uuid, int, text, int, int), public.credit_payment(text) to service_role;
