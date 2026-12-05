import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { expect, test } from 'vitest';
import { marketDate } from '@/domain/markets/model';
import { foundationDatabase } from '../helpers/database.mjs';

test('opens both price enquiry channels atomically and pauses without losing accepted enquiries', async () => {
  const db = await foundationDatabase();
  const org = '91000000-0000-4000-8000-000000000001';
  const scope = '96000000-0000-4000-8000-000000000001';
  const staff = '92000000-0000-4000-8000-000000000002';
  const market = '95000000-0000-4000-8000-000000000001';
  const region = randomUUID();
  const city = randomUUID();
  const service = randomUUID();
  const activation = readFileSync('scripts/operations/set-public-enquiry-intake.sql', 'utf8');
  const config = (key: string, value: string) =>
    db.query('select set_config($1,$2,false)', ['naql365.' + key, value]);
  const status = async () =>
    (
      await db.query(`select public.enquiry_intake_status('store') shop,
      public.enquiry_intake_status('transport') transport,
      (public.store_quote_catalog()->>'intake_enabled')::boolean store_enabled`)
    ).rows[0];
  const project = async (sql: string) => (await db.query(sql)).rows[0];
  let storeRevision = 0;
  const submitStore = (consent: boolean, id = randomUUID()) =>
    db.query<{ reference: string }>('select public.store_submit_quote($1,$2,$3) reference', [
      id,
      JSON.stringify({
        full_name: 'Fixture shopper',
        phone: '01000000001',
        governorate: 'CAIRO',
        area: 'Fixture area',
        notice_version: '2026-11-enquiry-v1',
        consent,
      }),
      JSON.stringify([{ sku: 'SYNTHETIC', quantity: 2, revision: storeRevision }]),
    ]);
  const submitTransport = (consent: boolean, id = randomUUID()) =>
    db.query<{ reference: string }>('select public.submit_transport_enquiry($1,$2) reference', [
      id,
      JSON.stringify({
        first_name: 'Fixture mover',
        phone: '01000000002',
        service_id: service,
        pickup_id: city,
        delivery_id: city,
        preferred_date: marketDate(new Date(), 'Africa/Cairo'),
        description: 'Fixture shipment',
        notice_version: '2026-11-enquiry-v1',
        consent,
      }),
    ]);
  try {
    await db.exec(
      readFileSync('supabase/tests/store_purchase.test.sql', 'utf8').split('-- FIXTURE END.')[0]! +
        '\ncommit;',
    );
    await db.query('insert into private.customer_enrollment(organization_id) values($1)', [org]);
    await db.query('insert into private.store_quote_launch(scope_id,enabled) values($1,true)', [
      scope,
    ]);
    await db.query(
      "insert into public.market_regions(id,organization_id,market_id,code,name_ar,name_en,administrative_type) values($1,$2,$3,'CAIRO','القاهرة','Cairo','governorate')",
      [region, org, market],
    );
    await db.query(
      "insert into public.market_cities(id,organization_id,market_id,region_id,code,name_ar,name_en) values($1,$2,$3,$4,'CAIRO','القاهرة','Cairo')",
      [city, org, market, region],
    );
    await db.query(
      "insert into public.services(id,organization_id,code,name_ar,name_en,active) values($1,$2,'furniture','نقل الأثاث','Furniture moving',true)",
      [service, org],
    );
    await db.query(
      'insert into public.market_services(organization_id,market_id,service_id,active) values($1,$2,$3,true)',
      [org, market, service],
    );
    await db.query(
      'insert into public.service_areas(organization_id,market_id,service_id,city_id,active,pickup_eligible,delivery_eligible) values($1,$2,$3,$4,true,true,true)',
      [org, market, service, city],
    );
    await config('enquiry_action', 'open');
    await config('enquiry_org', org);
    await config('enquiry_scope', scope);
    expect(await status()).toEqual({ shop: null, transport: null, store_enabled: false });
    await expect(db.exec(activation)).rejects.toThrow('Both channels need');
    const expires = new Date(Date.now() + 86_400_000).toISOString();
    await config('store_authority_ref', 'ISOLATED-FIXTURE-STORE');
    await config('transport_authority_ref', 'ISOLATED-FIXTURE-TRANSPORT');
    await config('store_authority_until', expires);
    await config('transport_authority_until', expires);
    await expect(db.exec(activation)).rejects.toThrow('approved, visible quote catalogue');
    await db.query(
      "insert into public.user_roles(organization_id,profile_id,role_id) select $1,$2,id from public.roles where code='SUPER_ADMIN' on conflict do nothing",
      [org, staff],
    );
    await db.query("select set_config('request.jwt.claim.sub',$1,false)", [staff]);
    const listing = (
      await db.query<{ id: string; revision: number }>(
        "select id,revision from private.store_products where sku='SYNTHETIC'",
      )
    ).rows[0]!;
    await db.exec('set role authenticated');
    await db.query('select public.store_approve_quote_product($1,$2,true)', [
      listing.id,
      listing.revision,
    ]);
    await db.exec('reset role');
    const updatedListing = await db.query<{ revision: number }>(
      "select revision from private.store_products where sku='SYNTHETIC'",
    );
    storeRevision = Number(updatedListing.rows[0]!.revision);
    await config('enquiry_org', randomUUID());
    await expect(db.exec(activation)).rejects.toThrow('Storefront scope does not match');
    await config('enquiry_org', org);
    await config('transport_authority_until', '2020-01-01T00:00:00Z');
    await expect(db.exec(activation)).rejects.toThrow('Both channels need');
    expect(await status()).toEqual({ shop: null, transport: null, store_enabled: false });
    await config('transport_authority_until', expires);
    await db.exec(activation);
    const notice = { version: '2026-11-enquiry-v1', consentRequired: true };
    expect(await status()).toEqual({ shop: notice, transport: notice, store_enabled: true });
    await db.exec('set role anon');
    await expect(submitStore(false)).rejects.toMatchObject({ code: 'PT409' });
    await expect(submitTransport(false)).rejects.toMatchObject({ code: 'PT409' });
    const presentedStore = (await submitStore(true)).rows[0]!.reference;
    const presentedTransport = (await submitTransport(true)).rows[0]!.reference;
    expect(presentedStore).toMatch(/^Q-[a-f0-9]{32}$/);
    expect(presentedTransport).toMatch(/^T-[a-f0-9]{32}$/);
    await db.exec('reset role; set role authenticated');
    expect(await project('select public.store_quote_queue() queue')).toEqual({
      queue: [expect.objectContaining({ reference: presentedStore })],
    });
    expect(await project('select public.transport_enquiry_queue() queue')).toEqual({
      queue: [expect.objectContaining({ reference: presentedTransport })],
    });
    await db.exec('reset role');
    await config('enquiry_action', 'pause');
    await db.exec(activation);
    expect(await status()).toEqual({ shop: null, transport: null, store_enabled: false });
    await db.exec('set role anon');
    await expect(submitStore(true)).rejects.toMatchObject({ code: 'PT409' });
    await expect(submitTransport(true)).rejects.toMatchObject({ code: 'PT409' });
    await db.exec('reset role');
    expect(await project('select count(*)::int n from private.store_quote_requests')).toEqual({
      n: 1,
    });
    expect(await project('select count(*)::int n from private.transport_enquiries')).toEqual({
      n: 1,
    });
    expect(await project('select count(*)::int n from private.store_payments')).toEqual({ n: 0 });
    expect(await project('select count(*)::int n from public.orders')).toEqual({ n: 0 });
  } finally {
    await db.close();
  }
}, 60_000);
