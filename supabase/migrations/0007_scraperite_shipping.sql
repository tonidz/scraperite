alter table public.checkout_notifications
  drop constraint checkout_notifications_recipient_check,
  add constraint checkout_notifications_recipient_check check (recipient in ('customer', 'admin', 'shipping'));

create or replace function public.mark_scraperite_checkout_notification_sent(
  p_order_id uuid, p_recipient text, p_claim_id uuid
)
returns boolean language plpgsql security invoker set search_path = '' as $$
begin
  update public.checkout_notifications
    set sent_at = now(), claim_id = null
    where order_id = p_order_id and recipient = p_recipient
      and claim_id = p_claim_id and sent_at is null;
  if not found then return false; end if;
  if p_recipient = 'customer' then
    update public.orders set customer_email_sent = true where id = p_order_id;
  elsif p_recipient = 'admin' then
    update public.orders set admin_email_sent = true where id = p_order_id;
  end if;
  return true;
end;
$$;

create function public.ship_scraperite_order(
  p_id uuid, p_staff_id uuid, p_number text, p_url text, p_carrier text
)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if not exists (
    select 1 from auth.users where id = p_staff_id
    and (role::text in ('admin', 'super_admin') or raw_app_meta_data ->> 'role' in ('admin', 'super_admin'))
  ) then return false; end if;

  update public.orders set
    status = 'shipped',
    updated_at = now(),
    metadata = coalesce(metadata, '{}'::jsonb) || jsonb_strip_nulls(jsonb_build_object(
      'tracking_number', p_number, 'tracking_url', p_url, 'carrier', p_carrier
    ))
  where id = p_id and status = 'processing' and payment_status = 'paid';
  if not found then
    return exists (
      select 1 from public.checkout_notifications where order_id = p_id and recipient = 'shipping'
    );
  end if;

  insert into public.checkout_notifications (order_id, recipient)
    values (p_id, 'shipping') on conflict do nothing;
  return true;
end;
$$;

revoke all on function public.ship_scraperite_order(uuid, uuid, text, text, text)
  from public, anon, authenticated;
grant execute on function public.ship_scraperite_order(uuid, uuid, text, text, text) to service_role;
