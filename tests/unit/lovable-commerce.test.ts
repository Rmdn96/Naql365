import { expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/en',
}));
const basket = vi.hoisted(() => ({
  lines: [] as {
    id: string;
    slug: string;
    name: { ar: string; en: string };
    unitMinor: null;
    sku: string;
    revision: number;
    quantity: number;
  }[],
  pending: false,
}));
vi.mock('@/components/store/guest-basket', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/components/store/guest-basket')>()),
  useGuestBasket: () => basket,
}));
import { SourceCommerce } from '@/components/lovable/commerce';
import type { CatalogProduct } from '@/components/lovable/adapter';
const product: CatalogProduct = {
  id: '91000000-0000-4000-8000-000000000001',
  slug: 'test-carton',
  revision: 1,
  category: 'packing',
  name: { ar: 'صندوق اختبار', en: 'Test carton' },
  spec: { ar: '', en: '' },
  retail: 1000,
  specifications: [],
  image: '/store-assets/packing-carton-test-v1.png',
  media: [
    {
      src: '/store-assets/packing-carton-test-v1.png',
      altAr: 'صورة معتمدة',
      altEn: 'Approved image',
    },
  ],
};
it.each(['ar', 'en'] as const)(
  'renders governed products with approved media metadata (%s)',
  (locale) => {
    const html = renderToStaticMarkup(
      createElement(SourceCommerce, {
        initialLocale: locale,
        initialMarket: 'EG',
        view: 'home',
        products: [product],
        categories: [],
        available: true,
      }),
    );
    expect(html.match(/cm-product store-product/g)).toHaveLength(1);
    expect(html).toContain(`alt="${locale === 'ar' ? 'صورة معتمدة' : 'Approved image'}"`);
    expect(html).toContain('/' + locale + '/request');
    expect(html).toContain('/' + locale + '/store/products/test-carton');
    expect(html).not.toMatch(/supplierEntitlement|supplierReference|sessionStorage/);
  },
);
it('retains non-purchasable empty state and guest cart access', () => {
  const html = renderToStaticMarkup(
    createElement(SourceCommerce, {
      initialLocale: 'en',
      initialMarket: 'EG',
      view: 'home',
      products: [],
      categories: [],
      available: false,
    }),
  );
  expect(html).not.toContain('cm-product store-product');
  expect(html).toContain('Purchasing is currently unavailable');
  expect(html).toContain('/en/request');
});
it.each(['ar', 'en'] as const)(
  'keeps %s home, catalog and product presentation under Naql365 responsibility',
  (locale) => {
    for (const view of ['home', 'catalog', 'product']) {
      const html = renderToStaticMarkup(
        createElement(SourceCommerce, {
          initialLocale: locale,
          initialMarket: 'EG',
          view,
          productId: product.slug,
          products: [product],
          categories: [],
          available: true,
        }),
      );
      expect(html).toContain(
        view === 'product'
          ? 'Naql365'
          : locale === 'ar'
            ? 'انقل أغراضك بسهولة وأمان'
            : 'Move your belongings with confidence',
      );
      expect(html).not.toMatch(/supplier|المورد/i);
      if (view === 'product')
        expect(html).toContain(
          locale === 'ar'
            ? 'تأكيد التوفر من Naql365 مطلوب'
            : 'Availability confirmation by Naql365 required',
        );
    }
  },
);

it.each(['ar', 'en'] as const)('displays approved products in %s with intake closed', (locale) => {
  const render = (view: string) =>
    renderToStaticMarkup(
      createElement(SourceCommerce, {
        initialLocale: locale,
        initialMarket: 'EG',
        view,
        productId: product.slug,
        products: [{ ...product, retail: null }],
        categories: [],
        quote: true,
        available: false,
        catalogVisible: true,
      }),
    );
  for (const view of ['home', 'product']) {
    const html = render(view);
    expect(html).toContain(product.name[locale]);
    expect(html).toContain(locale === 'ar' ? 'السعر عند الاستفسار' : 'Price on request');
    expect(html).toContain(
      locale === 'ar'
        ? 'الطلب الإلكتروني غير متاح حاليًا'
        : 'Online ordering is currently unavailable',
    );
    expect(html).toContain(locale === 'ar' ? 'اطلب عرض سعر' : 'Request a quote');
  }
  expect(render('home')).toContain('/' + locale + '/store/products/' + product.slug);
  const cart = render('cart');
  expect(cart).not.toContain('name="phone"');
  expect(cart).toContain(
    locale === 'ar'
      ? 'الطلب الإلكتروني غير متاح حاليًا'
      : 'Online ordering is currently unavailable',
  );
});

it.each(['ar', 'en'] as const)(
  'offers manual cart enquiry without reopening checkout (%s)',
  (locale) => {
    basket.lines = [
      {
        id: product.id,
        slug: product.slug,
        name: product.name,
        unitMinor: null,
        sku: 'BOX-001',
        revision: 1,
        quantity: 3,
      },
    ];
    const render = (catalogVisible: boolean, available = false) =>
      renderToStaticMarkup(
        createElement(SourceCommerce, {
          initialLocale: locale,
          initialMarket: 'EG',
          view: 'cart',
          products: [],
          categories: [],
          quote: true,
          available,
          notice: available ? { version: '2026-11-enquiry-v1', consentRequired: true } : null,
          catalogVisible,
        }),
      );
    try {
      const button =
        locale === 'ar' ? 'استفسر عن سعر السلة على واتساب' : 'Ask for a cart quote on WhatsApp';
      const html = render(true);
      expect(html).toContain(button);
      expect(html).toContain(encodeURIComponent(`- ${product.name[locale]} × 3`));
      expect(html).not.toContain('name="phone"');
      const open = render(true, true);
      expect(open).toContain(button);
      expect(open).toContain('name="phone"');
      expect(open).toContain('name="consent"');
      expect(open).not.toContain('name="address"');
      expect(render(false)).not.toContain(button);
      basket.pending = true;
      expect(render(true)).not.toContain(button);
    } finally {
      basket.lines = [];
      basket.pending = false;
    }
  },
);

it.each(['ar', 'en'] as const)(
  'renders the unified storefront hero without a badge (%s)',
  (locale) => {
    const html = renderToStaticMarkup(
      createElement(SourceCommerce, {
        initialLocale: locale,
        initialMarket: 'EG',
        view: 'home',
        products: [product],
        categories: [],
        available: false,
        quote: true,
        catalogVisible: true,
      }),
    );
    const hero = html.match(/<header class="launch-intro">([\s\S]+?)<\/header>/)?.[1];
    expect(hero).toBeDefined();
    expect(hero).toContain('launch-intro-copy');
    expect(hero).toContain('href="#store-products"');
    expect(hero).toContain(`href="/${locale}/transport"`);
    expect(hero).toContain('packing-studio.webp');
    expect(hero).toContain(locale === 'ar' ? 'مشهد توضيحي' : 'Illustrative scene');
    expect(hero).not.toMatch(/packing-caption|صورة توضيحية|>Illustration</);
    const trust = html.match(/<ul class="launch-trust">([\s\S]+?)<\/ul>/)?.[1];
    expect(trust?.match(/aria-hidden="true"/g)).toHaveLength(3);
  },
);
