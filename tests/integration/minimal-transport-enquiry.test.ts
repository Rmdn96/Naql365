import { expect, test } from 'vitest';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { foundationDatabase } from '../helpers/database.mjs';
import { marketDate } from '@/domain/markets/model';

test('receives a minimal anonymous transport enquiry without a draft or tax and exposes it only to authorized staff', async () => {
  const db = await foundationDatabase();
  const org = '21000000-0000-4000-8000-000000000001';
  const operator = '11000000-0000-4000-8000-000000000001';
  const id = randomUUID();
  try {
    await db.exec(
      readFileSync('supabase/tests/phase2.test.sql', 'utf8').split(
        'set local role authenticated;',
      )[0]! + 'commit;',
    );
    await db.query('insert into private.customer_enrollment(organization_id) values($1)', [org]);
    await db.query(
      `update public.market_tax_versions set active=false where market_id in
      (select id from public.markets where organization_id=$1 and country_code='EG')`,
      [org],
    );
    const data = (
      await db.query<{ service_id: string; city_id: string }>(
        `
      select a.service_id,a.city_id from public.service_areas a join public.markets m on m.id=a.market_id
      where m.organization_id=$1 and m.country_code='EG' and a.active and a.pickup_eligible and a.delivery_eligible
      order by a.service_id,a.city_id limit 1`,
        [org],
      )
    ).rows[0]!;
    expect(data).toBeDefined();
    const payload = {
      first_name: 'Test',
      phone: '01000000001',
      service_id: data.service_id,
      pickup_id: data.city_id,
      delivery_id: data.city_id,
      preferred_date: marketDate(new Date(Date.now() + 86400000), 'Africa/Cairo'),
      description: 'Two moving boxes',
      notice_version: '2026-11-enquiry-v1',
      consent: true,
    };
    const submit = async (patch = {}) =>
      (
        await db.query<{ r: string }>('select public.submit_transport_enquiry($1,$2) r', [
          id,
          JSON.stringify({ ...payload, ...patch }),
        ])
      ).rows[0]!.r;
    const queue = async () =>
      (await db.query<{ q: object[] }>('select public.transport_enquiry_queue() q')).rows[0]!.q;
    const baselineRequests = (await db.query('select count(*)::int n from public.requests')).rows;
    const baselineOrders = (await db.query('select count(*)::int n from public.orders')).rows;
    await db.exec('set role anon');
    await expect(submit()).rejects.toMatchObject({ code: 'PT409' });
    await expect(queue()).rejects.toMatchObject({ code: '42501' });
    await db.exec('reset role');
    await db.query(
      `insert into private.enquiry_intake_authority values
      ($1,'transport','2026-11-enquiry-v1',true,'isolated',now()+interval '1 day')`,
      [org],
    );
    await db.exec('set role anon');
    await expect(submit({ consent: false })).rejects.toMatchObject({ code: 'PT409' });
    await expect(submit({ delivery_id: randomUUID() })).rejects.toMatchObject({ code: '22023' });
    await expect(submit({ address: 'unnecessary' })).rejects.toMatchObject({ code: '22023' });
    const reference = await submit();
    expect(reference).toMatch(/^T-[a-f0-9]{32}$/);
    expect(await submit()).toBe(reference);
    await expect(submit({ description: 'changed' })).rejects.toMatchObject({ code: 'P4091' });
    await expect(db.query('select * from private.transport_enquiries')).rejects.toMatchObject({
      code: '42501',
    });
    await db.exec('reset role');
    await db.query("select set_config('request.jwt.claim.sub',$1,false)", [operator]);
    await db.exec('set role authenticated');
    expect(await queue()).toEqual([]);
    await db.exec('reset role');
    await db.query(
      `insert into public.user_roles(organization_id,profile_id,role_id)
      select $1,$2,id from public.roles where code='SUPER_ADMIN' on conflict do nothing`,
      [org, operator],
    );
    await db.exec('set role authenticated');
    expect(await queue()).toEqual([
      expect.objectContaining({ reference, description: payload.description }),
    ]);
    await db.query("select public.close_nonbinding_enquiry('transport',$1)", [id]);
    expect(await queue()).toEqual([]);
    await db.exec('reset role');
    expect((await db.query('select private.purge_closed_enquiries() r')).rows[0]).toEqual({
      r: { store: 0, transport: 0 },
    });
    await db.query(
      "update private.transport_enquiries set closed_at=now()-interval '31 days' where id=$1",
      [id],
    );
    expect((await db.query('select private.purge_closed_enquiries() r')).rows[0]).toEqual({
      r: { store: 0, transport: 1 },
    });
    expect((await db.query('select count(*)::int n from public.requests')).rows).toEqual(
      baselineRequests,
    );
    expect((await db.query('select count(*)::int n from public.orders')).rows).toEqual(
      baselineOrders,
    );
  } finally {
    await db.close();
  }
});
