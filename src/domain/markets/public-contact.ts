import { z } from 'zod';

// Historical country values remain readable; new V1 activity is Egypt only.
export const activeCountry = z.literal('EG');
export function resolveActiveCountry(value: unknown): 'EG' {
  if (value === undefined || value === 'SA') return 'EG';
  return activeCountry.parse(value);
}
export const publicCountry = z.enum(['SA', 'EG']);
export const marketCookie = 'naql365_market';
export type PublicCountry = z.infer<typeof publicCountry>;

// Intentionally public contact configuration. Payment destinations are never read here.
export const marketContact = {
  SA: { display: '0558985250', destination: '966558985250' },
  EG: { display: '01009402374', destination: '201009402374' },
} as const satisfies Record<PublicCountry, { display: string; destination: string }>;

const requestReference = z
  .string()
  .regex(/^(O-)?N365-[0-9]{6}-[0-9]{6,}$/)
  .max(40);

export function whatsappUrl(
  country: PublicCountry,
  locale: 'ar' | 'en',
  reference?: string,
): string {
  const contact = marketContact[publicCountry.parse(country)];
  // Accept a reference only, never free-form text, a URL, contact data or a token.
  const safeReference = reference === undefined ? undefined : requestReference.parse(reference);
  const message = safeReference
    ? locale === 'ar'
      ? `مرحبًا، أحتاج مساعدة بخصوص طلب Naql365 رقم ${safeReference}.`
      : `Hello, I need help with Naql365 request ${safeReference}.`
    : locale === 'ar'
      ? 'مرحبًا، أتواصل معكم من موقع Naql365 وأحتاج مساعدة بخصوص خدمة نقل.'
      : 'Hello, I am contacting you from Naql365 and need help with a transport service.';
  return `https://wa.me/${contact.destination}?text=${encodeURIComponent(message)}`;
}

type EnquiryLocale = 'ar' | 'en';
type PublicBasketLine = { name: Record<EnquiryLocale, string>; quantity: number };

function publicLabel(label: string) {
  return label.toWellFormed().replace(/\s+/gu, ' ').trim().slice(0, 120).toWellFormed();
}

function egyptEnquiryLink(message: string) {
  return `https://wa.me/${marketContact.EG.destination}?text=${encodeURIComponent(message)}`;
}

export function storeEnquiryWhatsAppUrl(locale: EnquiryLocale, lines: readonly PublicBasketLine[]) {
  if (!lines.length) return null;
  const intro =
    locale === 'ar'
      ? 'مرحبًا، أود الاستفسار عن السعر والتوفر للأصناف التالية من نقل 365:'
      : 'Hello, I would like a price and availability quote for these Naql365 items:';
  const items = lines.map(({ name, quantity }) => `- ${publicLabel(name[locale])} × ${quantity}`);
  return egyptEnquiryLink([intro, ...items].join('\n'));
}

export function transportEnquiryWhatsAppUrl(locale: EnquiryLocale, serviceName?: string) {
  if (!serviceName) return whatsappUrl('EG', locale);
  const name = publicLabel(serviceName);
  const message =
    locale === 'ar'
      ? `مرحبًا، أود الاستفسار عن عرض سعر لخدمة «${name}» من نقل 365.`
      : `Hello, I would like a quote for the Naql365 service: ${name}.`;
  return egyptEnquiryLink(message);
}
