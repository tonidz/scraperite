create table public.reseller_applications (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(btrim(email))),
  company_name text not null,
  registration_number text not null,
  contact_name text not null,
  phone text not null,
  business_type text not null,
  website text,
  shipping_address text not null,
  message text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  price_level text check (price_level in ('A', 'B', 'C')),
  invoice_enabled boolean not null default false,
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references auth.users(id) on delete set null,
  check ((status = 'approved') = (price_level is not null)),
  check (not invoice_enabled or status = 'approved')
);

-- Bring forward company information already linked to a confirmed Auth user.
insert into public.reseller_applications (
  email, company_name, registration_number, contact_name, phone,
  business_type, shipping_address, status, price_level, created_at
)
select distinct on (lower(btrim(account.email)))
  lower(btrim(account.email)), profile.company_name, profile.vat_number,
  profile.contact_name, profile.phone_number, profile.business_type,
  concat_ws(', ', profile.address, profile.city, profile.country),
  case when profile.status = 'approved' and profile.price_level is null
    then 'pending' else profile.status end,
  case when profile.status = 'approved' then profile.price_level end,
  coalesce(profile.created_at, now())
from public.reseller_profiles as profile
join auth.users as account on account.id = profile.user_id
where account.email_confirmed_at is not null and account.email is not null
  and profile.company_name is not null and profile.vat_number is not null
  and profile.contact_name is not null and profile.phone_number is not null
  and profile.business_type is not null
order by lower(btrim(account.email)), profile.created_at desc nulls last, profile.id
on conflict (email) do nothing;

create table public.reseller_orders (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.reseller_applications(id),
  request_id uuid not null,
  purchase_order text,
  price_level text not null check (price_level in ('A', 'B', 'C')),
  lines jsonb not null,
  total_ex_vat integer not null check (total_ex_vat >= 0),
  company_name text not null,
  customer_email text not null,
  shipping_address text not null,
  status text not null default 'received' check (status in ('received', 'shipped', 'cancelled')),
  created_at timestamptz not null default now(),
  unique (application_id, request_id)
);

create table public.reseller_notifications (
  id uuid primary key default gen_random_uuid(),
  record_id uuid not null,
  event text not null check (event in ('application_customer', 'application_admin', 'approved', 'order_customer', 'order_admin')),
  payload jsonb not null,
  claim_id uuid,
  claim_until timestamptz not null default '-infinity',
  sent_at timestamptz,
  unique (record_id, event)
);

alter table public.reseller_applications enable row level security;
alter table public.reseller_orders enable row level security;
alter table public.reseller_notifications enable row level security;
revoke all on public.reseller_applications, public.reseller_orders, public.reseller_notifications
  from public, anon, authenticated;
grant select, insert, update on public.reseller_applications, public.reseller_orders, public.reseller_notifications
  to service_role;

create function public.submit_reseller_application(p_session_hash text, p_application jsonb)
returns uuid language plpgsql security invoker set search_path = '' as $$
declare
  verified_email text;
  application_id uuid;
begin
  select email into verified_email from public.guest_order_sessions
    where token_hash = p_session_hash and expires_at > now();
  if not found then return null; end if;
  insert into public.reseller_applications (
    email, company_name, registration_number, contact_name, phone, business_type,
    website, shipping_address, message
  ) values (
    verified_email, p_application ->> 'company_name', p_application ->> 'registration_number',
    p_application ->> 'contact_name', p_application ->> 'phone', p_application ->> 'business_type',
    p_application ->> 'website', p_application ->> 'shipping_address', p_application ->> 'message'
  ) on conflict (email) do nothing returning id into application_id;
  if application_id is null then
    select id into application_id from public.reseller_applications where email = verified_email;
    return application_id;
  end if;
  insert into public.reseller_notifications (record_id, event, payload)
  select application_id, event,
    jsonb_build_object('email', verified_email, 'company', p_application ->> 'company_name',
      'registration_number', p_application ->> 'registration_number', 'contact', p_application ->> 'contact_name')
  from unnest(array['application_customer', 'application_admin']) as events(event);
  return application_id;
end;
$$;

create function public.review_reseller_application(
  p_staff_id uuid, p_id uuid, p_decision text, p_level text, p_invoice_enabled boolean
)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  application public.reseller_applications;
begin
  if not exists (
    select 1 from auth.users
    where id = p_staff_id and
      (role::text in ('admin', 'super_admin') or raw_app_meta_data ->> 'role' in ('admin', 'super_admin'))
  ) then return false; end if;
  if p_decision not in ('approved', 'rejected') then return false; end if;

  update public.reseller_applications set
    status = p_decision,
    price_level = case when p_decision = 'approved' then p_level end,
    invoice_enabled = p_decision = 'approved' and p_invoice_enabled,
    reviewed_by = p_staff_id,
    reviewed_at = now()
  where id = p_id and status = 'pending'
  returning * into application;
  if not found then return false; end if;

  if application.status = 'approved' then
    insert into public.reseller_notifications (record_id, event, payload)
    values (application.id, 'approved', jsonb_build_object(
      'email', application.email, 'company', application.company_name, 'level', application.price_level
    ));
  end if;
  return true;
