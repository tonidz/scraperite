-- Local sample orders for guest sign-in. These use fictitious customer data
-- and are inserted directly so no order notifications are created.
insert into public.orders (
  stripe_session_id, customer_email, customer_name, items, subtotal,
  shipping_cost, total, status, payment_status, metadata, created_at
)
values
  (
    'cs_test_scraperite_demo_SR041051', 'kund@example.test', 'Testkund',
    '[
      {"name":"Big Gripper - Orange","quantity":1,"unitAmount":12000,"total":12000},
      {"name":"Wide Gripper – Orange","quantity":1,"unitAmount":20000,"total":20000}
    ]',
    32000, 2900, 34900, 'shipped', 'paid', '{"tracking_number":"DEMO012345"}',
    '2026-12-01T10:00:00Z'
  ),
  (
    'cs_test_scraperite_demo_SR041027', 'kund@example.test', 'Testkund',
    '[{"name":"Lil’ Gripper Mix pack","quantity":2,"unitAmount":12000,"total":24000}]',
    24000, 2900, 26900, 'delivered', 'paid', '{}', '2026-11-18T10:00:00Z'
  ),
  (
    'cs_test_scraperite_demo_SR041018', 'annan-kund@example.test', 'Annan testkund',
    '[{"name":"Lil’ Gripper Orange pack","quantity":1,"unitAmount":12000,"total":12000}]',
    12000, 2900, 14900, 'delivered', 'paid', '{}', '2026-11-07T10:00:00Z'
  )
on conflict (stripe_session_id) do nothing;
