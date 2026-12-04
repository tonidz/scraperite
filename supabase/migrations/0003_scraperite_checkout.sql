-- Preserve the existing order table on the hosted project and provide its
-- baseline when the migrations run on a new local database.
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  stripe_session_id text not null unique,
  stripe_payment_intent_id text,
  customer_email text not null,
  customer_name text,
  shipping_address jsonb,
  billing_address jsonb,
  items jsonb not null,
  subtotal integer not null,
  shipping_cost integer not null default 0,
  total integer not null,
  currency text not null default 'sek',
  status text not null default 'processing',
  payment_status text not null default 'pending',
  admin_email_sent boolean default false,
  customer_email_sent boolean default false,
  metadata jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.orders enable row level security;
grant select, insert, update on public.orders to service_role;

create table public.checkout_notifications (
  order_id uuid not null references public.orders(id) on delete cascade,
  recipient text not null check (recipient in ('customer', 'admin')),
  claim_id uuid,
  claim_until timestamptz not null default '-infinity',
  sent_at timestamptz,
  primary key (order_id, recipient)
);

alter table public.checkout_notifications enable row level security;
revoke all on public.checkout_notifications from public, anon, authenticated;
grant select, update on public.checkout_notifications to service_role;

create function public.record_scraperite_checkout(p_order jsonb)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  saved_id uuid;
begin
  insert into public.orders (
    stripe_session_id, stripe_payment_intent_id, customer_email, customer_name,
    shipping_address, billing_address, items, subtotal, shipping_cost, total,
    currency, status, payment_status, metadata
  )
  select
    o.stripe_session_id, o.stripe_payment_intent_id, o.customer_email, o.customer_name,
    o.shipping_address, o.billing_address, o.items, o.subtotal, o.shipping_cost, o.total,
    o.currency, 'processing', 'paid', o.metadata
  from jsonb_to_record(p_order) as o(
    stripe_session_id text, stripe_payment_intent_id text, customer_email text, customer_name text,
    shipping_address jsonb, billing_address jsonb, items jsonb, subtotal integer,
    shipping_cost integer, total integer, currency text, metadata jsonb
  )
  on conflict (stripe_session_id) do nothing
  returning id into saved_id;

  if saved_id is not null then
    insert into public.checkout_notifications (order_id, recipient)
    values (saved_id, 'customer'), (saved_id, 'admin');
    return saved_id;
  end if;

  -- Existing orders are returned without creating new notifications.
  return (
    select id from public.orders where stripe_session_id = p_order ->> 'stripe_session_id'
  );
end;
$$;

revoke all on function public.record_scraperite_checkout(jsonb) from public, anon, authenticated;
grant execute on function public.record_scraperite_checkout(jsonb) to service_role;
grant insert on public.checkout_notifications to service_role;

create function public.claim_scraperite_checkout_notification(p_order_id uuid, p_recipient text)
returns uuid
language sql
security invoker
set search_path = ''
as $$
  update public.checkout_notifications
  set claim_id = gen_random_uuid(), claim_until = now() + interval '5 minutes'
  where order_id = p_order_id and recipient = p_recipient
    and sent_at is null and claim_until <= now()
  returning claim_id;
$$;

revoke all on function public.claim_scraperite_checkout_notification(uuid, text) from public, anon, authenticated;
grant execute on function public.claim_scraperite_checkout_notification(uuid, text) to service_role;

create function public.mark_scraperite_checkout_notification_sent(p_order_id uuid, p_recipient text, p_claim_id uuid)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
begin
  update public.checkout_notifications
  set sent_at = now(), claim_id = null
  where order_id = p_order_id and recipient = p_recipient
    and claim_id = p_claim_id and sent_at is null;

  if not found then
    return false;
  end if;

  if p_recipient = 'customer' then
    update public.orders set customer_email_sent = true where id = p_order_id;
  else
    update public.orders set admin_email_sent = true where id = p_order_id;
  end if;
  return true;
end;
$$;

revoke all on function public.mark_scraperite_checkout_notification_sent(uuid, text, uuid) from public, anon, authenticated;
grant execute on function public.mark_scraperite_checkout_notification_sent(uuid, text, uuid) to service_role;
