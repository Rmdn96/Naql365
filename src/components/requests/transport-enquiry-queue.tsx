import { closeEnquiry } from '@/app/enquiry-actions';
import { transportEnquiryQueue } from '@/domain/requests/enquiry';
import type { Locale } from '@/i18n/config';
import { createSupabaseServerClient } from '@/infrastructure/supabase/server';

export async function TransportEnquiryQueue({ locale }: { locale: Locale }) {
  const client = await createSupabaseServerClient();
  const result = await client.rpc('transport_enquiry_queue');
  const queue = transportEnquiryQueue.safeParse(result.data);
  const ar = locale === 'ar';
  return (
    <section className="staff-panel">
      <h2>{ar ? 'استفسارات النقل غير الملزمة' : 'Non-binding transport enquiries'}</h2>
      {result.error || !queue.success ? (
        <p role="alert">{ar ? 'تعذّر تحميل الاستفسارات' : 'Enquiries unavailable'}</p>
      ) : !queue.data.length ? (
        <p>{ar ? 'لا توجد استفسارات مفتوحة.' : 'No open enquiries.'}</p>
      ) : (
        queue.data.map((row) => (
          <article className="card stack" key={row.id}>
            <h3>
              <bdi>{row.reference}</bdi>
            </h3>
            <p>
              {row.first_name} ·{' '}
              <a href={'tel:' + row.phone}>
                <bdi>{row.phone}</bdi>
              </a>
            </p>
            <p>
              {ar ? row.service_ar : row.service_en} · {ar ? row.pickup_ar : row.pickup_en} →{' '}
              {ar ? row.delivery_ar : row.delivery_en} · <bdi>{row.preferred_date}</bdi>
            </p>
            <p>{row.description}</p>
            <form action={closeEnquiry.bind(null, locale, 'transport', row.id)}>
              <button className="button button--secondary" type="submit">
                {ar ? 'إغلاق الاستفسار' : 'Close enquiry'}
              </button>
            </form>
          </article>
        ))
      )}
    </section>
  );
}
