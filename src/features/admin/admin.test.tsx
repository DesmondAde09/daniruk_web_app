import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '@/features/auth/AuthProvider';
import {
  AdminDashboardPage,
  AdminKycDetailPage,
  AdminKycPage,
  AdminTradeDetailPage,
  AdminTradesPage,
  AdminTransactionsPage,
  AdminUsersPage,
} from '@/features/admin';
import type { KycSubmission, TradeSubmission, Transaction, User } from '@/data/types';

const fetchMock = vi.fn();
vi.stubGlobal('fetch', fetchMock);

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

function apiResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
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
        </Routes>
      </MemoryRouter>
    </AuthProvider>,
  );
}

beforeEach(() => {
  fetchMock.mockReset();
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
    fetchMock
      .mockResolvedValueOnce(apiResponse({ user: adminUser }))
      .mockResolvedValueOnce(apiResponse([pendingTrade]))
      .mockResolvedValueOnce(apiResponse(pendingTrade))
      .mockResolvedValueOnce(apiResponse(refreshedTrade));

    renderAdmin('/app/admin/trades');
    await browser.click(await screen.findByRole('link', { name: /Apple Gift Card/ }));

    expect(await screen.findByRole('heading', { name: 'Trade submission' })).toBeInTheDocument();
    expect(screen.getByText('Chidi Eze')).toBeInTheDocument();
    expect(screen.getByText('₦71,250.00')).toBeInTheDocument();
    const frontImage = screen.getByRole('img', { name: 'Card front' });
    expect(frontImage).toHaveAttribute('src', 'https://signed.example/front-old');

    fireEvent.error(frontImage);

    await waitFor(() => {
      expect(screen.getByRole('img', { name: 'Card front' })).toHaveAttribute(
        'src',
        'https://signed.example/front-fresh',
      );
    });
    expect(fetchMock.mock.calls[3][0]).toBe(
      'https://api.danirukexchange.com/api/v1/admin/trade-submissions/sub_1',
    );
  });

  it('approves through the API and renders the returned reviewed resource without actions', async () => {
    const browser = userEvent.setup();
    fetchMock
      .mockResolvedValueOnce(apiResponse({ user: adminUser }))
      .mockResolvedValueOnce(apiResponse(pendingTrade))
      .mockResolvedValueOnce(apiResponse({
        ...pendingTrade,
        status: 'approved',
        reviewedAt: '2026-12-07T12:00:00.000Z',
      }));

    renderAdmin('/app/admin/trade/sub_1');
    await browser.click(await screen.findByRole('button', { name: 'Approve trade' }));

    expect(await screen.findByRole('heading', { name: 'Trade approved' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Approve trade' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Decline trade' })).not.toBeInTheDocument();
    const request = fetchMock.mock.calls[2] as [string, RequestInit];
    expect(request[0]).toBe('https://api.danirukexchange.com/api/v1/admin/trade-submissions/sub_1/review');
    expect(request[1].method).toBe('POST');
    expect(JSON.parse(String(request[1].body))).toEqual({ approved: true });
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it('requires a decline reason before posting and shows the returned decline outcome', async () => {
    const browser = userEvent.setup();
    fetchMock
      .mockResolvedValueOnce(apiResponse({ user: adminUser }))
      .mockResolvedValueOnce(apiResponse(pendingTrade))
      .mockResolvedValueOnce(apiResponse({
        ...pendingTrade,
        status: 'declined',
        declineReason: 'Card already redeemed',
      }));

    renderAdmin('/app/admin/trade/sub_1');
    await browser.click(await screen.findByRole('button', { name: 'Decline trade' }));
    expect(screen.getByRole('dialog', { name: 'Decline trade' })).toBeInTheDocument();
    await browser.click(screen.getByRole('button', { name: 'Confirm decline' }));

    expect(screen.getByText('Enter a reason for declining the trade.')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(2);

    await browser.type(screen.getByRole('textbox', { name: 'Decline reason' }), '  Card already redeemed  ');
    await browser.click(screen.getByRole('button', { name: 'Confirm decline' }));

    expect(await screen.findByRole('heading', { name: 'Trade declined' })).toBeInTheDocument();
    expect(screen.getByText('Card already redeemed')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Approve trade' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Decline trade' })).not.toBeInTheDocument();
    const request = fetchMock.mock.calls[2] as [string, RequestInit];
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
    fetchMock
      .mockResolvedValueOnce(apiResponse({ user: adminUser }))
      .mockResolvedValueOnce(apiResponse([pendingKyc]))
      .mockResolvedValueOnce(apiResponse(pendingKyc))
      .mockResolvedValueOnce(apiResponse(refreshedKyc))
      .mockResolvedValueOnce(apiResponse({ ...refreshedKyc, status: 'verified' }));

    renderAdmin('/app/admin/kyc');
    await browser.click(await screen.findByRole('link', { name: /Chidi Eze/ }));
    expect(await screen.findByRole('heading', { name: 'KYC submission' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'ID front' })).toHaveAttribute(
      'src',
      'https://signed.example/id-old',
    );

    fireEvent.error(screen.getByRole('img', { name: 'Selfie' }));
    await waitFor(() => {
      expect(screen.getByRole('img', { name: 'Selfie' })).toHaveAttribute(
        'src',
        'https://signed.example/selfie-fresh',
      );
    });

    await browser.click(screen.getByRole('button', { name: 'Verify KYC' }));
    expect(await screen.findByRole('heading', { name: 'KYC verified' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Verify KYC' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Reject KYC' })).not.toBeInTheDocument();
    const request = fetchMock.mock.calls[4] as [string, RequestInit];
    expect(request[0]).toBe('https://api.danirukexchange.com/api/v1/admin/kyc-submissions/kyc_1/review');
    expect(JSON.parse(String(request[1].body))).toEqual({ approved: true });
  });

  it('requires a rejection reason and renders the server rejection without actions', async () => {
    const browser = userEvent.setup();
    fetchMock
      .mockResolvedValueOnce(apiResponse({ user: adminUser }))
      .mockResolvedValueOnce(apiResponse(pendingKyc))
      .mockResolvedValueOnce(apiResponse({
        ...pendingKyc,
        status: 'rejected',
        rejectionReason: 'ID photo is blurry',
      }));

    renderAdmin('/app/admin/kyc/kyc_1');
    await browser.click(await screen.findByRole('button', { name: 'Reject KYC' }));
    await browser.click(screen.getByRole('button', { name: 'Confirm rejection' }));
    expect(screen.getByText('Enter a reason for rejecting the KYC submission.')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(2);

    await browser.type(screen.getByRole('textbox', { name: 'Rejection reason' }), ' ID photo is blurry ');
    await browser.click(screen.getByRole('button', { name: 'Confirm rejection' }));

    expect(await screen.findByRole('heading', { name: 'KYC rejected' })).toBeInTheDocument();
    expect(screen.getByText('ID photo is blurry')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Verify KYC' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Reject KYC' })).not.toBeInTheDocument();
    const request = fetchMock.mock.calls[2] as [string, RequestInit];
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
    expect(fetchMock.mock.calls[1][0]).toBe('https://api.danirukexchange.com/api/v1/admin/users');
  });
});
