import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { TradeBrandsPage, TradeDetailsPage, TradeReviewPage, TradeSuccessPage } from '@/features/trade';
import type { GiftCardBrand, Transaction } from '@/data/types';

const fetchMock = vi.fn();
vi.stubGlobal('fetch', fetchMock);
Object.defineProperty(URL, 'createObjectURL', {
  configurable: true,
  value: vi.fn((file: File) => `blob:${file.name}`),
});
Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: vi.fn() });

const apple: GiftCardBrand = {
  id: 'apple',
  name: 'Apple Gift Card',
  category: 'Shopping',
  ratePerDollar: 1425,
  minUsd: 10,
  maxUsd: 500,
};
const steam: GiftCardBrand = {
  id: 'steam',
  name: 'Steam Gift Card',
  category: 'Gaming',
  ratePerDollar: 1200,
  minUsd: 5,
  maxUsd: 250,
};

function apiResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    text: vi.fn().mockResolvedValue(JSON.stringify(body)),
  } as unknown as Response;
}

function renderTrade(initialEntry: string | { pathname: string; state: unknown } = '/app/trade') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route path="/app/trade" element={<TradeBrandsPage />} />
        <Route path="/app/trade/:brandId" element={<TradeDetailsPage />} />
        <Route path="/app/trade/review" element={<TradeReviewPage />} />
        <Route path="/app/trade/success" element={<TradeSuccessPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  fetchMock.mockReset();
  localStorage.setItem('daniruk.session', 'test-token');
});

