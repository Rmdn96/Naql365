import { availableMarkets } from '@/infrastructure/markets/service';
import { notFound, redirect } from 'next/navigation';
import { isLocale } from '@/i18n/config';
import { customerDictionary } from '@/i18n/customer';
import { customerPage } from '@/infrastructure/requests/page-access';
import { StartRequest } from '@/components/requests/wizard';
import { GuestStart } from '@/components/guest/access';
import {
  commercialAdminOnly,
  transportIntakeEnabled,
} from '@/infrastructure/config/deployment-env';
import { getPublicEnv } from '@/infrastructure/config/public-env';
import { createSupabaseServerClient } from '@/infrastructure/supabase/server';
import { selectedPublicCountry } from '@/infrastructure/markets/public';
import { enquiryStatus } from '@/infrastructure/requests/enquiry';
import { publicCatalogue } from '@/infrastructure/markets/public';
import { TransportEnquiryForm } from '@/components/requests/transport-enquiry-form';
import { z } from 'zod';
import { quickEntry } from '@/domain/requests/quick-entry';
export const metadata = { robots: { index: false, follow: false } };
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const query = await searchParams;
  const selectedService = z.uuid().safeParse(query.service).data;
  const notice = await enquiryStatus('transport');
  if (notice) {
    const market = (await publicCatalogue()).find((m) => m.country === 'EG');
    if (market)
      return (
        <TransportEnquiryForm
          locale={locale}
          notice={notice}
          services={market.services}
          selectedService={
            market.services.some((service) => service.id === selectedService)
              ? selectedService
              : undefined
          }
          pickup={market.cities.filter((c) => c.pickupEligible)}
          delivery={market.cities.filter((c) => c.deliveryEligible)}
        />
      );
  }
  if (!transportIntakeEnabled() || commercialAdminOnly()) {
    redirect(
      '/' +
        locale +
        '/transport' +
        (selectedService ? '?service=' + selectedService : '') +
        '#enquire',
    );
  }
  const preselection = quickEntry.safeParse(query).data;
  const signedIn =
    !commercialAdminOnly() && getPublicEnv()
      ? (await (await createSupabaseServerClient()).auth.getUser()).data.user
      : null;
  if (!signedIn)
    return (
      <GuestStart
        locale={locale}
        initialCountry={preselection?.country ?? (await selectedPublicCountry())}
        preselection={preselection}
      />
    );
  await customerPage(locale);
  const t = customerDictionary(locale);
  return (
    <div className="container page narrow">
      <h1>{t.request}</h1>
      <p>{t.savingHint}</p>
      <StartRequest
        locale={locale}
        markets={await availableMarkets()}
        preselection={preselection}
      />
    </div>
  );
}
