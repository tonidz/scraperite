alter table public.storefront_packages
  add column sale_reference_amount integer,
  add constraint storefront_packages_valid_sale_reference check (
    sale_reference_amount is null
    or (sale_amount is not null and sale_reference_amount > sale_amount)
  );
