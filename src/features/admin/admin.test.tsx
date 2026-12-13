import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '@/features/auth/AuthProvider';
import {
  AdminDashboardPage,
  AdminGiftCardBrandRatesPage,
  AdminKycDetailPage,
  AdminKycPage,
  AdminTradeDetailPage,
  AdminTradesPage,
  AdminTransactionsPage,
  AdminUsersPage,
} from '@/features/admin';
import type { AdminGiftCardBrand } from '@/data/admin';
import type { KycSubmission, TradeSubmission, Transaction, User } from '@/data/types';

const fetchMock = vi.fn();
vi.stubGlobal('fetch', fetchMock);
const createObjectURL = vi.fn();
const revokeObjectURL = vi.fn();
Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: createObjectURL });
Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: revokeObjectURL });

const regularUser: User = {
  id: 'usr_1',
  fullName: 'Chidi Eze',
  email: 'chidi@example.com',
  avatarInitials: 'CE',
  referralCode: 'CHIDI2026',
  role: 'user',
};

const adminUser: User = { ...regularUser, id: 'usr_admin', role: 'admin' };

const pendingTrade: TradeSubmission = {
  id: 'sub_1',
  userId: 'usr_1',
  userName: 'Chidi Eze',
  brandId: 'apple',
  brandName: 'Apple Gift Card',
  amountUsd: 50,
  payoutKobo: 7_125_000,
  region: 'US',
  cardCode: 'CARD-123',
  frontImageUri: 'https://signed.example/front-old',
  backImageUri: 'https://signed.example/back-old',
  transactionId: 'txn_1',
  status: 'pending',
  createdAt: '2026-12-01T10:00:00.000Z',
};

const pendingKyc: KycSubmission = {
  id: 'kyc_1',
  userId: 'usr_1',
  fullName: 'Chidi Eze',
  dateOfBirth: '1992-04-18',
  address: '12 Adeola Odeku Street, Lagos',
  idNumberType: 'bvn',
  idNumber: '••••••••901',
  idType: 'nin-slip',
  idFrontImageUri: 'https://signed.example/id-old',
  selfieImageUri: 'https://signed.example/selfie-old',
  status: 'pending',
  createdAt: '2026-12-01T10:00:00.000Z',
};

const ledgerEntry: Transaction = {
  id: 'txn_1',
  userId: 'usr_1',
  type: 'trade',
  title: 'Apple Gift Card',
  amountKobo: 7_125_000,
  currency: 'NGN',
  status: 'successful',
  reference: 'DNR-123456',
  createdAt: '2026-12-01T10:00:00.000Z',
};

const appleBrand: AdminGiftCardBrand = {
  id: 'apple',
  name: 'Apple Gift Card',
  category: 'Tech',
  baseRatePerDollar: 917,
  markupPercentage: '0.00',
  ratePerDollar: 917,
  minUsd: 25,
  maxUsd: 500,
  isActive: true,
};

function apiResponse(body: unknown, status = 200): Response {
  return new Response(status === 204 ? null : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function imageResponse(status = 200): Response {
  return new Response(status === 200 ? 'image-data' : JSON.stringify({ error: 'Expired' }), {
    status,
    headers: { 'Content-Type': status === 200 ? 'image/png' : 'application/json' },
  });
}

function apiRequests() {
  return fetchMock.mock.calls.filter(([url]) => String(url).startsWith('https://api.danirukexchange.com/'));
}

function renderDashboard() {
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={['/app/admin']}>
        <Routes>
          <Route path="/app/admin" element={<AdminDashboardPage />} />
        </Routes>
      </MemoryRouter>
    </AuthProvider>,
  );
}

function renderAdmin(initialEntry: string) {
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route path="/app/admin/trades" element={<AdminTradesPage />} />
          <Route path="/app/admin/trade/:id" element={<AdminTradeDetailPage />} />
          <Route path="/app/admin/kyc" element={<AdminKycPage />} />
          <Route path="/app/admin/kyc/:id" element={<AdminKycDetailPage />} />
          <Route path="/app/admin/transactions" element={<AdminTransactionsPage />} />
          <Route path="/app/admin/users" element={<AdminUsersPage />} />
          <Route path="/app/admin/gift-card-rates" element={<AdminGiftCardBrandRatesPage />} />
        </Routes>
      </MemoryRouter>
    </AuthProvider>,
  );
}

