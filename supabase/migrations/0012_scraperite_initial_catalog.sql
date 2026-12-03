create or replace function public.create_storefront_product(
  p_id text, p_price_id text, p_name text, p_description text, p_images text[], p_metadata jsonb, p_amount integer
)
returns void language plpgsql security invoker set search_path = '' as $$
begin
  insert into public.storefront_products (id, name, description, images, metadata, default_price_id, active)
  values (p_id, p_name, p_description, p_images, p_metadata, p_price_id, false);

  insert into public.storefront_packages (id, product_id, unit_amount, tax_behavior)
  values (p_price_id, p_id, p_amount, 'inclusive');
end;
$$;

create or replace function public.add_storefront_package(p_product_id text, p_id text, p_label text, p_amount integer)
returns void language plpgsql security invoker set search_path = '' as $$
begin
  insert into public.storefront_packages (id, product_id, label, unit_amount, tax_behavior)
  values (p_id, p_product_id, p_label, p_amount, 'inclusive');

  update public.storefront_products set default_price_id = p_id
  where id = p_product_id and default_price_id is null;
end;
$$;

drop function public.import_storefront_catalog(jsonb, jsonb);
drop table public.storefront_catalog_state;

do $$
begin
  if exists (select 1 from public.storefront_products) then
    return;
  end if;

  with initial_catalog (product_key, name, description, sku, image, package_label, retail_amount, company_amount) as (
    values
      ('big_gripper_orange', 'Big Gripper - Orange',
       'Skrapa med långt handtag och två orange allroundblad i plast.',
       'BGR400GPO', '/catalog/big-gripper-orange.png', 'Hållare + 2 blad', 12000, 9600),
      ('lil_gripper_orange', 'Lil’ Gripper Orange pack',
       'Liten skrapa med 25 dubbelsidiga orange allroundblad i plast.',
       'SR25LGYGPO', '/catalog/lil-gripper-orange.png', 'Hållare + 25 orange blad', 12000, 9600),
      ('lil_gripper_mix', 'Lil’ Gripper Mix pack',
       'Liten skrapa med 25 dubbelsidiga plastblad i olika hårdheter. Förpackningen innehåller orange, gula och blå blad.',
       'SR25LGYVAR', '/catalog/lil-gripper-mix.png', 'Hållare + 25 blandade blad', 12000, 9600),
      ('wide_gripper_orange', 'Wide Gripper – Orange',
       'Bred skrapa med sex dubbelsidiga orange allroundblad i plast. Bladen är cirka 10 cm breda.',
       'SRTW6GPO', '/catalog/wide-gripper-orange.png', 'Hållare + 6 blad', 20000, 16000)
  ), products as (
    insert into public.storefront_products (id, name, description, images, metadata, default_price_id)
    select 'prod_shop_' || product_key, name, description, array[image],
      jsonb_build_object('sku', sku, 'series', 'Gripper'), 'price_shop_' || product_key
    from initial_catalog
    returning id
  ), packages as (
    insert into public.storefront_packages (id, product_id, label, unit_amount, tax_behavior)
    select 'price_shop_' || catalog.product_key, product.id, catalog.package_label, catalog.retail_amount, 'inclusive'
    from initial_catalog as catalog
    join products as product on product.id = 'prod_shop_' || catalog.product_key
    returning product_id
  )
  insert into public.reseller_catalog_prices (stripe_product_id, package_sku, price_level, unit_amount_ex_vat)
  select package.product_id, catalog.sku, 'standard', catalog.company_amount
  from initial_catalog as catalog
  join packages as package on package.product_id = 'prod_shop_' || catalog.product_key
  on conflict (stripe_product_id, package_sku, price_level) do nothing;

  insert into public.reseller_discount_rules (min_quantity, discount_bps)
  values (30, 1500)
  on conflict (application_id, stripe_product_id, min_quantity) do nothing;
end;
$$;
