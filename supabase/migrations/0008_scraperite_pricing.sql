create table public.reseller_discount_rules (
  id uuid primary key default gen_random_uuid(),
  application_id uuid references public.reseller_applications(id) on delete cascade,
  stripe_product_id text check (stripe_product_id ~ '^prod_[a-zA-Z0-9_]{1,128}$'),
  min_quantity integer not null check (min_quantity between 1 and 999999),
  discount_bps integer not null check (discount_bps between 0 and 10000),
  check (application_id is not null or min_quantity > 1),
  unique nulls not distinct (application_id, stripe_product_id, min_quantity)
);

alter table public.reseller_discount_rules enable row level security;
revoke all on public.reseller_discount_rules from public, anon, authenticated;
grant select, insert, update, delete on public.reseller_discount_rules to service_role;

create function public.reseller_catalog_for_account(p_account_id uuid, p_price_level text)
returns table(
  stripe_product_id text, package_sku text, base_unit_amount_ex_vat integer,
  discount_bps integer, quantity_breaks jsonb
)
language sql stable security invoker set search_path = '' as $$
  select price.stripe_product_id, price.package_sku, price.unit_amount_ex_vat,
    coalesce(baseline.discount_bps, 0), coalesce(volume.breaks, '[]'::jsonb)
  from public.reseller_catalog_prices as price
  left join lateral (
    select rule.discount_bps
    from public.reseller_discount_rules as rule
    where rule.application_id = p_account_id and rule.min_quantity = 1
      and (rule.stripe_product_id is null or rule.stripe_product_id = price.stripe_product_id)
    order by (rule.stripe_product_id is not null) desc
    limit 1
  ) as baseline on true
  cross join lateral (
    select jsonb_agg(jsonb_build_object('min_quantity', tier.min_quantity, 'discount_bps', tier.discount_bps)
      order by tier.min_quantity) as breaks
    from (
      select rule.min_quantity, max(rule.discount_bps) as discount_bps
      from public.reseller_discount_rules as rule
      where (rule.application_id is null or rule.application_id = p_account_id)
        and (rule.stripe_product_id is null or rule.stripe_product_id = price.stripe_product_id)
        and rule.min_quantity > 1
      group by rule.min_quantity
    ) as tier
  ) as volume
  where price.price_level = p_price_level and price.active;
$$;

create function public.read_reseller_pricing(p_session_hash text)
returns table(
  stripe_product_id text, package_sku text, base_unit_amount_ex_vat integer,
  discount_bps integer, quantity_breaks jsonb
)
language sql stable security invoker set search_path = '' as $$
  select price.*
  from public.read_reseller_account(p_session_hash) as account
  cross join lateral public.reseller_catalog_for_account(account.id, account.price_level) as price
  where account.status = 'approved'
  order by price.stripe_product_id, price.package_sku;
$$;

create or replace function public.read_reseller_catalog(p_session_hash text)
returns table(stripe_product_id text, package_sku text, unit_amount_ex_vat integer)
language sql stable security invoker set search_path = '' as $$
  select price.stripe_product_id, price.package_sku,
    ((price.base_unit_amount_ex_vat::bigint * (10000 - price.discount_bps) + 5000) / 10000)::integer
  from public.read_reseller_pricing(p_session_hash) as price
  order by price.stripe_product_id, price.package_sku;
$$;

revoke all on function public.reseller_catalog_for_account(uuid, text),
  public.read_reseller_pricing(text) from public, anon, authenticated;
grant execute on function public.reseller_catalog_for_account(uuid, text),
  public.read_reseller_pricing(text) to service_role;

create or replace function public.place_reseller_order(
  p_session_hash text, p_request_id uuid, p_purchase_order text, p_items jsonb
)
returns uuid language plpgsql security invoker set search_path = '' as $$
declare
  account public.reseller_applications;
  saved_id uuid;
  order_lines jsonb;
  subtotal bigint;
  prices_changed boolean;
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

  with input as (
    select product_id, sku, quantity, expected_unit_amount_ex_vat
    from jsonb_to_recordset(p_items) as row(
      product_id text, sku text, quantity integer, expected_unit_amount_ex_vat integer
    )
    where quantity between 1 and 999999
  ), priced as (
    select input.*, price.base_unit_amount_ex_vat, discount.bps,
      ((price.base_unit_amount_ex_vat::bigint * (10000 - discount.bps) + 5000) / 10000)::integer as amount
    from input
    join public.reseller_catalog_for_account(account.id, account.price_level) as price
      on price.stripe_product_id = input.product_id and price.package_sku = input.sku
    cross join lateral (
      select greatest(price.discount_bps, max(tier.discount_bps)) as bps
      from jsonb_to_recordset(price.quantity_breaks) as tier(min_quantity integer, discount_bps integer)
      where tier.min_quantity <= input.quantity
    ) as discount
  )
  select jsonb_agg(jsonb_build_object(
    'product_id', product_id, 'sku', sku, 'quantity', quantity,
    'base_unit_amount_ex_vat', base_unit_amount_ex_vat, 'discount_bps', bps,
    'unit_amount_ex_vat', amount, 'total_ex_vat', amount::bigint * quantity
  ) order by product_id, sku),
    sum(amount::bigint * quantity),
    bool_or(expected_unit_amount_ex_vat is not null and expected_unit_amount_ex_vat <> amount)
    into order_lines, subtotal, prices_changed
  from priced
  having count(*) = count(distinct (product_id, sku));

  if subtotal is null or subtotal > 2147483647 or jsonb_array_length(order_lines) <> jsonb_array_length(p_items) then
    raise exception using errcode = '22023', message = 'Invalid catalog lines';
  end if;
  if prices_changed then
    raise exception using errcode = 'P0001', message = 'Reseller prices changed';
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
