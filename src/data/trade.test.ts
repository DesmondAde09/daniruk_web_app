import {
  getFeaturedGiftCards,
  getGiftCardBrand,
  getGiftCardBrands,
  getGiftCardCatalog,
  getGiftCardCatalogBrand,
  getTradeCategories,
  getTradeQuote,
  getTradeRegions,
  submitTrade,
} from '@/data/trade';
import type { GiftCardBrand, GiftCardCatalogBrand, Transaction } from '@/data/types';

const fetchMock = vi.fn();
vi.stubGlobal('fetch', fetchMock);

const brand: GiftCardBrand = {
  id: 'apple/us',
  name: 'Apple Gift Card',
  category: 'Shopping',
  ratePerDollar: 1425,
  minUsd: 10,
  maxUsd: 500,
};

const catalogBrand: GiftCardCatalogBrand = {
  ...brand,
  categoryId: 'shopping',
  imageUrl: 'https://images.example.com/apple.png',
  imageFallback: 'AG',
  buyingRatePerDollar: 1425,
  sellingRatePerDollar: 1500,
  countries: [{ id: '2', name: 'United States', imageUrl: null }],
  currencies: ['USD'],
  isActive: true,
  isTradingEnabled: true,
  isTradingEligible: true,
  isFeatured: true,
  featuredSortOrder: 1,
};

const transaction: Transaction = {
  id: 'txn_server_99',
  type: 'trade',
  title: 'Apple Gift Card',
  amountKobo: 6_543_210,
  currency: 'NGN',
  status: 'pending',
  reference: 'DNR-SERVER-99',
  createdAt: '2026-12-07T10:00:00.000Z',
};

function apiResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    text: vi.fn().mockResolvedValue(JSON.stringify(body)),
  } as unknown as Response;
}

function request(callIndex: number): [string, RequestInit] {
  return fetchMock.mock.calls[callIndex] as [string, RequestInit];
}

beforeEach(() => {
  fetchMock.mockReset();
  localStorage.setItem('daniruk.session', 'test-token');
});

describe('trade API adapter', () => {
  it('loads the catalogue and selected brand and obtains the payout from the quote endpoint', async () => {
    const quote = { brandId: brand.id, amountUsd: 50, ratePerDollar: 1, payoutKobo: 6_543_210 };
    fetchMock
      .mockResolvedValueOnce(apiResponse([brand]))
      .mockResolvedValueOnce(apiResponse(brand))
      .mockResolvedValueOnce(apiResponse(quote));

    await expect(getGiftCardBrands()).resolves.toEqual([brand]);
    await expect(getGiftCardBrand(brand.id)).resolves.toEqual(brand);
    await expect(getTradeQuote(brand.id, 50)).resolves.toEqual(quote);

    expect(request(0)[0]).toBe('https://api.danirukexchange.com/api/v1/trade/brands');
    expect(request(1)[0]).toBe('https://api.danirukexchange.com/api/v1/trade/brands/apple%2Fus');
    expect(request(2)).toEqual([
      'https://api.danirukexchange.com/api/v1/trade/quote',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ brandId: brand.id, amountUsd: 50 }),
      }),
    ]);
  });

  it('uploads front then back sequentially and submits only the returned file IDs', async () => {
    const front = new File(['front'], 'front.jpg', { type: 'image/jpeg' });
    const back = new File(['back'], 'back.png', { type: 'image/png' });
    const events: string[] = [];
    fetchMock.mockImplementation(async (_url: string, init: RequestInit) => {
      if (init.body instanceof FormData) {
        const kind = String(init.body.get('kind'));
        events.push(kind);
        return apiResponse({ fileId: kind === 'trade-card-front' ? 'server-front-id' : 'server-back-id' });
      }
      events.push('submission');
      return apiResponse({ submission: { id: 'sub_server' }, transaction });
    });

    await expect(submitTrade({
      brandId: brand.id,
      amountUsd: 50,
      region: 'US',
      cardCode: 'CARD-123',
      frontImage: front,
      backImage: back,
    })).resolves.toEqual(transaction);

    expect(events).toEqual(['trade-card-front', 'trade-card-back', 'submission']);
    expect((request(0)[1].body as FormData).get('file')).toBe(front);
    expect((request(1)[1].body as FormData).get('file')).toBe(back);
    expect(request(2)[0]).toBe('https://api.danirukexchange.com/api/v1/trade/submissions');
    expect(JSON.parse(String(request(2)[1].body))).toEqual({
      brandId: brand.id,
      amountUsd: 50,
      region: 'US',
      cardCode: 'CARD-123',
      frontImageId: 'server-front-id',
      backImageId: 'server-back-id',
    });
  });
});


describe('expanded gift-card catalog', () => {
  it('uses server filters and pagination instead of hard-coded brands', async () => {
    const page = { data: [catalogBrand], meta: { current_page: 2, last_page: 4, per_page: 20, total: 65 } };
    fetchMock.mockResolvedValueOnce(apiResponse(page));

    await expect(getGiftCardCatalog({ page: 2, perPage: 20, search: 'amazon', category: 'shopping', country: '2', currency: 'USD', trading: 1 })).resolves.toEqual(page);
    expect(request(0)[0]).toBe('https://api.danirukexchange.com/api/v1/trade/catalog?page=2&perPage=20&search=amazon&category=shopping&country=2&currency=USD&trading=1');
  });

  it('loads featured brands and active category and country filters', async () => {
    const category = { id: 'shopping', name: 'Shopping', isActive: true, sortOrder: 1, brandCount: 1 };
    const region = { id: '2', name: 'United States', imageUrl: null, isActive: true, brandCount: 1 };
    fetchMock
      .mockResolvedValueOnce(apiResponse([catalogBrand]))
      .mockResolvedValueOnce(apiResponse([category]))
      .mockResolvedValueOnce(apiResponse([region]));

    await expect(getFeaturedGiftCards()).resolves.toEqual([catalogBrand]);
    await expect(getTradeCategories()).resolves.toEqual([category]);
    await expect(getTradeRegions()).resolves.toEqual([region]);
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      'https://api.danirukexchange.com/api/v1/trade/catalog/featured',
      'https://api.danirukexchange.com/api/v1/trade/categories',
      'https://api.danirukexchange.com/api/v1/trade/regions',
    ]);
  });

  it('finds a direct brand on later catalog pages and rejects unknown IDs', async () => {
    const empty = { data: [], meta: { current_page: 1, last_page: 2, per_page: 50, total: 51 } };
    fetchMock
      .mockResolvedValueOnce(apiResponse(empty))
      .mockResolvedValueOnce(apiResponse({ data: [catalogBrand], meta: { current_page: 2, last_page: 2, per_page: 50, total: 51 } }))
      .mockResolvedValueOnce(apiResponse({ data: [], meta: { current_page: 1, last_page: 1, per_page: 50, total: 0 } }));

    await expect(getGiftCardCatalogBrand(brand.id)).resolves.toEqual(catalogBrand);
    await expect(getGiftCardCatalogBrand('missing')).rejects.toThrow('Unknown gift card brand: missing');
    expect(request(0)[0]).toBe('https://api.danirukexchange.com/api/v1/trade/catalog?page=1&perPage=50');
    expect(request(1)[0]).toBe('https://api.danirukexchange.com/api/v1/trade/catalog?page=2&perPage=50');
  });
});