beforeEach(() => {
  fetchMock.mockReset();
  fetchMock.mockImplementation(async (input) => {
    const url = String(input);
    if (url.startsWith('https://signed.example/')) return imageResponse();
    throw new Error(`Unexpected request: ${url}`);
  });
  createObjectURL.mockReset();
  createObjectURL.mockImplementation(() => `blob:protected-${createObjectURL.mock.calls.length}`);
  revokeObjectURL.mockReset();
  localStorage.setItem('daniruk.session', 'test-token');
});

describe('admin access and dashboard', () => {
  it('shows Admins only to a non-admin and never fetches admin data', async () => {
    fetchMock.mockResolvedValueOnce(apiResponse({ user: regularUser }));

    renderDashboard();

    expect(await screen.findByRole('heading', { name: 'Admins only' })).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toBe('https://api.danirukexchange.com/api/v1/auth/me');
  });

  it('shows server stats and routes each operations queue', async () => {
    fetchMock
      .mockResolvedValueOnce(apiResponse({ user: adminUser }))
      .mockResolvedValueOnce(apiResponse({
        pendingTrades: 2,
        pendingKyc: 3,
        totalUsers: 40,
        approvedTradeVolumeKobo: 12_500_000,
      }));

    renderDashboard();

    const summary = await screen.findByRole('region', { name: 'Operations summary' });
    expect(within(summary).getByText('Pending trades')).toBeInTheDocument();
    expect(within(summary).getByText('2')).toBeInTheDocument();
    expect(within(summary).getByText('Pending KYC')).toBeInTheDocument();
    expect(within(summary).getByText('3')).toBeInTheDocument();
    expect(within(summary).getByText('Total users')).toBeInTheDocument();
    expect(within(summary).getByText('40')).toBeInTheDocument();
    expect(within(summary).getByText('₦125,000')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Trade submissions/ })).toHaveAttribute('href', '/app/admin/trades');
    expect(screen.getByRole('link', { name: /KYC submissions/ })).toHaveAttribute('href', '/app/admin/kyc');
    expect(screen.getByRole('link', { name: 'Transactions' })).toHaveAttribute('href', '/app/admin/transactions');
    expect(screen.getByRole('link', { name: 'User directory' })).toHaveAttribute('href', '/app/admin/users');
    expect(screen.getByRole('link', { name: 'Gift-card brands' })).toHaveAttribute('href', '/app/admin/gift-card-rates');
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});