end;
$$;

create function public.read_reseller_account(p_session_hash text)
returns table(id uuid, email text, company_name text, status text, price_level text, invoice_enabled boolean)
language sql stable security invoker set search_path = '' as $$
  select application.id, application.email, application.company_name, application.status,
         application.price_level, application.invoice_enabled
  from public.guest_order_sessions as session
  join public.reseller_applications as application on application.email = session.email
  where session.token_hash = p_session_hash and session.expires_at > now();
$$;

create function public.read_reseller_catalog(p_session_hash text)
returns table(stripe_product_id text, package_sku text, unit_amount_ex_vat integer)
language sql stable security invoker set search_path = '' as $$
  select price.stripe_product_id, price.package_sku, price.unit_amount_ex_vat
  from public.read_reseller_account(p_session_hash) as account
  join public.reseller_catalog_prices as price on price.price_level = account.price_level
  where account.status = 'approved' and price.active
  order by price.stripe_product_id, price.package_sku;
$$;

create function public.place_reseller_order(
  p_session_hash text, p_request_id uuid, p_purchase_order text, p_items jsonb
)
returns uuid language plpgsql security invoker set search_path = '' as $$
declare
  account public.reseller_applications;
  saved_id uuid;
  order_lines jsonb;
  subtotal bigint;
begin
  select application.* into account from public.read_reseller_account(p_session_hash) as portal
    join public.reseller_applications as application on application.id = portal.id
    where application.status = 'approved' and application.invoice_enabled
    for share of application;
  if not found then return null; end if;

  select id into saved_id from public.reseller_orders
    where application_id = account.id and request_id = p_request_id;
  if found then return saved_id; end if;

  if jsonb_typeof(p_items) is distinct from 'array' or char_length(p_purchase_order) > 100 then
    raise exception using errcode = '22023', message = 'Invalid order input';
  end if;
  if jsonb_array_length(p_items) not between 1 and 100 then
    raise exception using errcode = '22023', message = 'Invalid order length';
  end if;

  select jsonb_agg(jsonb_build_object(
    'product_id', input.product_id, 'sku', input.sku, 'quantity', input.quantity,
    'unit_amount_ex_vat', price.unit_amount_ex_vat,
    'total_ex_vat', price.unit_amount_ex_vat::bigint * input.quantity
  ) order by input.product_id, input.sku),
  sum(price.unit_amount_ex_vat::bigint * input.quantity)
    into order_lines, subtotal
  from jsonb_to_recordset(p_items) as input(product_id text, sku text, quantity integer)
  join public.reseller_catalog_prices as price on price.stripe_product_id = input.product_id
    and price.package_sku = input.sku and price.price_level = account.price_level and price.active
  where input.quantity between 1 and 999999;

  if subtotal is null or subtotal > 2147483647 or jsonb_array_length(order_lines) <> jsonb_array_length(p_items) then
    raise exception using errcode = '22023', message = 'Invalid catalog lines';
  end if;

  insert into public.reseller_orders (
    application_id, request_id, purchase_order, price_level, lines, total_ex_vat,
    company_name, customer_email, shipping_address
  ) values (
    account.id, p_request_id, nullif(btrim(p_purchase_order), ''), account.price_level, order_lines,
    subtotal::integer, account.company_name, account.email, account.shipping_address
  ) on conflict (application_id, request_id) do nothing returning id into saved_id;
  if saved_id is null then
    select id into saved_id from public.reseller_orders
      where application_id = account.id and request_id = p_request_id;
    return saved_id;
  end if;

  insert into public.reseller_notifications (record_id, event, payload)
  select saved_id, event, jsonb_build_object(
    'email', account.email, 'company', account.company_name, 'lines', order_lines,
    'reference', p_purchase_order, 'total_ex_vat', subtotal, 'level', account.price_level
  )
  from unnest(array['order_customer', 'order_admin']) as events(event);
  return saved_id;
end;
$$;

create function public.claim_reseller_notification(p_id uuid)
returns uuid language sql security invoker set search_path = '' as $$
  update public.reseller_notifications
  set claim_id = gen_random_uuid(), claim_until = now() + interval '5 minutes'
  where id = p_id and sent_at is null and claim_until <= now()
  returning claim_id;
$$;

revoke all on function public.submit_reseller_application(text, jsonb),
  public.review_reseller_application(uuid, uuid, text, text, boolean),
  public.read_reseller_account(text), public.read_reseller_catalog(text),
  public.place_reseller_order(text, uuid, text, jsonb), public.claim_reseller_notification(uuid)
  from public, anon, authenticated;
grant execute on function public.submit_reseller_application(text, jsonb),
  public.review_reseller_application(uuid, uuid, text, text, boolean),
  public.read_reseller_account(text), public.read_reseller_catalog(text),
  public.place_reseller_order(text, uuid, text, jsonb), public.claim_reseller_notification(uuid)
  to service_role;