describe('gift-card trade workflow', () => {
  it('searches brands by category and routes a selected brand to its live details', async () => {
    const user = userEvent.setup();
    fetchMock
      .mockResolvedValueOnce(apiResponse([apple, steam]))
      .mockResolvedValueOnce(apiResponse(apple));
    renderTrade();

    expect(await screen.findByRole('link', { name: /Apple Gift Card/ })).toBeInTheDocument();
    await user.type(screen.getByRole('searchbox', { name: 'Search brands or categories' }), 'gaming');

    expect(screen.queryByRole('link', { name: /Apple Gift Card/ })).not.toBeInTheDocument();
    const steamLink = screen.getByRole('link', { name: /Steam Gift Card/ });
    expect(steamLink).toBeInTheDocument();

    await user.clear(screen.getByRole('searchbox', { name: 'Search brands or categories' }));
    await user.click(screen.getByRole('link', { name: /Apple Gift Card/ }));

    expect(await screen.findByRole('heading', { name: 'Card details' })).toBeInTheDocument();
    expect(screen.getByText('This card accepts $10 – $500, inclusive.')).toBeInTheDocument();
    expect(fetchMock.mock.calls[1][0]).toBe('https://api.danirukexchange.com/api/v1/trade/brands/apple');
  });

  it('validates inclusive bounds, previews and removes files, and reviews only the server quote', async () => {
    const user = userEvent.setup();
    fetchMock
      .mockResolvedValueOnce(apiResponse(apple))
      .mockResolvedValueOnce(apiResponse({
        brandId: 'apple',
        amountUsd: 10,
        ratePerDollar: 1,
        payoutKobo: 6_543_210,
      }));
    renderTrade('/app/trade/apple');
    expect(await screen.findByText('This card accepts $10 – $500, inclusive.')).toBeInTheDocument();

    await user.type(screen.getByRole('spinbutton', { name: 'Card value (USD)' }), '5');
    await user.click(screen.getByRole('button', { name: 'Continue' }));
    expect(screen.getByText('Card value must be at least 10')).toBeInTheDocument();
    expect(screen.getByText('Front card image is required')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const front = new File(['front'], 'front.jpg', { type: 'image/jpeg' });
    const back = new File(['back'], 'back.png', { type: 'image/png' });
    await user.upload(screen.getByLabelText('Front card image'), front);
    expect(screen.getByRole('img', { name: 'Front card preview' })).toHaveAttribute('src', 'blob:front.jpg');
    await user.click(screen.getByRole('button', { name: 'Remove front card image' }));
    expect(screen.queryByRole('img', { name: 'Front card preview' })).not.toBeInTheDocument();

    await user.upload(screen.getByLabelText('Front card image'), front);
    await user.upload(screen.getByLabelText('Back card image (optional)'), back);
    await user.clear(screen.getByRole('spinbutton', { name: 'Card value (USD)' }));
    await user.type(screen.getByRole('spinbutton', { name: 'Card value (USD)' }), '10');
    await user.click(screen.getByRole('radio', { name: 'Canada — USD' }));
    await user.type(screen.getByRole('textbox', { name: 'Card code (optional)' }), 'CARD-123');
    await user.click(screen.getByRole('button', { name: 'Continue' }));

    expect(await screen.findByRole('heading', { name: 'Review trade' })).toBeInTheDocument();
    expect(await screen.findByText('₦65,432.10')).toBeInTheDocument();
    expect(screen.queryByText('₦14,250.00')).not.toBeInTheDocument();
    expect(screen.getByText('Canada — USD')).toBeInTheDocument();
    expect(screen.getByText('Front & back attached')).toBeInTheDocument();
    const quoteRequest = fetchMock.mock.calls[1] as [string, RequestInit];
    expect(quoteRequest[0]).toBe('https://api.danirukexchange.com/api/v1/trade/quote');
    expect(JSON.parse(String(quoteRequest[1].body))).toEqual({ brandId: 'apple', amountUsd: 10 });
  });

  it('confirms with sequential file IDs and shows the real pending transaction, never a fake approval', async () => {
    const user = userEvent.setup();
    const front = new File(['front'], 'front.jpg', { type: 'image/jpeg' });
    const back = new File(['back'], 'back.png', { type: 'image/png' });
    const serverTransaction: Transaction = {
      id: 'txn_server_99',
      type: 'trade',
      title: 'Apple Gift Card',
      amountKobo: 3_210_000,
      currency: 'NGN',
      status: 'pending',
      reference: 'DNR-SERVER-99',
      createdAt: '2026-12-07T10:00:00.000Z',
    };
    const paths: string[] = [];
    fetchMock.mockImplementation(async (url: string, init: RequestInit) => {
      paths.push(url);
      if (url.endsWith('/trade/quote')) {
        return apiResponse({ brandId: 'apple', amountUsd: 50, ratePerDollar: 1, payoutKobo: 6_543_210 });
      }
      if (url.endsWith('/files')) {
        const form = init.body as FormData;
        return apiResponse({ fileId: form.get('kind') === 'trade-card-front' ? 'server-front-id' : 'server-back-id' });
      }
      return apiResponse({ submission: { id: 'sub_server_99' }, transaction: serverTransaction });
    });
    renderTrade({
      pathname: '/app/trade/review',
      state: { brand: apple, amountUsd: 50, region: 'GB', frontImage: front, backImage: back },
    });

    await user.click(await screen.findByRole('button', { name: 'Confirm trade' }));
    expect(screen.getByRole('dialog', { name: 'Confirm your trade' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Submit for review' }));

    expect(await screen.findByRole('heading', { name: 'Trade submitted' })).toBeInTheDocument();
    expect(screen.getByText('Pending operations review')).toBeInTheDocument();
    expect(screen.getByText('txn_server_99')).toBeInTheDocument();
    expect(screen.getByText('₦32,100.00')).toBeInTheDocument();
    expect(screen.queryByText(/approved/i)).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'View transaction' })).toHaveAttribute('href', '/app/transactions/txn_server_99');
    expect(paths).toEqual([
      'https://api.danirukexchange.com/api/v1/trade/quote',
      'https://api.danirukexchange.com/api/v1/files',
      'https://api.danirukexchange.com/api/v1/files',
      'https://api.danirukexchange.com/api/v1/trade/submissions',
    ]);
    expect((fetchMock.mock.calls[1][1].body as FormData).get('kind')).toBe('trade-card-front');
    expect((fetchMock.mock.calls[2][1].body as FormData).get('kind')).toBe('trade-card-back');
    expect(JSON.parse(String(fetchMock.mock.calls[3][1].body))).toEqual({
      brandId: 'apple',
      amountUsd: 50,
      region: 'GB',
      frontImageId: 'server-front-id',
      backImageId: 'server-back-id',
    });
  });

  it('filters the catalogue with server-provided category names', async () => {
    const user = userEvent.setup();
    fetchMock.mockResolvedValueOnce(apiResponse([apple, steam]));
    renderTrade();
    await screen.findByRole('link', { name: /Apple Gift Card/ });

    await user.click(screen.getByRole('button', { name: 'Gaming' }));
    expect(screen.queryByRole('link', { name: /Apple Gift Card/ })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Steam Gift Card/ })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'All categories' }));
    expect(screen.getByRole('link', { name: /Apple Gift Card/ })).toBeInTheDocument();
  });

  it('uses the returned transaction outcome instead of assuming every trade is pending', () => {
    const transaction: Transaction = {
      id: 'txn_successful',
      type: 'trade',
      title: 'Apple Gift Card',
      amountKobo: 3_210_000,
      currency: 'NGN',
      status: 'successful',
      reference: 'DNR-SUCCESSFUL',
      createdAt: '2026-12-07T10:00:00.000Z',
    };
    renderTrade({ pathname: '/app/trade/success', state: { transaction } });

    expect(screen.getByRole('heading', { name: 'Trade completed' })).toBeInTheDocument();
    expect(screen.getByText('Trade approved')).toBeInTheDocument();
    expect(screen.queryByText('Pending operations review')).not.toBeInTheDocument();
    expect(screen.getByText('Successful')).toBeInTheDocument();
  });
});


