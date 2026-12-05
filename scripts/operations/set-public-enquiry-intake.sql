-- Operator only. Not a migration or seed. Run in an explicitly targeted transaction.
do $activate$
declare
  action text := current_setting('naql365.enquiry_action', true);
  org uuid := nullif(current_setting('naql365.enquiry_org', true), '')::uuid;
  expected_scope uuid := nullif(current_setting('naql365.enquiry_scope', true), '')::uuid;
  store_ref text := nullif(btrim(current_setting('naql365.store_authority_ref', true)), '');
  transport_ref text := nullif(btrim(current_setting('naql365.transport_authority_ref', true)), '');
  store_until timestamptz := nullif(current_setting('naql365.store_authority_until', true), '')::timestamptz;
  transport_until timestamptz := nullif(current_setting('naql365.transport_authority_until', true), '')::timestamptz;
  scope private.store_policy_versions;
  catalogue jsonb;
begin
  if org is null or expected_scope is null or action is null or action not in ('open', 'pause') then
    raise exception 'Specify the action, organization and storefront scope';
  end if;

  -- Match the exact configured tenant, not whichever organization is returned first.
  select s.* into scope
    from private.store_quote_launch g
    join private.store_policy_versions s on s.id=g.scope_id
    where g.singleton and s.id=expected_scope and s.organization_id=org
      and s.kind='STOREFRONT_SCOPE' and s.currency='EGP'
    for update of g;
  if not found then
    raise exception 'Storefront scope does not match the configured gate';
  end if;

  if action='pause' then
    update private.store_quote_launch set intake_enabled=false where scope_id=expected_scope;
    update private.enquiry_intake_authority set valid_until=least(valid_until, now())
      where organization_id=org and channel in ('store', 'transport');
    return;
  end if;

  if store_ref is null or transport_ref is null or length(store_ref)>240
    or length(transport_ref)>240 or store_until is null or transport_until is null
    or not isfinite(store_until) or not isfinite(transport_until)
    or store_until<=now() or transport_until<=now() then
    raise exception 'Both channels need a documented, current authorization and finite expiry';
  end if;

  if (private.store_scope()).id is distinct from expected_scope
    or not private.store_quote_open(scope)
    or not exists (select 1 from private.customer_enrollment where organization_id=org)
    or (select count(*) from public.markets m join private.customer_enrollment e
          on e.organization_id=m.organization_id where m.country_code='EG' and m.active)<>1
    or not exists (
      select 1 from public.market_services ms
      join public.services s on (s.organization_id,s.id)=(ms.organization_id,ms.service_id)
      where ms.organization_id=org and ms.market_id=scope.market_id and ms.active and s.active
        and exists (select 1 from public.service_areas a
          where (a.organization_id,a.market_id,a.service_id)=(ms.organization_id,ms.market_id,ms.service_id)
            and a.active and a.pickup_eligible)
        and exists (select 1 from public.service_areas a
          where (a.organization_id,a.market_id,a.service_id)=(ms.organization_id,ms.market_id,ms.service_id)
            and a.active and a.delivery_eligible)
    ) then
    raise exception 'Egyptian enrollment, published storefront and transport coverage must be ready';
  end if;
  catalogue := public.store_quote_catalog();
  if coalesce((catalogue->>'enabled')::boolean, false) is not true
    or coalesce(jsonb_array_length(catalogue->'items'), 0)=0 then
    raise exception 'An approved, visible quote catalogue is required';
  end if;

  insert into private.enquiry_intake_authority
    (organization_id,channel,notice_version,consent_required,authority_reference,valid_until)
  values
    (org,'store','2026-11-enquiry-v1',true,store_ref,store_until),
    (org,'transport','2026-11-enquiry-v1',true,transport_ref,transport_until)
  on conflict (organization_id,channel) do update set
    notice_version=excluded.notice_version, consent_required=excluded.consent_required,
    authority_reference=excluded.authority_reference, valid_until=excluded.valid_until;
  update private.store_quote_launch set intake_enabled=true where scope_id=expected_scope;
end
$activate$;
