import Image from 'next/image';
import Link from 'next/link';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { ArrowRight, Check, MapPin, Phone } from 'lucide-react';
import { packingBoxes, packingBoxesPath } from '@/i18n/packing-boxes';
import { isLocale } from '@/i18n/config';
import { publicCatalogue, selectedPublicCountry } from '@/infrastructure/markets/public';
import { quoteCatalog, quoteMode } from '@/infrastructure/store/quotes';
import { enquiryStatus } from '@/infrastructure/requests/enquiry';
import { appUrl } from '@/infrastructure/config/server-env';
import { marketContact, transportEnquiryWhatsAppUrl } from '@/domain/markets/public-contact';
import { SourceImage } from '@/components/lovable/source-image';
import { transportCopy, transportServices } from '@/components/transport/premium-copy';
import '@/styles/transport-premium.css';

const featured = ['BOX-001', 'BBL-002', 'STR-001', 'TAP-001', 'KIT-001'];
const assets = '/transport-services/';
const hero = assets + 'hero.webp';
const serviceRank = (name: string) => {
  const index = transportServices.findIndex((service) => service.name === name);
  return index === -1 ? transportServices.length : index;
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = transportCopy[locale];
  return {
    title: { absolute: t.title },
    description: t.description,
    alternates: {
      canonical: '/' + locale + '/transport',
      languages: { ar: '/ar/transport', en: '/en/transport' },
    },
    openGraph: { title: t.title, description: t.description, images: [hero] },
  };
}

