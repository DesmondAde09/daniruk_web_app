import { getGiftCardBrand, getGiftCardBrands, getTradeQuote, submitTrade } from '@/data/trade';
import type { GiftCardBrand, Transaction } from '@/data/types';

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


describe('default gift-card catalogue', () => {
  it('offers no-rate defaults only when the live catalogue is empty', async () => {
    fetchMock
      .mockResolvedValueOnce(apiResponse([]))
      .mockResolvedValueOnce(apiResponse({ error: { message: 'Not found' } }, 404));

    const brands = await getGiftCardBrands();
    expect(brands.map((item) => item.id)).toEqual(['apple', 'steam']);
    expect(brands.every((item) => item.ratePerDollar === 0)).toBe(true);
    await expect(getGiftCardBrand('apple')).resolves.toMatchObject({
      id: 'apple',
      name: 'Apple Gift Card',
      ratePerDollar: 0,
      minUsd: 10,
      maxUsd: 500,
    });
    expect(request(1)[0]).toBe('https://api.danirukexchange.com/api/v1/trade/brands/apple');
  });

  it('uses the live catalogue whenever it has brands', async () => {
    fetchMock.mockResolvedValueOnce(apiResponse([brand]));

    await expect(getGiftCardBrands()).resolves.toEqual([brand]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
