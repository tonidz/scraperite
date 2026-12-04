create table public.storefront_brands (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 120),
  logo_url text check (char_length(logo_url) <= 2048)
);

create unique index storefront_brands_name_idx on public.storefront_brands (lower(btrim(name)));

alter table public.storefront_brands enable row level security;
revoke all on public.storefront_brands from public, anon, authenticated;
grant select, insert, update on public.storefront_brands to service_role;

alter table public.storefront_products
  add column brand_id uuid references public.storefront_brands (id);
