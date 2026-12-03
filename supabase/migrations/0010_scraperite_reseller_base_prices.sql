alter table public.reseller_catalog_prices
  drop constraint reseller_catalog_prices_price_level_check,
  add constraint reseller_catalog_prices_price_level_check check (price_level in ('standard', 'A', 'B', 'C'));

alter table public.reseller_applications
  drop constraint reseller_applications_price_level_check,
  add constraint reseller_applications_price_level_check check (price_level in ('standard', 'A', 'B', 'C'));

alter table public.reseller_orders
  drop constraint reseller_orders_price_level_check,
  add constraint reseller_orders_price_level_check check (price_level in ('standard', 'A', 'B', 'C'));

-- Keep existing contract prices per SKU. Use the common price for every other SKU.
create or replace function public.reseller_catalog_for_account(p_account_id uuid, p_price_level text)
returns table(
  stripe_product_id text, package_sku text, base_unit_amount_ex_vat integer,
  discount_bps integer, quantity_breaks jsonb
)
language sql stable security invoker set search_path = '' as $$
  with catalog_prices as (
    select distinct on (price.stripe_product_id, price.package_sku) price.*
    from public.reseller_catalog_prices as price
    where price.price_level in ('standard', p_price_level)
    order by price.stripe_product_id, price.package_sku, (price.price_level = p_price_level) desc
  )
  select price.stripe_product_id, price.package_sku, price.unit_amount_ex_vat,
    coalesce(baseline.discount_bps, 0), coalesce(volume.breaks, '[]'::jsonb)
  from catalog_prices as price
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
  where price.active;
$$;