describe('trade review workflow', () => {
  it('routes the queue to a submission and refreshes expired signed image URLs', async () => {
    const browser = userEvent.setup();
    const refreshedTrade = {
      ...pendingTrade,
      frontImageUri: 'https://signed.example/front-fresh',
      backImageUri: 'https://signed.example/back-fresh',
    };
    let refreshed = false;
    fetchMock.mockImplementation(async (input) => {
      const url = String(input);
      if (url.endsWith('/auth/me')) return apiResponse({ user: adminUser });
      if (url.endsWith('/admin/trade-submissions')) return apiResponse([pendingTrade]);
      if (url.endsWith('/admin/trade-submissions/sub_1')) {
        const body = refreshed ? refreshedTrade : pendingTrade;
        refreshed = true;
        return apiResponse(body);
      }
      if (url === pendingTrade.frontImageUri) return imageResponse(401);
      if (url.startsWith('https://signed.example/')) return imageResponse();
      throw new Error(`Unexpected request: ${url}`);
    });

    renderAdmin('/app/admin/trades');
    await browser.click(await screen.findByRole('link', { name: /Apple Gift Card/ }));

    expect(await screen.findByRole('heading', { name: 'Trade submission' })).toBeInTheDocument();
    expect(screen.getByText('Chidi Eze')).toBeInTheDocument();
    expect(screen.getByText('₦71,250.00')).toBeInTheDocument();
    await waitFor(() => expect(apiRequests()).toHaveLength(4));
    await waitFor(() => {
      expect(screen.getByRole('img', { name: 'Card front' })).toHaveAttribute('src', expect.stringMatching(/^blob:protected-/));
      expect(screen.getByRole('img', { name: 'Card back' })).toHaveAttribute('src', expect.stringMatching(/^blob:protected-/));
    });
    const expiredRequest = fetchMock.mock.calls.find(([url]) => url === pendingTrade.frontImageUri);
    expect(expiredRequest?.[1]).toEqual(expect.objectContaining({
      headers: expect.objectContaining({ Authorization: 'Bearer test-token' }),
    }));
    expect(apiRequests()[3][0]).toBe(
      'https://api.danirukexchange.com/api/v1/admin/trade-submissions/sub_1',
    );
  });

  it('approves through the API and renders the returned reviewed resource without actions', async () => {
    const browser = userEvent.setup();
    fetchMock.mockImplementation(async (input) => {
      const url = String(input);
      if (url.endsWith('/auth/me')) return apiResponse({ user: adminUser });
      if (url.endsWith('/admin/trade-submissions/sub_1/review')) {
        return apiResponse({ ...pendingTrade, status: 'approved', reviewedAt: '2026-12-07T12:00:00.000Z' });
      }
      if (url.endsWith('/admin/trade-submissions/sub_1')) return apiResponse(pendingTrade);
      if (url.startsWith('https://signed.example/')) return imageResponse();
      throw new Error(`Unexpected request: ${url}`);
    });

    renderAdmin('/app/admin/trade/sub_1');
    await browser.click(await screen.findByRole('button', { name: 'Approve trade' }));

    expect(await screen.findByRole('heading', { name: 'Trade approved' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Approve trade' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Decline trade' })).not.toBeInTheDocument();
    const request = apiRequests()[2] as [string, RequestInit];
    expect(request[0]).toBe('https://api.danirukexchange.com/api/v1/admin/trade-submissions/sub_1/review');
    expect(request[1].method).toBe('POST');
    expect(JSON.parse(String(request[1].body))).toEqual({ approved: true });
    expect(apiRequests()).toHaveLength(3);
  });

  it('requires a decline reason before posting and shows the returned decline outcome', async () => {
    const browser = userEvent.setup();
    fetchMock.mockImplementation(async (input) => {
      const url = String(input);
      if (url.endsWith('/auth/me')) return apiResponse({ user: adminUser });
      if (url.endsWith('/admin/trade-submissions/sub_1/review')) {
        return apiResponse({ ...pendingTrade, status: 'declined', declineReason: 'Card already redeemed' });
      }
      if (url.endsWith('/admin/trade-submissions/sub_1')) return apiResponse(pendingTrade);
      if (url.startsWith('https://signed.example/')) return imageResponse();
      throw new Error(`Unexpected request: ${url}`);
    });

    renderAdmin('/app/admin/trade/sub_1');
    await browser.click(await screen.findByRole('button', { name: 'Decline trade' }));
    expect(screen.getByRole('dialog', { name: 'Decline trade' })).toBeInTheDocument();
    await browser.click(screen.getByRole('button', { name: 'Confirm decline' }));

    expect(screen.getByText('Enter a reason for declining the trade.')).toBeInTheDocument();
    expect(apiRequests()).toHaveLength(2);

    await browser.type(screen.getByRole('textbox', { name: 'Decline reason' }), '  Card already redeemed  ');
    await browser.click(screen.getByRole('button', { name: 'Confirm decline' }));

    expect(await screen.findByRole('heading', { name: 'Trade declined' })).toBeInTheDocument();
    expect(screen.getByText('Card already redeemed')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Approve trade' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Decline trade' })).not.toBeInTheDocument();
    const request = apiRequests()[2] as [string, RequestInit];
    expect(JSON.parse(String(request[1].body))).toEqual({
      approved: false,
      reason: 'Card already redeemed',
    });
  });
});