export default async function TransportPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams?: Promise<{ service?: string | string[] }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = transportCopy[locale];
  const ar = locale === 'ar';
  const [selection, country, markets, notice, catalogue] = await Promise.all([
    searchParams,
    selectedPublicCountry(),
    publicCatalogue(),
    enquiryStatus('transport'),
    quoteMode() ? quoteCatalog() : null,
  ]);
  const market = markets.find((m) => m.country === country);
  const services = [...(market?.services ?? [])].sort(
    (a, b) => serviceRank(a.nameEn) - serviceRank(b.nameEn),
  );
  const cities =
    market?.cities.filter((city) => city.pickupEligible || city.deliveryEligible) ?? [];
  const supplies = featured.flatMap(
    (sku) => catalogue?.items.filter((item) => item.sku === sku) ?? [],
  );
  const selected = services.find((service) => service.id === selection?.service);
  const name = ar ? 'nameAr' : 'nameEn';
  const request = '/' + locale + '/request';
  const quote = notice ? t.quote : t.enquire;
  const serviceHref = (id: string) => request + '?service=' + encodeURIComponent(id);
  const phone = 'tel:+' + marketContact.EG.destination;
  const whatsapp = transportEnquiryWhatsAppUrl(
    locale,
    country === 'EG' ? selected?.[name] : undefined,
  );
  const intro = country === 'EG' ? t.intro : t.coverageNote;
  const nonce = (await headers()).get('x-nonce') ?? undefined;
  const origin = appUrl().origin;
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: t.services,
    description: intro,
    url: origin + '/' + locale + '/transport',
    image: origin + hero,
    provider: { '@type': 'Organization', name: 'Naql365', url: origin },
    areaServed: cities.map((city) => ({ '@type': 'AdministrativeArea', name: city[name] })),
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: t.services,
      itemListElement: services.map((service) => ({ '@type': 'Service', name: service[name] })),
    },
  };
  const whatsappLink = (
    <a className="button move-whatsapp" href={whatsapp} target="_blank" rel="noopener noreferrer">
      <Image src="/brand/whatsapp-glyph.svg" width={19} height={19} alt="" unoptimized />
      {t.whatsapp}
    </a>
  );
  return (
    <div className="transport-premium">
      <script
        nonce={nonce}
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }}
      />
      <section className="move-hero" aria-labelledby="move-title">
        <div className="move-hero-copy">
          <h1 id="move-title">{t.heading}</h1>
          <p>{intro}</p>
          <div className="move-actions">
            <Link className="button button--primary" href={request}>
              {quote}
              <ArrowRight size={17} aria-hidden="true" />
            </Link>
            <a className="button button--secondary" href="#transport-services">
              {t.explore}
            </a>
            {whatsappLink}
          </div>
        </div>
        <figure className="move-hero-image">
          <Image
            src={hero}
            width={1320}
            height={880}
            sizes="(max-width: 730px) 100vw, 610px"
            alt={t.heroAlt}
            preload
          />
          <figcaption>{t.image}</figcaption>
        </figure>
      </section>
      <section aria-labelledby="transport-services" className="move-section">
        <h2 id="transport-services">{t.services}</h2>
        {services.length ? (
          <div className="move-service-grid">
            {services.map((service) => {
              const details = transportServices.find((item) => item.name === service.nameEn);
              return (
                <article className="move-service-card" key={service.id}>
                  {details && (
                    <Image
                      src={assets + details.image + '.webp'}
                      width={660}
                      height={440}
                      sizes="(max-width: 560px) 100vw, (max-width: 950px) 50vw, 390px"
                      alt=""
                    />
                  )}
                  <div>
                    <h3>{service[name]}</h3>
                    <p>{details?.[locale] ?? t.coverageNote}</p>
                    <Link href={serviceHref(service.id)} aria-label={quote + ' · ' + service[name]}>
                      {quote}
                      <ArrowRight size={16} aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <p role="status">{t.unavailable}</p>
        )}
      </section>
      <section className="move-section move-split" aria-labelledby="moving-benefits">
        <div className="move-panel">
          <h2 id="moving-benefits">{t.why}</h2>
          <ul className="move-benefits">
            {t.benefits.map((benefit) => (
              <li key={benefit}>
                <Check size={20} aria-hidden="true" />
                {benefit}
              </li>
            ))}
          </ul>
        </div>
        <div className="move-panel">
          <h2>{t.coverage}</h2>
          <p>{t.coverageNote}</p>
          {!!cities.length && (
            <ul className="move-cities">
              {cities.map((city) => (
                <li key={city.id}>
                  <MapPin size={20} aria-hidden="true" />
                  {city[name]}
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
      <section className="move-section" aria-labelledby="moving-steps">
        <h2 id="moving-steps">{t.stepsTitle}</h2>
        <ol className="move-steps">
          {t.steps.map((step, i) => (
            <li key={step}>
              <span aria-hidden="true">{i + 1}</span>
              {step}
            </li>
          ))}
        </ol>
      </section>
      <section className="move-section move-panel" aria-labelledby="moving-shop">
        <h2 id="moving-shop">{t.shop}</h2>
        <p>{t.shopText}</p>
        {!!supplies.length && (
          <div className="move-supply-grid">
            {supplies.map((item) => {
              const media = item.media[0];
              const title = ar ? item.content.title_ar : item.content.title_en;
              return (
                <Link
                  href={'/' + locale + '/store/products/' + encodeURIComponent(item.slug)}
                  className="move-supply"
                  key={item.id}
                >
                  {media && (
                    <SourceImage
                      src={media.src}
                      alt=""
                      width={320}
                      height={220}
                      sizes="(max-width: 620px) 45vw, 220px"
                    />
                  )}
                  <span>{title}</span>
                </Link>
              );
            })}
          </div>
        )}
        <div className="move-actions">
          <Link className="button button--primary" href={'/' + locale + '#store-products'}>
            {t.browse}
          </Link>
          {catalogue && (
            <Link className="button button--secondary" href={'/' + locale + packingBoxesPath}>
              {packingBoxes[locale].link}
            </Link>
          )}
          <Link className="button button--secondary" href={'/' + locale + '/store/cart'}>
            {t.cart}
          </Link>
        </div>
      </section>
      <section className="move-section move-questions" aria-labelledby="moving-questions">
        <h2 id="moving-questions">{t.faqTitle}</h2>
        {t.faq.map(([question, answer]) => (
          <details key={question}>
            <summary>{question}</summary>
            <p>{answer}</p>
          </details>
        ))}
      </section>
      <section
        className="move-section move-panel move-enquiry"
        id="enquire"
        aria-labelledby="moving-enquiry"
      >
        <h2 id="moving-enquiry">{t.next}</h2>
        {selected && (
          <p>
            <strong>{t.selected}</strong> · {selected[name]}
          </p>
        )}
        <p>{notice ? t.open : t.closed}</p>
        <div className="move-actions">
          {notice && (
            <Link
              className="button button--primary"
              href={selected ? serviceHref(selected.id) : request}
            >
              {t.quote}
            </Link>
          )}
          <a className="button button--primary" href={phone}>
            <Phone size={17} aria-hidden="true" />
            {t.call}
          </a>
          {whatsappLink}
          <Link className="button button--secondary" href={'/' + locale + '/guest'}>
            {t.track}
          </Link>
        </div>
      </section>
    </div>
  );
}