describe('default gift-card presentation', () => {
  it('shows useful defaults without inventing rates and opens their live-quote form', async () => {
    const user = userEvent.setup();
    fetchMock
      .mockResolvedValueOnce(apiResponse([]))
      .mockResolvedValueOnce(apiResponse({ error: { message: 'Not found' } }, 404))
      .mockResolvedValueOnce(apiResponse({ brandId: 'apple', amountUsd: 10, ratePerDollar: 1500, payoutKobo: 1_500_000 }));
    renderTrade();

    expect(await screen.findByRole('link', { name: /Apple Gift Card/ })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Steam Gift Card/ })).toBeInTheDocument();
    expect(screen.getAllByText('Live rate at quote')).toHaveLength(2);

    await user.click(screen.getByRole('link', { name: /Apple Gift Card/ }));
    expect(await screen.findByRole('heading', { name: 'Card details' })).toBeInTheDocument();
    expect(screen.getByText('Live rate at quote')).toBeInTheDocument();
    expect(screen.getByText('This card accepts $10 – $500, inclusive.')).toBeInTheDocument();
    expect(fetchMock.mock.calls[1][0]).toBe('https://api.danirukexchange.com/api/v1/trade/brands/apple');

    await user.type(screen.getByRole('spinbutton', { name: 'Card value (USD)' }), '10');
    await user.upload(screen.getByLabelText('Front card image'), new File(['front'], 'front.jpg', { type: 'image/jpeg' }));
    await user.click(screen.getByRole('button', { name: 'Continue' }));

    expect(await screen.findByRole('heading', { name: 'Review trade' })).toBeInTheDocument();
    expect(await screen.findByText('₦15,000.00')).toBeInTheDocument();
    const quoteRequest = fetchMock.mock.calls[2] as [string, RequestInit];
    expect(quoteRequest[0]).toBe('https://api.danirukexchange.com/api/v1/trade/quote');
    expect(JSON.parse(String(quoteRequest[1].body))).toEqual({ brandId: 'apple', amountUsd: 10 });
  });
});