describe('KYC review workflow', () => {
  it('routes the queue, refreshes signed documents, and verifies the returned resource', async () => {
    const browser = userEvent.setup();
    const refreshedKyc = {
      ...pendingKyc,
      idFrontImageUri: 'https://signed.example/id-fresh',
      selfieImageUri: 'https://signed.example/selfie-fresh',
    };
    let refreshed = false;
    fetchMock.mockImplementation(async (input) => {
      const url = String(input);
      if (url.endsWith('/auth/me')) return apiResponse({ user: adminUser });
      if (url.endsWith('/admin/kyc-submissions')) return apiResponse([pendingKyc]);
      if (url.endsWith('/admin/kyc-submissions/kyc_1/review')) {
        return apiResponse({ ...refreshedKyc, status: 'verified' });
      }
      if (url.endsWith('/admin/kyc-submissions/kyc_1')) {
        const body = refreshed ? refreshedKyc : pendingKyc;
        refreshed = true;
        return apiResponse(body);
      }
      if (url === pendingKyc.selfieImageUri) return imageResponse(401);
      if (url.startsWith('https://signed.example/')) return imageResponse();
      throw new Error(`Unexpected request: ${url}`);
    });

    renderAdmin('/app/admin/kyc');
    await browser.click(await screen.findByRole('link', { name: /Chidi Eze/ }));
    expect(await screen.findByRole('heading', { name: 'KYC submission' })).toBeInTheDocument();
    await waitFor(() => expect(apiRequests()).toHaveLength(4));
    await waitFor(() => {
      expect(screen.getByRole('img', { name: 'ID front' })).toHaveAttribute('src', expect.stringMatching(/^blob:protected-/));
      expect(screen.getByRole('img', { name: 'Selfie' })).toHaveAttribute('src', expect.stringMatching(/^blob:protected-/));
    });

    await browser.click(screen.getByRole('button', { name: 'Verify KYC' }));
    expect(await screen.findByRole('heading', { name: 'KYC verified' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Verify KYC' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Reject KYC' })).not.toBeInTheDocument();
    const request = apiRequests()[4] as [string, RequestInit];
    expect(request[0]).toBe('https://api.danirukexchange.com/api/v1/admin/kyc-submissions/kyc_1/review');
    expect(JSON.parse(String(request[1].body))).toEqual({ approved: true });
  });

  it('requires a rejection reason and renders the server rejection without actions', async () => {
    const browser = userEvent.setup();
    fetchMock.mockImplementation(async (input) => {
      const url = String(input);
      if (url.endsWith('/auth/me')) return apiResponse({ user: adminUser });
      if (url.endsWith('/admin/kyc-submissions/kyc_1/review')) {
        return apiResponse({ ...pendingKyc, status: 'rejected', rejectionReason: 'ID photo is blurry' });
      }
      if (url.endsWith('/admin/kyc-submissions/kyc_1')) return apiResponse(pendingKyc);
      if (url.startsWith('https://signed.example/')) return imageResponse();
      throw new Error(`Unexpected request: ${url}`);
    });

    renderAdmin('/app/admin/kyc/kyc_1');
    await browser.click(await screen.findByRole('button', { name: 'Reject KYC' }));
    await browser.click(screen.getByRole('button', { name: 'Confirm rejection' }));
    expect(screen.getByText('Enter a reason for rejecting the KYC submission.')).toBeInTheDocument();
    expect(apiRequests()).toHaveLength(2);

    await browser.type(screen.getByRole('textbox', { name: 'Rejection reason' }), ' ID photo is blurry ');
    await browser.click(screen.getByRole('button', { name: 'Confirm rejection' }));

    expect(await screen.findByRole('heading', { name: 'KYC rejected' })).toBeInTheDocument();
    expect(screen.getByText('ID photo is blurry')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Verify KYC' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Reject KYC' })).not.toBeInTheDocument();
    const request = apiRequests()[2] as [string, RequestInit];
    expect(JSON.parse(String(request[1].body))).toEqual({
      approved: false,
      reason: 'ID photo is blurry',
    });
  });
});

