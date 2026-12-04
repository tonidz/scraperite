create table public.guest_order_links (
  token_hash text primary key check (token_hash ~ '^[0-9a-f]{64}$'),
  email text not null,
  issued_at timestamptz not null default now(),
  used_at timestamptz
);

create index guest_order_links_issued_at_idx on public.guest_order_links (issued_at);
create index guest_order_links_email_issued_at_idx on public.guest_order_links (email, issued_at);

create table public.guest_order_sessions (
  token_hash text primary key check (token_hash ~ '^[0-9a-f]{64}$'),
  email text not null,
  expires_at timestamptz not null default (now() + interval '1 hour')
);

create index guest_order_sessions_expires_at_idx on public.guest_order_sessions (expires_at);
create index guest_orders_email_created_idx on public.orders (lower(btrim(customer_email)), created_at desc);

alter table public.guest_order_links enable row level security;
alter table public.guest_order_sessions enable row level security;
revoke all on public.guest_order_links, public.guest_order_sessions from public, anon, authenticated;
grant select, insert, update, delete on public.guest_order_links to service_role;
grant select, insert, delete on public.guest_order_sessions to service_role;

create function public.issue_guest_order_link(p_email text, p_token_hash text)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
begin
  -- Apply both delivery limits atomically across server instances.
  perform pg_advisory_xact_lock(37214, 1);

  delete from public.guest_order_links where issued_at <= now() - interval '15 minutes';
  delete from public.guest_order_sessions where expires_at <= now();

  if (
    select count(*) from public.guest_order_links where email = p_email
  ) >= 3 or exists (
    select 1 from public.guest_order_links
    where email = p_email and issued_at > now() - interval '45 seconds'
  ) or (
    select count(*) from public.guest_order_links where issued_at > now() - interval '1 minute'
  ) >= 20 then
    return false;
  end if;

  insert into public.guest_order_links (token_hash, email) values (p_token_hash, p_email);
  return true;
end;
$$;

create function public.redeem_guest_order_link(p_token_hash text, p_session_hash text)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
declare
  verified_email text;
begin
  update public.guest_order_links
  set used_at = now()
  where token_hash = p_token_hash and used_at is null
    and issued_at > now() - interval '5 minutes'
  returning email into verified_email;

  if not found then
    return false;
  end if;

  insert into public.guest_order_sessions (token_hash, email) values (p_session_hash, verified_email);
  return true;
end;
$$;

create function public.read_guest_orders(
  p_session_hash text, p_order_id uuid default null, p_offset integer default 0
)
returns table (
  id uuid, reference text, stripe_session_id text, stripe_payment_intent_id text,
  items jsonb, total integer, currency text, status text, payment_status text,
  tracking_number text, created_at timestamptz
)
language sql
stable
security invoker
set search_path = ''
as $$
  select orders.id,
    upper(right(orders.stripe_session_id, 8)),
    case when p_order_id is not null then orders.stripe_session_id end,
    case when p_order_id is not null then orders.stripe_payment_intent_id end,
    orders.items, orders.total, orders.currency, orders.status, orders.payment_status,
    nullif(orders.metadata ->> 'tracking_number', ''), orders.created_at
  from public.guest_order_sessions as sessions
  join public.orders as orders on lower(btrim(orders.customer_email)) = sessions.email
  where sessions.token_hash = p_session_hash and sessions.expires_at > now()
    and (p_order_id is null or orders.id = p_order_id)
  order by orders.created_at desc, orders.id desc
  limit 31 offset p_offset;
$$;

revoke all on function public.issue_guest_order_link(text, text) from public, anon, authenticated;
revoke all on function public.redeem_guest_order_link(text, text) from public, anon, authenticated;
revoke all on function public.read_guest_orders(text, uuid, integer) from public, anon, authenticated;
grant execute on function public.issue_guest_order_link(text, text) to service_role;
grant execute on function public.redeem_guest_order_link(text, text) to service_role;
grant execute on function public.read_guest_orders(text, uuid, integer) to service_role;
