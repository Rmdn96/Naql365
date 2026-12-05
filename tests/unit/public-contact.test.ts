import { expect, test } from 'vitest';
import {
  storeEnquiryWhatsAppUrl,
  transportEnquiryWhatsAppUrl,
  whatsappUrl,
} from '@/domain/markets/public-contact';
import { mvpAnalyticsEvent } from '@/domain/guest/analytics';
import { createGuestSecret } from '@/infrastructure/guest/secret';

test('public contact follows country independently of language', () => {
  for (const locale of ['ar', 'en'] as const) {
    expect(new URL(whatsappUrl('SA', locale)).pathname).toBe('/966558985250');
    expect(new URL(whatsappUrl('EG', locale)).pathname).toBe('/201009402374');
    expect(
      new URL(whatsappUrl('EG', locale, 'N365-202609-000125')).searchParams.get('text'),
    ).toContain('N365-202609-000125');
  }
});

test('WhatsApp refuses arbitrary payloads and capability tokens', () => {
  for (const value of [
    createGuestSecret(),
    'https://example.invalid/proof',
    'N365-202609-000125&token=private',
    'recipient@example.invalid',
  ])
    expect(() => whatsappUrl('SA', 'ar', value)).toThrow();
});

test('analytics allow only finite non-sensitive fields', () => {
  const event = { event: 'whatsapp_clicked', market: 'EG', context: 'checkout' };
  expect(mvpAnalyticsEvent.safeParse(event).success).toBe(true);
  for (const field of [
    'token',
    'phone',
    'url',
    'latitude',
    'account_number',
    'proof_url',
    'reference',
  ])
    expect(mvpAnalyticsEvent.safeParse({ ...event, [field]: 'private' }).success).toBe(false);
  expect(mvpAnalyticsEvent.safeParse({ ...event, context: '/ar/guest#private' }).success).toBe(
    false,
  );
});

test('cart enquiry includes only localized product names and quantities', () => {
  const lines = [
    { name: { ar: 'كرتونة زجاج', en: 'Glass box' }, quantity: 2, requestId: 'not-for-whatsapp' },
    { name: { ar: 'رول تغليف', en: 'Packing roll' }, quantity: 7 },
  ];
  for (const locale of ['ar', 'en'] as const) {
    const link = new URL(storeEnquiryWhatsAppUrl(locale, lines)!);
    expect(link.origin + link.pathname).toBe('https://wa.me/201009402374');
    const message = link.searchParams.get('text');
    expect(message).toContain(`- ${lines[0]!.name[locale]} × 2`);
    expect(message).toContain(`- ${lines[1]!.name[locale]} × 7`);
    expect(message).not.toContain('not-for-whatsapp');
    expect([...link.searchParams.keys()]).toEqual(['text']);
  }
  expect(storeEnquiryWhatsAppUrl('ar', [])).toBeNull();
});

test('transport enquiry includes the selected service and keeps the generic fallback', () => {
  for (const [locale, name] of [
    ['ar', 'نقل الأثاث المنزلي'],
    ['en', 'Moving & packing'],
  ] as const) {
    expect(transportEnquiryWhatsAppUrl(locale)).toBe(whatsappUrl('EG', locale));
    const link = new URL(transportEnquiryWhatsAppUrl(locale, name));
    expect(link.pathname).toBe('/201009402374');
    expect(link.searchParams.get('text')).toContain(name);
    expect([...link.searchParams.keys()]).toEqual(['text']);
  }
});
