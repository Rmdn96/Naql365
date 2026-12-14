import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { isLocale } from '@/i18n/config';
import { GuestExchange } from '@/components/guest/access';
import seo from '@/i18n/commercial-quote-seo.json';
// The root layout's default title is the internal platform name; the guest
// continuation page shows the public storefront title instead.
export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return {
    robots: { index: false, follow: false },
    ...(isLocale(locale) ? { title: { absolute: seo.home[locale].title } } : {}),
  };
}
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <GuestExchange locale={locale} />;
}
