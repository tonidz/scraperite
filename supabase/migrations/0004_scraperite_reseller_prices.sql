alter table public.reseller_profiles
  add column price_level text check (price_level in ('A', 'B', 'C'));

-- Keep contact details self-service and reserve approval, identity and price
-- level changes for the admin workflow.
revoke insert, update on public.reseller_profiles from public, anon, authenticated;
revoke insert (status, price_level), update (status, price_level, user_id)
  on public.reseller_profiles from public, anon, authenticated;
grant insert (user_id, company_name, contact_name, phone_number, address, city, country, vat_number, business_type)
  on public.reseller_profiles to authenticated;
grant update (company_name, contact_name, phone_number, address, city, country, vat_number, business_type)
  on public.reseller_profiles to authenticated;

create table public.reseller_catalog_prices (
  stripe_product_id text not null,
  package_sku text not null,
  price_level text not null check (price_level in ('A', 'B', 'C')),
  unit_amount_ex_vat integer not null check (unit_amount_ex_vat >= 0),
  active boolean not null default true,
  primary key (stripe_product_id, package_sku, price_level)
);

alter table public.reseller_catalog_prices enable row level security;
revoke all on public.reseller_catalog_prices from public, anon, authenticated;
grant select on public.reseller_catalog_prices to authenticated;
grant select, insert, update, delete on public.reseller_catalog_prices to service_role;

create policy "Approved resellers see active prices for their own level"
  on public.reseller_catalog_prices for select to authenticated
  using (
    active and exists (
      select 1 from public.reseller_profiles as reseller
      where reseller.user_id = (select auth.uid())
        and reseller.status = 'approved'
        and reseller.price_level = reseller_catalog_prices.price_level
    )
  );
