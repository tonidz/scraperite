create table public.storefront_product_chapters (
  product_id text not null references public.storefront_products(id) on delete cascade,
  lang text not null check (lang in ('sv', 'en')),
  chapter text not null check (chapter in ('story', 'sa-funkar', 'ytor', 'byta')),
  heading text check (char_length(heading) between 1 and 160),
  body text check (char_length(body) between 1 and 12000),
  image_url text check (char_length(image_url) between 1 and 2048),
  image_alt text check (char_length(image_alt) between 1 and 250),
  primary key (product_id, lang, chapter)
);

alter table public.storefront_product_chapters enable row level security;
revoke all on public.storefront_product_chapters from public, anon, authenticated;
grant select, insert, update on public.storefront_product_chapters to service_role;
