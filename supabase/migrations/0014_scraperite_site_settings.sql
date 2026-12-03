create table public.storefront_site_settings (
  id boolean primary key default true check (id),
  logo_url text,
  logo_dark_url text,
  hero_image_url text,
  featured_count smallint not null default 4 check (featured_count between 0 and 4),
  featured_product_ids text[] not null default '{}' check (cardinality(featured_product_ids) <= 4)
);

create table public.storefront_home_copy (
  lang text primary key check (lang in ('sv', 'en')),
  kicker text not null check (char_length(kicker) <= 80),
  heading text not null check (char_length(btrim(heading)) between 1 and 100),
  heading_accent text not null check (char_length(heading_accent) <= 60),
  description text not null check (char_length(description) <= 350),
  shop_button text not null check (char_length(btrim(shop_button)) between 1 and 40),
  reseller_button text not null check (char_length(btrim(reseller_button)) between 1 and 40)
);

create table public.storefront_page_seo (
  lang text not null check (lang in ('sv', 'en')),
  path text not null check (path ~ '^/([a-zA-Z0-9_-]+(/([a-zA-Z0-9_-]+))?)?$'),
  title text check (char_length(title) <= 150),
  description text check (char_length(description) <= 320),
  og_title text check (char_length(og_title) <= 150),
  og_description text check (char_length(og_description) <= 320),
  og_image_url text,
  primary key (lang, path)
);

alter table public.storefront_site_settings enable row level security;
alter table public.storefront_home_copy enable row level security;
alter table public.storefront_page_seo enable row level security;
revoke all on public.storefront_site_settings, public.storefront_home_copy, public.storefront_page_seo from public, anon, authenticated;
grant select, insert, update on public.storefront_site_settings, public.storefront_home_copy, public.storefront_page_seo to service_role;

insert into public.storefront_site_settings default values;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('storefront-media', 'storefront-media', true, 2097152, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do nothing;
