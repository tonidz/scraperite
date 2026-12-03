create table public.staff_sign_in_links (
  user_id uuid primary key references auth.users(id) on delete cascade,
  requested_at timestamptz not null default now(),
  token_hash text unique
);

alter table public.staff_sign_in_links enable row level security;
revoke all on public.staff_sign_in_links from public, anon, authenticated;
grant select, update on public.staff_sign_in_links to service_role;

create function public.claim_staff_sign_in_link(p_email text)
returns uuid language sql security definer set search_path = '' as $$
  insert into public.staff_sign_in_links as links (user_id)
  select id from auth.users
  where lower(email) = p_email and email_confirmed_at is not null
    and (role::text in ('admin', 'super_admin') or raw_app_meta_data ->> 'role' in ('admin', 'super_admin'))
  on conflict (user_id) do update set requested_at = now(), token_hash = null
  where links.requested_at <= now() - interval '1 minute'
  returning user_id;
$$;

revoke all on function public.claim_staff_sign_in_link(text) from public, anon, authenticated;
grant execute on function public.claim_staff_sign_in_link(text) to service_role;
