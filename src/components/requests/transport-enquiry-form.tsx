'use client';

import { useRef, useState, type FormEvent } from 'react';
import type { Locale } from '@/i18n/config';
import type { EnquiryNotice } from '@/domain/requests/enquiry';
import { useHydrated } from '@/components/ui/use-hydrated';
import { EnquiryPrivacyNotice } from './enquiry-notice';

type Choice = { id: string; nameAr: string; nameEn: string };

export function TransportEnquiryForm({
  locale,
  notice,
  services,
  selectedService,
  pickup,
  delivery,
}: {
  locale: Locale;
  notice: EnquiryNotice;
  services: Choice[];
  selectedService?: string | undefined;
  pickup: Choice[];
  delivery: Choice[];
}) {
  const ar = locale === 'ar';
  const hydrated = useHydrated();
  const attempt = useRef<{ id: string; body: string } | null>(null);
  const sending = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [reference, setReference] = useState('');
  const choices = (items: Choice[]) =>
    items.map((item) => (
      <option key={item.id} value={item.id}>
        {ar ? item.nameAr : item.nameEn}
      </option>
    ));
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending.current) return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    const body = {
      ...Object.fromEntries(fields),
      notice_version: notice.version,
      consent: fields.has('consent'),
    };
    const serialized = JSON.stringify(body);
    if (attempt.current?.body !== serialized)
      attempt.current = { id: crypto.randomUUID(), body: serialized };
    sending.current = true;
    setBusy(true);
    setError(false);
    try {
      const response = await fetch('/api/guest/transport-enquiry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...body, request_id: attempt.current.id }),
      });
      if (!response.ok) throw new Error('Enquiry rejected');
      const result: { reference?: string } = await response.json();
      if (!result.reference || !/^T-[a-f0-9]{32}$/.test(result.reference))
        throw new Error('Missing reference');
      form.reset();
      attempt.current = null;
      setReference(result.reference);
    } catch {
      setError(true);
    } finally {
      sending.current = false;
      setBusy(false);
    }
  }
  return (
    <section className="container page narrow">
      <h1>{ar ? 'استفسر عن خدمات النقل' : 'Ask about transport services'}</h1>
      <p>
        {ar
          ? 'استفسار غير ملزم. نرد لتأكيد التوفر ومراجعة احتياجاتك.'
          : 'Send a non-binding enquiry so we can review availability and your needs.'}
      </p>
      {reference ? (
        <p role="status">
          {ar ? 'تم استلام استفسارك' : 'Enquiry received'} · <bdi>{reference}</bdi>
        </p>
      ) : (
        <form className="stack" method="post" onSubmit={submit}>
          <fieldset disabled={!hydrated || busy} className="stack">
            <EnquiryPrivacyNotice locale={locale} notice={notice} />
            <label>
              {ar ? 'الاسم الأول' : 'First name'}
              <input name="first_name" autoComplete="given-name" required maxLength={80} />
            </label>
            <label>
              {ar ? 'رقم الهاتف' : 'Phone'}
              <input
                name="phone"
                type="tel"
                dir="ltr"
                autoComplete="tel"
                required
                pattern="[+]?[0-9]{8,15}"
                maxLength={16}
              />
            </label>
            <label>
              {ar ? 'الخدمة' : 'Service'}
              <select name="service_id" defaultValue={selectedService ?? ''} required>
                <option value="" disabled>
                  {ar ? 'اختر' : 'Choose'}
                </option>
                {choices(services)}
              </select>
            </label>
            <label>
              {ar ? 'منطقة الاستلام' : 'Pickup area'}
              <select name="pickup_id" defaultValue="" required>
                <option value="" disabled>
                  {ar ? 'اختر' : 'Choose'}
                </option>
                {choices(pickup)}
              </select>
            </label>
            <label>
              {ar ? 'منطقة التسليم' : 'Delivery area'}
              <select name="delivery_id" defaultValue="" required>
                <option value="" disabled>
                  {ar ? 'اختر' : 'Choose'}
                </option>
                {choices(delivery)}
              </select>
            </label>
            <label>
              {ar ? 'التاريخ المطلوب' : 'Preferred date'}
              <input name="preferred_date" type="date" required />
            </label>
            <label>
              {ar ? 'وصف مختصر للأغراض' : 'Brief description of items'}
              <textarea name="description" required maxLength={600} />
            </label>
            <button className="button button--primary" type="submit">
              {busy ? (ar ? 'جارٍ الإرسال…' : 'Sending…') : ar ? 'إرسال الاستفسار' : 'Send enquiry'}
            </button>
          </fieldset>
          {error && (
            <p role="alert">
              {ar
                ? 'تعذر تأكيد الإرسال. راجع البيانات أو أعد المحاولة بنفسها.'
                : 'We could not confirm submission. Check your details or retry with the same information.'}
            </p>
          )}
        </form>
      )}
    </section>
  );
}
