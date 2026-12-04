alter table public.storefront_products
  add column stock_quantity integer,
  add column stock_reserved integer not null default 0,
  add constraint storefront_product_stock_check
    check (stock_reserved >= 0 and (stock_quantity is null or stock_quantity >= stock_reserved));

update public.storefront_products set stock_quantity = 50;

create table public.storefront_checkout_stock (
  stripe_session_id text primary key,
  expires_at timestamptz not null,
  items jsonb not null,
  status text not null default 'reserved' check (status in ('reserved', 'sold', 'released'))
);

alter table public.storefront_checkout_stock enable row level security;
revoke all on public.storefront_checkout_stock from public, anon, authenticated;
grant select, insert, update on public.storefront_checkout_stock to service_role;

create function public.change_storefront_stock(p_items jsonb, p_change text)
returns void language plpgsql security invoker set search_path = '' as $$
declare
  item record;
  product public.storefront_products;
begin
  if p_change is null or p_change not in ('reserve', 'release', 'complete', 'sell')
      or jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) = 0 then
    raise exception using errcode = '22023', message = 'Invalid stock operation';
  end if;

  -- All channels lock products in the same order. Package choices share product stock.
  for item in
    select line.product_id, sum(line.quantity) as quantity
    from jsonb_to_recordset(p_items) as line(product_id text, quantity integer)
    group by line.product_id
    order by line.product_id
  loop
    if item.product_id is null or item.quantity is null or item.quantity <= 0 then
      raise exception using errcode = '22023', message = 'Invalid stock quantity';
    end if;

    select * into product from public.storefront_products where id = item.product_id for update;
    if not found and p_change = 'sell' then
      -- Older reseller catalog entries can exist without a storefront product.
      continue;
    end if;

    if not found or (p_change = 'reserve' and not product.active)
        or (p_change in ('reserve', 'sell') and item.quantity > product.stock_quantity - product.stock_reserved) then
      raise exception using errcode = 'P1001', message = 'Insufficient storefront stock';
    end if;

    update public.storefront_products set
      stock_quantity = stock_quantity - case when p_change in ('complete', 'sell') then item.quantity else 0 end,
      stock_reserved = stock_reserved + case p_change
        when 'reserve' then item.quantity
        when 'release' then -item.quantity
        when 'complete' then -item.quantity
        else 0 end
    where id = item.product_id;
  end loop;
end;
$$;

create function public.reserve_checkout_stock(p_session_id text, p_expires_at timestamptz, p_items jsonb)
returns void language plpgsql security invoker set search_path = '' as $$
begin
  if p_expires_at <= now() then
    raise exception using errcode = '22023', message = 'Checkout session has expired';
  end if;

  insert into public.storefront_checkout_stock (stripe_session_id, expires_at, items)
  values (p_session_id, p_expires_at, p_items)
  on conflict (stripe_session_id) do nothing;
  if found then
    perform public.change_storefront_stock(p_items, 'reserve');
  elsif not exists (
    select 1 from public.storefront_checkout_stock
    where stripe_session_id = p_session_id and status = 'reserved' and items = p_items
  ) then
    raise exception using errcode = '22023', message = 'Checkout stock reservation is no longer valid';
  end if;
end;
$$;

create function public.release_checkout_stock(p_session_id text)
returns void language plpgsql security invoker set search_path = '' as $$
declare
  reserved_items jsonb;
begin
  update public.storefront_checkout_stock set status = 'released'
  where stripe_session_id = p_session_id and status = 'reserved'
  returning items into reserved_items;
  if found then
    perform public.change_storefront_stock(reserved_items, 'release');
  end if;
end;
$$;

create function public.complete_checkout_stock()
returns trigger language plpgsql security invoker set search_path = '' as $$
declare
  reserved_items jsonb;
begin
  if new.metadata ->> 'stock_reservation' is distinct from '1' then
    return new;
  end if;

  update public.storefront_checkout_stock set status = 'sold'
  where stripe_session_id = new.stripe_session_id and status = 'reserved'
  returning items into reserved_items;
  if not found then
    raise exception using errcode = '23514', message = 'A paid checkout is missing its stock reservation';
  end if;
  perform public.change_storefront_stock(reserved_items, 'complete');
  return new;
end;
$$;

create function public.sell_reseller_stock()
returns trigger language plpgsql security invoker set search_path = '' as $$
begin
  perform public.change_storefront_stock(new.lines, 'sell');
  return new;
end;
$$;

create trigger orders_complete_checkout_stock after insert on public.orders
  for each row execute function public.complete_checkout_stock();
create trigger reseller_orders_sell_stock after insert on public.reseller_orders
  for each row execute function public.sell_reseller_stock();

revoke all on function public.change_storefront_stock(jsonb, text), public.reserve_checkout_stock(text, timestamptz, jsonb),
  public.release_checkout_stock(text), public.complete_checkout_stock(), public.sell_reseller_stock()
  from public, anon, authenticated;
grant execute on function public.change_storefront_stock(jsonb, text), public.reserve_checkout_stock(text, timestamptz, jsonb),
  public.release_checkout_stock(text), public.complete_checkout_stock(), public.sell_reseller_stock() to service_role;