describe('admin transaction monitor', () => {
  it('renders the complete admin ledger as read-only transaction rows', async () => {
    fetchMock
      .mockResolvedValueOnce(apiResponse({ user: adminUser }))
      .mockResolvedValueOnce(apiResponse([ledgerEntry]));

    renderAdmin('/app/admin/transactions');

    expect(await screen.findByText('Apple Gift Card')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Transactions' })).toBeInTheDocument();
    expect(screen.getByText(/DNR-123456/)).toBeInTheDocument();
    expect(screen.getByText('+₦71,250.00')).toBeInTheDocument();
    expect(screen.getByText('Successful')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Apple Gift Card/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(fetchMock.mock.calls[1][0]).toBe(
      'https://api.danirukexchange.com/api/v1/admin/transactions?page=1&perPage=50',
    );
  });
});

describe('admin user directory', () => {
  it('renders live user and KYC resources without mutation controls', async () => {
    fetchMock
      .mockResolvedValueOnce(apiResponse({ user: adminUser }))
      .mockResolvedValueOnce(apiResponse([
        {
          id: 'usr_1',
          fullName: 'Chidi Eze',
          email: 'chidi@example.com',
          kycStatus: 'verified',
        },
        {
          id: 'usr_2',
          fullName: 'Amina Bello',
          email: 'amina@example.com',
          kycStatus: 'pending',
        },
      ]));

    renderAdmin('/app/admin/users');

    const chidi = await screen.findByRole('article', { name: 'Chidi Eze' });
    expect(within(chidi).getByText('chidi@example.com')).toBeInTheDocument();
    expect(within(chidi).getByText('Verified')).toBeInTheDocument();
    const amina = screen.getByRole('article', { name: 'Amina Bello' });
    expect(within(amina).getByText('amina@example.com')).toBeInTheDocument();
    expect(within(amina).getByText('Pending')).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    expect(fetchMock.mock.calls[1][0]).toBe('https://api.danirukexchange.com/api/v1/admin/users?page=1&perPage=50');
  });
});

describe('admin gift-card rate management', () => {
  it('previews and saves the base rate and markup, then renders the server response', async () => {
    const browser = userEvent.setup();
    const updatedBrand: AdminGiftCardBrand = {
      ...appleBrand,
      baseRatePerDollar: 900,
      markupPercentage: '5.00',
      ratePerDollar: 945,
    };
    let currentBrand = appleBrand;
    fetchMock.mockImplementation(async (input) => {
      const url = String(input);
      if (url.endsWith('/auth/me')) return apiResponse({ user: adminUser });
      if (url.endsWith('/admin/gift-card-brands')) return apiResponse([currentBrand]);
      if (url.endsWith('/admin/gift-card-brands/apple/rate')) {
        currentBrand = updatedBrand;
        return apiResponse(currentBrand);
      }
      throw new Error(`Unexpected request: ${url}`);
    });

    renderAdmin('/app/admin/gift-card-rates');

    const card = await screen.findByRole('article', { name: 'Apple Gift Card' });
    expect(card.querySelector('.admin-rate-card__customer')).toHaveTextContent('₦917/$');
    expect(within(card).getByText('Active')).toBeInTheDocument();
    expect(within(card).getByText('$25 – $500')).toBeInTheDocument();
    await browser.click(within(card).getByRole('button', { name: 'Edit Apple Gift Card rate' }));

    const dialog = screen.getByRole('dialog', { name: 'Update Apple Gift Card rate' });
    await browser.clear(within(dialog).getByLabelText('Base rate (NGN per USD)'));
    await browser.type(within(dialog).getByLabelText('Base rate (NGN per USD)'), '900');
    await browser.clear(within(dialog).getByLabelText('Markup percentage'));
    await browser.type(within(dialog).getByLabelText('Markup percentage'), '5.00');
    expect(within(dialog).getByRole('region', { name: 'New customer rate' })).toHaveTextContent('₦945/$');
    await browser.type(within(dialog).getByLabelText('Reason (optional)'), '  Weekly rate review  ');
    await browser.click(within(dialog).getByRole('button', { name: 'Save rate' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Apple Gift Card rate updated.');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(card.querySelector('.admin-rate-card__customer')).toHaveTextContent('₦945/$');
    expect(within(card).getByText('5.00%')).toBeInTheDocument();
    const request = apiRequests()[2] as [string, RequestInit];
    expect(request[0]).toBe('https://api.danirukexchange.com/api/v1/admin/gift-card-brands/apple/rate');
    expect(request[1].method).toBe('PUT');
    expect(JSON.parse(String(request[1].body))).toEqual({
      baseRatePerDollar: 900,
      markupPercentage: '5.00',
      reason: 'Weekly rate review',
    });
    expect(apiRequests()).toHaveLength(4);
    expect(apiRequests()[3][0]).toBe('https://api.danirukexchange.com/api/v1/admin/gift-card-brands');
  });

  it('rejects invalid input locally and displays API errors without losing edits', async () => {
    const browser = userEvent.setup();
    fetchMock.mockImplementation(async (input) => {
      const url = String(input);
      if (url.endsWith('/auth/me')) return apiResponse({ user: adminUser });
      if (url.endsWith('/admin/gift-card-brands')) return apiResponse([appleBrand]);
      if (url.endsWith('/admin/gift-card-brands/apple/rate')) {
        return apiResponse({ error: { message: 'Rate update could not be saved.' } }, 422);
      }
      throw new Error(`Unexpected request: ${url}`);
    });

    renderAdmin('/app/admin/gift-card-rates');
    await browser.click(await screen.findByRole('button', { name: 'Edit Apple Gift Card rate' }));
    const dialog = screen.getByRole('dialog', { name: 'Update Apple Gift Card rate' });
    const markup = within(dialog).getByLabelText('Markup percentage');
    await browser.clear(markup);
    await browser.type(markup, '100.01');
    await browser.click(within(dialog).getByRole('button', { name: 'Save rate' }));

    expect(within(dialog).getByText('Enter a percentage from 0 to 100 with at most two decimal places.')).toBeInTheDocument();
    expect(apiRequests()).toHaveLength(2);

    await browser.clear(markup);
    await browser.type(markup, '2.25');
    expect(within(dialog).getByRole('region', { name: 'New customer rate' })).toHaveTextContent('₦938/$');
    await browser.click(within(dialog).getByRole('button', { name: 'Save rate' }));

    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Rate update could not be saved.');
    expect(markup).toHaveValue('2.25');
    expect(within(dialog).getByRole('button', { name: 'Save rate' })).toBeEnabled();
    expect(apiRequests()).toHaveLength(3);
  });

  it('validates and creates a brand, then refreshes the list with its generated ID and final rate', async () => {
    const browser = userEvent.setup();
    const createdBrand: AdminGiftCardBrand = {
      id: 'razer-gold',
      name: 'Razer Gold',
      category: 'Gaming',
      baseRatePerDollar: 800,
      markupPercentage: '12.50',
      ratePerDollar: 900,
      minUsd: 10,
      maxUsd: 1000,
      isActive: true,
    };
    let brands = [appleBrand];
    fetchMock.mockImplementation(async (input, init) => {
      const url = String(input);
      if (url.endsWith('/auth/me')) return apiResponse({ user: adminUser });
      if (url.endsWith('/admin/gift-card-brands') && init?.method === 'POST') {
        brands = [...brands, createdBrand];
        return apiResponse(createdBrand, 201);
      }
      if (url.endsWith('/admin/gift-card-brands')) return apiResponse(brands);
      throw new Error(`Unexpected request: ${url}`);
    });

    renderAdmin('/app/admin/gift-card-rates');
    await screen.findByRole('article', { name: 'Apple Gift Card' });
    await browser.click(screen.getByRole('button', { name: 'Add gift-card brand' }));
    const dialog = screen.getByRole('dialog', { name: 'Add gift-card brand' });
    await browser.type(within(dialog).getByLabelText('Brand name'), ' Razer Gold ');
    await browser.type(within(dialog).getByLabelText('Category'), ' Gaming ');
    await browser.type(within(dialog).getByLabelText('Base rate (NGN per USD)'), '800');
    const markup = within(dialog).getByLabelText('Markup percentage');
    await browser.clear(markup);
    await browser.type(markup, '12.50');
    await browser.type(within(dialog).getByLabelText('Minimum card value (USD)'), '100');
    await browser.type(within(dialog).getByLabelText('Maximum card value (USD)'), '10');
    await browser.click(within(dialog).getByRole('button', { name: 'Create brand' }));

    expect(within(dialog).getByText('Maximum card value must be at least the minimum.')).toBeInTheDocument();
    expect(apiRequests()).toHaveLength(2);

    const minimum = within(dialog).getByLabelText('Minimum card value (USD)');
    const maximum = within(dialog).getByLabelText('Maximum card value (USD)');
    await browser.clear(minimum);
    await browser.type(minimum, '10');
    await browser.clear(maximum);
    await browser.type(maximum, '1000');
    expect(within(dialog).getByRole('region', { name: 'New customer rate' })).toHaveTextContent('₦900/$');
    expect(within(dialog).getByRole('checkbox', { name: /Active in customer catalogue/ })).toBeChecked();
    await browser.type(within(dialog).getByLabelText('Reason (optional)'), ' New supplier ');
    await browser.click(within(dialog).getByRole('button', { name: 'Create brand' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Razer Gold added.');
    const card = await screen.findByRole('article', { name: 'Razer Gold' });
    expect(card.querySelector('.admin-rate-card__customer')).toHaveTextContent('₦900/$');
    expect(within(card).getByText('Active')).toBeInTheDocument();
    const request = apiRequests()[2] as [string, RequestInit];
    expect(request[1].method).toBe('POST');
    expect(JSON.parse(String(request[1].body))).toEqual({
      name: 'Razer Gold',
      category: 'Gaming',
      baseRatePerDollar: 800,
      markupPercentage: '12.50',
      minUsd: 10,
      maxUsd: 1000,
      isActive: true,
      reason: 'New supplier',
    });
    expect(apiRequests()).toHaveLength(4);
    expect(apiRequests()[3][0]).toBe('https://api.danirukexchange.com/api/v1/admin/gift-card-brands');
  });

  it('keeps deletion behind confirmation, preserves API errors, and refreshes after a 204', async () => {
    const browser = userEvent.setup();
    let brandExists = true;
    let deleteAttempts = 0;
    fetchMock.mockImplementation(async (input, init) => {
      const url = String(input);
      if (url.endsWith('/auth/me')) return apiResponse({ user: adminUser });
      if (url.endsWith('/admin/gift-card-brands/apple') && init?.method === 'DELETE') {
        deleteAttempts += 1;
        if (deleteAttempts === 1) {
          return apiResponse({ error: { message: 'Brand could not be deleted.' } }, 422);
        }
        brandExists = false;
        return apiResponse(null, 204);
      }
      if (url.endsWith('/admin/gift-card-brands')) return apiResponse(brandExists ? [appleBrand] : []);
      throw new Error(`Unexpected request: ${url}`);
    });

    renderAdmin('/app/admin/gift-card-rates');
    await browser.click(await screen.findByRole('button', { name: 'Delete brand: Apple Gift Card' }));
    const dialog = screen.getByRole('dialog', { name: 'Delete Apple Gift Card?' });
    expect(within(dialog).getByText(/Existing submissions, transactions, rate history, and audit records are preserved/)).toBeInTheDocument();
    expect(apiRequests()).toHaveLength(2);
    await browser.type(within(dialog).getByLabelText('Reason (optional)'), ' Supplier removed ');
    await browser.click(within(dialog).getByRole('button', { name: 'Delete brand' }));

    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Brand could not be deleted.');
    expect(screen.getByRole('article', { name: 'Apple Gift Card' })).toBeInTheDocument();
    await browser.click(within(dialog).getByRole('button', { name: 'Delete brand' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Apple Gift Card deleted.');
    expect(screen.queryByRole('article', { name: 'Apple Gift Card' })).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'No gift-card brands' })).toBeInTheDocument();
    const deleteRequests = apiRequests().filter(([, init]) => (init as RequestInit | undefined)?.method === 'DELETE');
    expect(deleteRequests).toHaveLength(2);
    expect(JSON.parse(String((deleteRequests[1][1] as RequestInit).body))).toEqual({ reason: 'Supplier removed' });
    expect(apiRequests()).toHaveLength(5);
  });
});
