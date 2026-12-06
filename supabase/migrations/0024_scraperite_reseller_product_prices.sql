alter table public.reseller_discount_rules
  add column fixed_unit_amount_ex_vat integer,
  add constraint reseller_fixed_product_price_check check (
    fixed_unit_amount_ex_vat is null or (
      fixed_unit_amount_ex_vat >= 0 and application_id is not null
      and stripe_product_id is not null and min_quantity = 1 and discount_bps = 0
    )
  );

-- Contract prices are final unit prices. Both portal and order pricing use this catalog.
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
  select price.stripe_product_id, price.package_sku,
    coalesce(baseline.fixed_unit_amount_ex_vat, price.unit_amount_ex_vat),
    coalesce(baseline.discount_bps, 0), coalesce(volume.breaks, '[]'::jsonb)
  from catalog_prices as price
  left join lateral (
    select rule.discount_bps, rule.fixed_unit_amount_ex_vat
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
      where baseline.fixed_unit_amount_ex_vat is null
        and (rule.application_id is null or rule.application_id = p_account_id)
        and (rule.stripe_product_id is null or rule.stripe_product_id = price.stripe_product_id)
        and rule.min_quantity > 1
      group by rule.min_quantity
    ) as tier
  ) as volume
  where price.active;
$$;
