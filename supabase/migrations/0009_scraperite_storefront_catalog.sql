create table public.storefront_catalog_state (
  singleton boolean primary key default true check (singleton)
);

create table public.storefront_products (
  id text primary key check (id ~ '^prod_[a-zA-Z0-9_]{1,128}$'),
  name text not null check (char_length(btrim(name)) between 1 and 250),
  imported_name text,
  description text,
  imported_description text,
  images text[] not null default '{}',
  metadata jsonb not null default '{}' check (jsonb_typeof(metadata) = 'object'),
  default_price_id text,
  active boolean not null default true
);

create table public.storefront_packages (
  id text primary key check (id ~ '^price_[a-zA-Z0-9_]{1,128}$'),
  product_id text not null references public.storefront_products(id),
  label text,
  unit_amount integer not null check (unit_amount >= 0),
  sale_amount integer check (sale_amount > 0 and sale_amount < unit_amount),
  tax_behavior text check (tax_behavior in ('inclusive', 'exclusive')),
  active boolean not null default true,
  unique (product_id, id)
);

alter table public.storefront_products add constraint storefront_default_package
  foreign key (id, default_price_id) references public.storefront_packages(product_id, id)
  deferrable initially deferred;

alter table public.storefront_catalog_state enable row level security;
alter table public.storefront_products enable row level security;
alter table public.storefront_packages enable row level security;
revoke all on public.storefront_catalog_state, public.storefront_products, public.storefront_packages
  from public, anon, authenticated;
grant select, insert, update on public.storefront_catalog_state, public.storefront_products, public.storefront_packages
  to service_role;

-- Activate the web catalog only after the complete Stripe snapshot is stored.
create function public.import_storefront_catalog(p_products jsonb, p_packages jsonb)
returns boolean language plpgsql security invoker set search_path = '' as $$
begin
  insert into public.storefront_catalog_state default values on conflict do nothing;
  if not found then return false; end if;
  if jsonb_typeof(p_products) is distinct from 'array' or jsonb_typeof(p_packages) is distinct from 'array' then
    raise exception using errcode = '22023', message = 'Invalid catalog snapshot';
  end if;

  insert into public.storefront_products (id, name, imported_name, description, imported_description, images, metadata, default_price_id)
  select id, name, name, description, description, images, metadata, default_price_id
  from jsonb_to_recordset(p_products) as product(
    id text, name text, description text, images text[], metadata jsonb, default_price_id text
  );

  insert into public.storefront_packages (id, product_id, label, unit_amount, tax_behavior)
  select id, product_id, label, unit_amount, tax_behavior
  from jsonb_to_recordset(p_packages) as pack(
    id text, product_id text, label text, unit_amount integer, tax_behavior text
  );
  return true;
end;
$$;

create function public.create_storefront_product(
  p_id text, p_price_id text, p_name text, p_description text, p_images text[], p_metadata jsonb, p_amount integer
)
returns void language plpgsql security invoker set search_path = '' as $$
begin
  if not exists (select 1 from public.storefront_catalog_state) then
    raise exception using errcode = '22023', message = 'Import the existing catalog first';
  end if;
  insert into public.storefront_products (id, name, description, images, metadata, default_price_id, active)
  values (p_id, p_name, p_description, p_images, p_metadata, p_price_id, false);
  insert into public.storefront_packages (id, product_id, unit_amount)
  values (p_price_id, p_id, p_amount);
end;
$$;

create function public.add_storefront_package(p_product_id text, p_id text, p_label text, p_amount integer)
returns void language plpgsql security invoker set search_path = '' as $$
begin
  insert into public.storefront_packages (id, product_id, label, unit_amount)
  values (p_id, p_product_id, p_label, p_amount);

  update public.storefront_products set default_price_id = p_id
  where id = p_product_id and default_price_id is null;
end;
$$;

revoke all on function public.import_storefront_catalog(jsonb, jsonb),
  public.create_storefront_product(text, text, text, text, text[], jsonb, integer),
  public.add_storefront_package(text, text, text, integer) from public, anon, authenticated;
grant execute on function public.import_storefront_catalog(jsonb, jsonb),
  public.create_storefront_product(text, text, text, text, text[], jsonb, integer),
  public.add_storefront_package(text, text, text, integer) to service_role;
