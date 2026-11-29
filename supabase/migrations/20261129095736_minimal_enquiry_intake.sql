-- Each channel remains closed until documented approval is configured for that channel.
create table private.enquiry_intake_authority (
  organization_id uuid not null references public.organizations(id),
  channel text not null check (channel in ('store','transport')),
  notice_version text not null check (notice_version = '2026-11-enquiry-v1'),
  consent_required boolean not null default true,
  authority_reference text not null check (length(btrim(authority_reference)) between 1 and 240),
  valid_until timestamptz not null,
  primary key (organization_id, channel)
);
alter table private.enquiry_intake_authority enable row level security;
revoke all on private.enquiry_intake_authority from public, anon, authenticated;

create function public.enquiry_intake_status(p_channel text) returns jsonb
language sql stable security definer set search_path='' as $$
  select coalesce((
    select jsonb_build_object('version', a.notice_version, 'consentRequired', a.consent_required)
    from private.enquiry_intake_authority a
    join private.customer_enrollment e using (organization_id)
    where a.channel=p_channel and a.valid_until>now()
    limit 1
  ), 'null'::jsonb)
$$;

create function private.require_enquiry_notice(p_org uuid, p_channel text, p_notice text, p_consent boolean)
returns void language plpgsql set search_path='' as $$
begin
  perform 1 from private.enquiry_intake_authority
    where organization_id=p_org and channel=p_channel and notice_version=p_notice
      and valid_until>now() and (not consent_required or p_consent is true)
    for share;
  if not found then
    raise exception 'Enquiry intake unavailable' using errcode='PT409';
  end if;
end $$;

alter table private.store_quote_requests add column enquiry_closed_at timestamptz;
create index store_enquiries_due_for_purge on private.store_quote_requests (enquiry_closed_at)
  where enquiry_closed_at is not null;

create function private.protect_store_enquiry() returns trigger
language plpgsql set search_path='' as $$
begin
  if old.contact ? 'notice_version' and
    (new.confirmed_at is distinct from old.confirmed_at or
     (old.enquiry_closed_at is not null and new.offer is distinct from old.offer))
  then
    raise exception 'Non-binding enquiry cannot be confirmed or reopened' using errcode='PT409';
  end if;
  return new;
end $$;
create trigger protect_store_enquiry before update on private.store_quote_requests
  for each row execute function private.protect_store_enquiry();

create table private.transport_enquiries (
  id uuid primary key,
  organization_id uuid not null,
  market_id uuid not null,
  service_id uuid not null,
  pickup_id uuid not null,
  delivery_id uuid not null,
  reference text not null unique,
  payload jsonb not null,
  created_at timestamptz not null default now(),
  closed_at timestamptz,
  foreign key (organization_id, market_id, service_id)
    references public.market_services(organization_id, market_id, service_id),
  foreign key (organization_id, market_id, pickup_id)
    references public.market_cities(organization_id, market_id, id),
  foreign key (organization_id, market_id, delivery_id)
    references public.market_cities(organization_id, market_id, id)
);
alter table private.transport_enquiries enable row level security;
revoke all on private.transport_enquiries from public, anon, authenticated;
create index transport_enquiries_queue on private.transport_enquiries(organization_id, market_id, created_at desc) where closed_at is null;
create index transport_enquiries_due_for_purge on private.transport_enquiries(closed_at) where closed_at is not null;

create function public.submit_transport_enquiry(p_request uuid, p_payload jsonb) returns text
language plpgsql security definer set search_path='' as $$
declare
  m public.markets;
  prior private.transport_enquiries;
  service uuid;
  pickup uuid;
  delivery uuid;
  ref text;
  today date;
  requested date;
