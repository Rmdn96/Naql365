import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/infrastructure/store/quotes', () => ({
  quoteMode: () => process.env.NAQL365_STORE_QUOTE_MODE === 'true',
  quoteCatalog: vi.fn(async () => ({
    enabled: true,
    intake_enabled: false,
    items: [{ slug: 'box-001' }],
  })),
}));

import sitemap from '@/app/sitemap';
import { generateMetadata } from '@/app/[locale]/packing-boxes/page';
import { quoteCatalog } from '@/infrastructure/store/quotes';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

function mode(environment: string, enabled: boolean) {
  vi.stubEnv('APP_ENV', environment);
  vi.stubEnv('APP_URL', 'https://naql365.com');
  vi.stubEnv('NAQL365_STORE_QUOTE_MODE', String(enabled));
}

describe('packing boxes search entry point', () => {
  it.each(['ar', 'en'])('gives the %s guide self-canonical bilingual metadata', async (locale) => {
    mode('production', true);
    const metadata = await generateMetadata({ params: Promise.resolve({ locale }) });
    expect(metadata.alternates).toEqual({
      canonical: '/' + locale + '/packing-boxes',
      languages: { ar: '/ar/packing-boxes', en: '/en/packing-boxes' },
    });
    expect(metadata.description).toMatch(locale === 'ar' ? /القاهرة والجيزة/ : /Cairo and Giza/);
  });

  it('lists both versions without removing current product and service URLs', async () => {
    mode('production', true);
    const entries = await sitemap();
    const site = 'https://naql365.com';
    expect(entries.map((entry) => entry.url)).toEqual(
      expect.arrayContaining([
        site + '/ar/packing-boxes',
        site + '/en/packing-boxes',
        site + '/ar/transport',
        site + '/en/store/products/box-001',
      ]),
    );
    expect(entries.find((entry) => entry.url === site + '/ar/packing-boxes')?.alternates).toEqual({
      languages: { ar: site + '/ar/packing-boxes', en: site + '/en/packing-boxes' },
    });
  });

  it('does not expose a staging sitemap or fetch the production catalogue there', async () => {
    mode('staging', true);
    expect(await sitemap()).toEqual([]);
    expect(quoteCatalog).not.toHaveBeenCalled();
  });

  it('does not list or serve the guide when the storefront is out of quote mode', async () => {
    mode('production', false);
    expect((await sitemap()).map((entry) => entry.url)).toEqual([
      'https://naql365.com/ar',
      'https://naql365.com/en',
    ]);
    await expect(generateMetadata({ params: Promise.resolve({ locale: 'ar' }) })).rejects.toThrow(
      'NEXT_HTTP_ERROR_FALLBACK;404',
    );
  });
});
