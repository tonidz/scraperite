create function public.read_admin_overview()
returns jsonb language sql stable security invoker set search_path = '' as $$
  with days as (
    select (now() at time zone 'Europe/Stockholm')::date - n as day
    from generate_series(0, 13) as n
  ), sales as (
    select id, created_at, customer_name as customer, total as amount, 'b2c' as channel, items::jsonb as lines
    from public.orders
    where payment_status = 'paid' and lower(currency) = 'sek' and status <> 'cancelled'
      and created_at >= ((select min(day) from days)::timestamp at time zone 'Europe/Stockholm')
    union all
    select id, created_at, company_name, total_ex_vat, 'b2b', lines
    from public.reseller_orders
    where status <> 'cancelled'
      and created_at >= ((select min(day) from days)::timestamp at time zone 'Europe/Stockholm')
  ), daily as (
    select day, coalesce(sum(amount) filter (where channel = 'b2c'), 0) as retail,
      coalesce(sum(amount) filter (where channel = 'b2b'), 0) as wholesale
    from days left join sales on (sales.created_at at time zone 'Europe/Stockholm')::date = day
    group by day
  ), recent as (
    select id, created_at, customer, amount, channel from sales order by created_at desc, id limit 8
  ), product_lines as (
    select coalesce(product.name, nullif(split_part(line.name, ' · ', 1), ''), line.sku) as name, line.quantity
    from sales
    cross join lateral jsonb_to_recordset(
      case when jsonb_typeof(lines) = 'array' then lines else '[]'::jsonb end
    ) as line(product_id text, sku text, name text, quantity integer)
    left join public.storefront_products as product on product.id = line.product_id
    where line.quantity > 0
  ), popular as (
    select name, sum(quantity) as quantity from product_lines where name is not null
    group by name order by quantity desc, name limit 5
  )
  select jsonb_build_object(
    'retail', (select sum(retail) from daily),
    'wholesale', (select sum(wholesale) from daily),
    'order_count', (select count(*) from sales),
    'daily', (select jsonb_agg(to_jsonb(daily) order by day) from daily),
    'recent', coalesce((select jsonb_agg(to_jsonb(recent) order by created_at desc, id) from recent), '[]'::jsonb),
    'popular', coalesce((select jsonb_agg(to_jsonb(popular) order by quantity desc, name) from popular), '[]'::jsonb),
    'to_ship', (select count(*) from public.orders where status = 'processing' and payment_status = 'paid'),
    'reseller_received', (select count(*) from public.reseller_orders where status = 'received'),
    'applications', (select count(*) from public.reseller_applications where status = 'pending'),
    'withdrawals', (select count(*) from public.withdrawal_requests where handled_at is null),
    'out_of_stock', (select count(*) from public.storefront_products where active and stock_quantity = stock_reserved)
  );
$$;

create function public.read_admin_customers(p_channel text, p_search text, p_offset integer)
returns table(
  customer_key text, name text, email text, registration_number text,
  order_count bigint, last_order_at timestamptz, last_order_id uuid
) language sql stable security invoker set search_path = '' as $$
  with retail_orders as (
    select id, lower(btrim(customer_email)) as email, nullif(btrim(customer_name), '') as name, created_at
    from public.orders where p_channel = 'b2c' and nullif(btrim(customer_email), '') is not null
  ), retail_totals as (
    select retail_orders.email, count(*) as count from retail_orders group by retail_orders.email
  ), retail_latest as (
    select distinct on (retail_orders.email) * from retail_orders
    order by retail_orders.email, created_at desc nulls last, id desc
  ), companies as (
    select application.id::text, application.company_name, application.email, application.registration_number,
      totals.count, latest.created_at, latest.id
    from public.reseller_applications as application
    cross join lateral (
      select count(*) as count from public.reseller_orders where application_id = application.id
    ) as totals
    left join lateral (
      select id, created_at from public.reseller_orders where application_id = application.id
      order by created_at desc, id desc limit 1
    ) as latest on true
    where p_channel = 'b2b' and application.status = 'approved'
  ), customers as (
    select latest.email as customer_key, latest.name, latest.email, null::text as registration_number,
      totals.count as order_count, latest.created_at as last_order_at, latest.id as last_order_id
    from retail_latest as latest join retail_totals as totals on totals.email = latest.email
    union all
    select * from companies
  )
  select * from customers
  where strpos(lower(concat_ws(' ', customers.name, customers.email, customers.registration_number)), lower(coalesce(p_search, ''))) > 0
  order by customers.last_order_at desc nulls last, customers.customer_key
  limit 26 offset greatest(p_offset, 0);
$$;

revoke all on function public.read_admin_overview(), public.read_admin_customers(text,text,integer)
  from public, anon, authenticated;
grant execute on function public.read_admin_overview(), public.read_admin_customers(text,text,integer) to service_role;
