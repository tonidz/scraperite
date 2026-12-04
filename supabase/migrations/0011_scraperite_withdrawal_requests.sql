create table public.withdrawal_requests (
  id uuid primary key default gen_random_uuid(),
  receipt_hash text not null unique check (receipt_hash ~ '^[0-9a-f]{64}$'),
  lang text not null check (lang in ('sv', 'en')),
  customer_name text not null check (char_length(btrim(customer_name)) between 1 and 160),
  customer_email text check (char_length(customer_email) <= 254),
  order_reference text not null check (char_length(btrim(order_reference)) between 1 and 220),
  items text not null check (char_length(btrim(items)) between 1 and 1600),
  proof_method text not null check (proof_method in ('email', 'download')),
  received_at timestamptz not null default now(),
  handled_at timestamptz,
  customer_notified_at timestamptz,
  admin_notified_at timestamptz,
  check (proof_method <> 'email' or customer_email is not null)
);

create index withdrawal_requests_received_idx on public.withdrawal_requests (received_at desc);
alter table public.withdrawal_requests enable row level security;
revoke all on public.withdrawal_requests from public, anon, authenticated;
grant select, insert, update on public.withdrawal_requests to service_role;