begin
  if p_request is null
    or not private.store_keys(p_payload,
      array['first_name','phone','service_id','pickup_id','delivery_id','preferred_date','description','notice_version','consent'])
    or not private.store_text(p_payload->'first_name',80)
    or (p_payload->>'phone' ~ '^\+?[0-9]{8,15}$') is not true
    or not private.store_text(p_payload->'description',600)
    or (p_payload->>'preferred_date' ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$') is not true
    or jsonb_typeof(p_payload->'consent') is distinct from 'boolean'
  then raise exception 'Invalid enquiry' using errcode='22023'; end if;

  service:=(p_payload->>'service_id')::uuid;
  pickup:=(p_payload->>'pickup_id')::uuid;
  delivery:=(p_payload->>'delivery_id')::uuid;
  requested:=(p_payload->>'preferred_date')::date;
  select market.* into m from public.markets market
    join private.customer_enrollment e on e.organization_id=market.organization_id
    where market.country_code='EG' and market.active;
  if not found then raise exception 'Enquiry intake unavailable' using errcode='PT409'; end if;
  perform private.require_enquiry_notice(
    m.organization_id,'transport',p_payload->>'notice_version',(p_payload->>'consent')::boolean);

  perform pg_advisory_xact_lock(hashtextextended('transport-enquiry:'||p_request::text,0));
  select * into prior from private.transport_enquiries where id=p_request and organization_id=m.organization_id;
  if found then
    if prior.payload<>p_payload then raise exception 'Enquiry changed' using errcode='P4091'; end if;
    return prior.reference;
  end if;

  today:=(now() at time zone m.timezone)::date;
  if requested not between today and today+365
    or not exists(select 1 from public.market_services ms join public.services s
      on (s.organization_id,s.id)=(ms.organization_id,ms.service_id)
      where (ms.organization_id,ms.market_id,ms.service_id)=(m.organization_id,m.id,service)
        and ms.active and s.active)
    or not exists(select 1 from public.service_areas a
      where (a.organization_id,a.market_id,a.service_id,a.city_id)=(m.organization_id,m.id,service,pickup)
        and a.active and a.pickup_eligible)
    or not exists(select 1 from public.service_areas a
      where (a.organization_id,a.market_id,a.service_id,a.city_id)=(m.organization_id,m.id,service,delivery)
        and a.active and a.delivery_eligible)
  then raise exception 'Invalid route or date' using errcode='22023'; end if;

  perform private.consume_guest_budget(m.organization_id,'create',md5('transport:enquiry:all')::uuid,100,true);
  perform private.consume_guest_budget(m.organization_id,'create',
    md5('transport:enquiry:phone:'||ltrim(p_payload->>'phone','+'))::uuid,5,true);
  ref:='T-'||replace(gen_random_uuid()::text,'-','');
  insert into private.transport_enquiries(id,organization_id,market_id,service_id,pickup_id,delivery_id,reference,payload)
    values(p_request,m.organization_id,m.id,service,pickup,delivery,ref,p_payload);
  return ref;
end $$;

create function public.transport_enquiry_queue() returns jsonb
language plpgsql security definer set search_path='' as $$
begin
  return coalesce((
    select jsonb_agg(q order by q.created_at desc) from (
      select t.id,t.reference,t.created_at,t.payload->>'first_name' as first_name,
        t.payload->>'phone' as phone,t.payload->>'description' as description,
        t.payload->>'preferred_date' as preferred_date,s.name_ar as service_ar,s.name_en as service_en,
        p.name_ar as pickup_ar,p.name_en as pickup_en,d.name_ar as delivery_ar,d.name_en as delivery_en
      from private.transport_enquiries t
      join public.services s on (s.organization_id,s.id)=(t.organization_id,t.service_id)
      join public.market_cities p on (p.organization_id,p.market_id,p.id)=(t.organization_id,t.market_id,t.pickup_id)
      join public.market_cities d on (d.organization_id,d.market_id,d.id)=(t.organization_id,t.market_id,t.delivery_id)
      where t.closed_at is null and private.is_commercial_admin(auth.uid())
        and private.has_permission(t.organization_id,'pricing.calculate')
      order by t.created_at desc limit 100
    ) q
  ),'[]');
end $$;

create function public.close_nonbinding_enquiry(p_channel text,p_id uuid) returns void
language plpgsql security definer set search_path='' as $$
declare s private.store_policy_versions;
begin
  if not coalesce(private.is_commercial_admin(auth.uid()),false) then
    raise exception 'Access denied' using errcode='42501';
  end if;
  if p_channel='store' then
    s:=private.store_scope();
    perform private.store_staff(s.organization_id,s.market_id,array['store.orders.read']);
    update private.store_quote_requests set enquiry_closed_at=coalesce(enquiry_closed_at,now())
      where id=p_id and organization_id=s.organization_id and contact ? 'notice_version' and confirmed_at is null;
  elsif p_channel='transport' then
    update private.transport_enquiries set closed_at=coalesce(closed_at,now())
      where id=p_id and private.has_permission(organization_id,'pricing.calculate');
  else
    raise exception 'Unknown channel' using errcode='22023';
  end if;
  if not found then raise exception 'Enquiry unavailable' using errcode='42501'; end if;
end $$;

-- An authorized operator enables scheduling only after verifying retention and backups.
-- Older orders, legacy drafts, confirmed offers and financial records are excluded.
create function private.purge_closed_enquiries() returns jsonb
language plpgsql set search_path='' as $$
declare shop integer; transport integer;
begin
  delete from private.store_quote_requests where enquiry_closed_at <= now()-interval '30 days'
    and confirmed_at is null and contact ? 'notice_version';
  get diagnostics shop=row_count;
  delete from private.transport_enquiries where closed_at <= now()-interval '30 days';
  get diagnostics transport=row_count;
  return jsonb_build_object('store',shop,'transport',transport);
end $$;

revoke all on function private.require_enquiry_notice(uuid,text,text,boolean),
  private.protect_store_enquiry(), private.purge_closed_enquiries() from public,anon,authenticated;
revoke all on function public.enquiry_intake_status(text),public.submit_transport_enquiry(uuid,jsonb),
  public.transport_enquiry_queue(),public.close_nonbinding_enquiry(text,uuid) from public,anon,authenticated;
grant execute on function public.enquiry_intake_status(text),public.submit_transport_enquiry(uuid,jsonb) to anon,authenticated;
grant execute on function public.transport_enquiry_queue(),public.close_nonbinding_enquiry(text,uuid) to authenticated;

create or replace function public.store_submit_quote(p_request uuid,p_contact jsonb,p_items jsonb) returns text
language plpgsql security definer set search_path='' as $$
declare s private.store_policy_versions; prior private.store_quote_requests; p private.store_products;
  item jsonb; item_snapshot jsonb; items jsonb='[]'; seen text[]='{}'; sku text;
  digest text; ref text;
begin
  if p_request is null or p_contact is null or p_items is null or octet_length(p_items::text)>6000
    or not private.store_keys(p_contact,array['full_name','phone','governorate','area'],array['notes','address','notice_version','consent'])
    or not private.store_text(p_contact->'full_name',120)
    or not private.store_text(p_contact->'phone',16) or (p_contact->>'phone') !~ '^\+?[0-9]{8,15}$'
    or (p_contact->>'governorate' in ('CAIRO','GIZA')) is not true
    or not private.store_text(p_contact->'area',100)
    or (p_contact?'notes' and not private.store_text(p_contact->'notes',500))
    or jsonb_typeof(p_items) is distinct from 'array'
  then raise exception 'Invalid quote request' using errcode='22023'; end if;
  if jsonb_array_length(p_items) not between 1 and 30 then
    raise exception 'Invalid quote request' using errcode='22023'; end if;
  s:=private.store_scope();
  perform pg_advisory_xact_lock(hashtextextended('store-quote:'||p_request::text,0));
  digest:=encode(sha256(convert_to(jsonb_build_array(p_contact,p_items)::text,'UTF8')),'hex');
  select * into prior from private.store_quote_requests where id=p_request and organization_id=s.organization_id;
  if found then
    if prior.intent_hash<>digest then raise exception 'Request changed' using errcode='P4091'; end if;
    return prior.reference;
  end if;
  perform 1 from private.store_quote_launch where singleton and scope_id = s.id and enabled and intake_enabled for share;
  if not found or not private.store_quote_open(s) then raise exception 'Quote requests unavailable' using errcode='PT409'; end if;
  if p_contact ? 'address' or length(btrim(p_contact->>'full_name'))>80 or jsonb_typeof(p_contact->'consent') is distinct from 'boolean'
    then raise exception 'Invalid enquiry' using errcode='22023'; end if;
  perform private.require_enquiry_notice(s.organization_id,'store',p_contact->>'notice_version',(p_contact->>'consent')::boolean);
  perform private.consume_guest_budget(s.organization_id,'create',md5('store:quote:all')::uuid,100,true);
  perform private.consume_guest_budget(s.organization_id,'create',md5('store:quote:phone:'||ltrim(p_contact->>'phone','+'))::uuid,5,true);
  for item in select value from jsonb_array_elements(p_items) loop
    sku:=item->>'sku';
    if not private.store_keys(item,array['sku','quantity','revision'])
      or not private.store_text(item->'sku',80) or sku=any(seen)
      or jsonb_typeof(item->'quantity') is distinct from 'number' or (item->>'quantity') !~ '^[1-9][0-9]?$'
      or jsonb_typeof(item->'revision') is distinct from 'number' or (item->>'revision') !~ '^[1-9][0-9]{0,14}$'
    then raise exception 'Invalid quote item' using errcode='22023'; end if;
    select * into p from private.store_products
      where organization_id=s.organization_id and store_products.sku=item->>'sku'
        and revision=(item->>'revision')::bigint for share;
    item_snapshot:=private.store_quote_item(p);
    if item_snapshot is null then raise exception 'Quote item unavailable' using errcode='PT409'; end if;
    seen:=array_append(seen,sku);
    items:=items||jsonb_build_array(item_snapshot||jsonb_build_object('quantity',(item->>'quantity')::int));
  end loop;
  ref:='Q-'||replace(gen_random_uuid()::text,'-','');
  insert into private.store_quote_requests(id,organization_id,reference,intent_hash,contact,items)
    values(p_request,s.organization_id,ref,digest,p_contact,items);
  return ref;
exception when others then
  if sqlstate in ('22023','PT409','PT429','P4091') then
    raise exception 'Quote request rejected' using errcode=sqlstate;
  end if;
  raise exception 'Quote request unavailable' using errcode='XX000';
end $$;
