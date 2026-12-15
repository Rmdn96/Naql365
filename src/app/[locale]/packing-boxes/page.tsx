import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { isLocale } from '@/i18n/config';
import { packingBoxes, packingBoxesPath } from '@/i18n/packing-boxes';
import { quoteCatalog, quoteMode } from '@/infrastructure/store/quotes';
import '@/styles/packing-boxes.css';

type PageProps = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale) || !quoteMode()) notFound();
  const { title, description } = packingBoxes[locale];
  const canonical = '/' + locale + packingBoxesPath;
  return {
    title: { absolute: title },
    description,
    alternates: {
      canonical,
      languages: { ar: '/ar' + packingBoxesPath, en: '/en' + packingBoxesPath },
    },
    openGraph: { title, description, url: canonical, type: 'website' },
  };
}

export default async function PackingBoxesPage({ params }: PageProps) {
  const { locale } = await params;
  if (!isLocale(locale) || !quoteMode()) notFound();
  const copy = packingBoxes[locale];
  const catalog = await quoteCatalog();
  const boxes = catalog.enabled
    ? catalog.items
        .filter((item) => item.category === 'box')
        .toSorted((a, b) => a.sku.localeCompare(b.sku, 'en', { numeric: true }))
    : [];
  const base = '/' + locale;
  return (
    <article className="packing-guide">
      <header>
        <h1>{copy.heading}</h1>
        <p>{copy.introduction}</p>
      </header>
      <section aria-labelledby="packing-box-choices">
        <h2 id="packing-box-choices">{copy.choose}</h2>
        <div className="packing-guide-grid">
          {copy.tips.map(([heading, description]) => (
            <div key={heading}>
              <h3>{heading}</h3>
              <p>{description}</p>
            </div>
          ))}
        </div>
      </section>
      {boxes.length > 0 && (
        <section aria-labelledby="packing-box-catalogue">
          <h2 id="packing-box-catalogue">{copy.products}</h2>
          <ul className="packing-guide-grid">
            {boxes.map((item) => (
              <li key={item.id}>
                <Link
                  prefetch={false}
                  href={base + '/store/products/' + encodeURIComponent(item.slug)}
                >
                  {locale === 'ar' ? item.content.title_ar : item.content.title_en}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section aria-labelledby="packing-box-quote">
        <h2 id="packing-box-quote">{copy.quote}</h2>
        <p>{copy.quoteDescription}</p>
        <div className="packing-guide-actions">
          <Link className="button button--primary" href={base + '?category=box#store-products'}>
            {copy.browse}
          </Link>
          <Link className="button button--secondary" href={base + '/transport'}>
            {copy.transport}
          </Link>
        </div>
      </section>
    </article>
  );
}
