update public.storefront_site_settings
set logo_url = null, logo_dark_url = null
where id = true and (logo_url is not null or logo_dark_url is not null);

update public.storefront_brands
set logo_url = '/scraperite-logo.svg'
where lower(btrim(name)) in ('scraperite', 'skraparätt')
  and logo_url is distinct from '/scraperite-logo.svg';
