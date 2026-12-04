create function public.read_admin_overview(p_days integer)
returns jsonb language sql stable security invoker set search_path = '' as $$
  with bounds as (
    select (now() at time zone 'Europe/Stockholm')::date as today,
      case when p_days in (1, 7, 30) then p_days else 30 end as length
  ), days as (
    select today - n as day from bounds cross join lateral generate_series(0, length - 1) as n
  ), all_sales as (
    select id, created_at, customer_name as customer, total as amount, 'b2c' as channel, items::jsonb as lines, status, stripe_session_id as reference
    from public.orders
    where payment_status = 'paid' and lower(currency) = 'sek' and status <> 'cancelled'
      and created_at >= ((select today - (2 * length - 1) from bounds)::timestamp at time zone 'Europe/Stockholm')
      and created_at < ((select today + 1 from bounds)::timestamp at time zone 'Europe/Stockholm')
    union all
    select id, created_at, company_name, total_ex_vat, 'b2b', lines, status, null::text
    from public.reseller_orders
    where status <> 'cancelled'
      and created_at >= ((select today - (2 * length - 1) from bounds)::timestamp at time zone 'Europe/Stockholm')
      and created_at < ((select today + 1 from bounds)::timestamp at time zone 'Europe/Stockholm')
  ), sales as (
    select * from all_sales
    where created_at >= ((select min(day) from days)::timestamp at time zone 'Europe/Stockholm')
  ), previous_sales as (
    select * from all_sales
    where created_at < ((select min(day) from days)::timestamp at time zone 'Europe/Stockholm')
  ), daily as (
    select day, coalesce(sum(amount) filter (where channel = 'b2c'), 0) as retail,
      coalesce(sum(amount) filter (where channel = 'b2b'), 0) as wholesale
    from days left join sales on (sales.created_at at time zone 'Europe/Stockholm')::date = day
    group by day
  ), recent as (
    select id, created_at, customer, amount, channel, status, reference from sales order by created_at desc, id limit 8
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
    'retail_count', (select count(*) from sales where channel = 'b2c'),
    'previous_total', (select coalesce(sum(amount), 0) from previous_sales),
    'previous_retail_average', (select coalesce(avg(amount), 0) from previous_sales where channel = 'b2c'),
    'oldest_application', (select min(created_at) from public.reseller_applications where status = 'pending'),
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

revoke all on function public.read_admin_overview(integer) from public, anon, authenticated;
grant execute on function public.read_admin_overview(integer) to service_role;

create function public.read_admin_order_list(p_channel text, p_status text, p_search text)
returns table(id uuid, channel text, customer text, customer_email text, amount integer, currency text,
              status text, payment_status text, reference text, created_at timestamptz)
language sql stable security invoker set search_path = '' as $$
  with orders as (
    select id, 'b2c'::text as channel, customer_name as customer, customer_email, total as amount,
           currency, status, payment_status, right(stripe_session_id, 8) as reference, created_at, null::text as purchase_order
    from public.orders where p_channel in ('all', 'b2c')
    union all
    select id, 'b2b', company_name, customer_email, total_ex_vat, 'sek', status, 'invoice', left(id::text, 8), created_at, purchase_order
    from public.reseller_orders where p_channel in ('all', 'b2b')
  )
  select id, channel, customer, customer_email, amount, currency, status, payment_status, reference, created_at
  from orders
  where (p_status is null or status = p_status)
    and strpos(lower(concat_ws(' ', id, customer, customer_email, reference, purchase_order)), lower(coalesce(p_search, ''))) > 0
  order by created_at desc, id
  limit 80;
$$;

revoke all on function public.read_admin_order_list(text, text, text) from public, anon, authenticated;
grant execute on function public.read_admin_order_list(text, text, text) to service_role;
