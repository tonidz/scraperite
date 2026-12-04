alter table public.guest_order_links add column reseller_application jsonb;

create function public.issue_reseller_application_link(
  p_email text, p_token_hash text, p_application jsonb
) returns boolean language plpgsql security invoker set search_path = '' as $$
begin
  if not public.issue_guest_order_link(p_email, p_token_hash) then return false; end if;
  update public.guest_order_links set reseller_application = p_application
    where token_hash = p_token_hash;
  return true;
end;
$$;

create function public.redeem_reseller_application_link(
  p_token_hash text, p_session_hash text
) returns uuid language plpgsql security invoker set search_path = '' as $$
declare
  application jsonb;
  application_id uuid;
begin
  select reseller_application into application from public.guest_order_links
    where token_hash = p_token_hash;
  if application is null then return null; end if;
  if not public.redeem_guest_order_link(p_token_hash, p_session_hash) then return null; end if;

  application_id := public.submit_reseller_application(p_session_hash, application);
  if application_id is null then raise exception 'Could not submit verified reseller application'; end if;

  update public.guest_order_links set reseller_application = null where token_hash = p_token_hash;
  return application_id;
end;
$$;

revoke all on function public.issue_reseller_application_link(text, text, jsonb),
  public.redeem_reseller_application_link(text, text) from public, anon, authenticated;
grant execute on function public.issue_reseller_application_link(text, text, jsonb),
  public.redeem_reseller_application_link(text, text) to service_role;
