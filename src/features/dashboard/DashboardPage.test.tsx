import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { apiFetch } from '@/lib/api';
import type { AppNotification, GiftCardCatalogBrand, Transaction, Wallet } from '@/data/types';
import { DashboardPage } from '@/features/dashboard';

vi.mock('@/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api')>();
  return { ...actual, apiFetch: vi.fn() };
});

vi.mock('@/features/auth/AuthProvider', () => ({
  useAuth: () => ({
    user: { id: 'u1', fullName: 'Amara Okafor', email: 'amara@example.com', avatarInitials: 'AO', referralCode: 'AMARA', role: 'user' },
    status: 'authenticated',
    logout: vi.fn(),
  }),
}));

const mockedApiFetch = vi.mocked(apiFetch);
const wallet: Wallet = { ngn: { balanceKobo: 250000 }, crypto: [] };
const transactions: Transaction[] = Array.from({ length: 4 }, (_, index) => ({
  id: `t${index + 1}`,
  type: 'trade',
  title: `Transaction ${index + 1}`,
  amountKobo: 100000,
  currency: 'NGN',
  status: 'successful',
  reference: `REF-${index + 1}`,
  createdAt: '2026-12-07T10:00:00.000Z',
}));
const featuredBrand: GiftCardCatalogBrand = {
  id: 'apple',
  name: 'Apple Gift Card',
  category: 'Shopping',
  categoryId: 'shopping',
  imageUrl: null,
  imageFallback: 'AG',
  ratePerDollar: 1425,
  buyingRatePerDollar: 1425,
  sellingRatePerDollar: null,
  minUsd: 10,
  maxUsd: 500,
  countries: [{ id: '2', name: 'United States', imageUrl: null }],
  currencies: ['USD'],
  isActive: true,
  isTradingEnabled: true,
  isTradingEligible: true,
  isFeatured: true,
  featuredSortOrder: 1,
  disclaimer: 'Provider terms should stay private.',
};
const unavailableBrand: GiftCardCatalogBrand = {
  ...featuredBrand,
  id: 'steam',
  name: 'Steam Gift Card',
  imageFallback: 'SG',
  isTradingEligible: false,
  featuredSortOrder: 2,
};

const notifications: AppNotification[] = [
  { id: 'n1', title: 'Welcome', body: 'Your account is ready.', read: false, createdAt: '2026-12-07T10:00:00.000Z' },
  { id: 'n2', title: 'Trade update', body: 'Your trade was reviewed.', read: false, createdAt: '2026-12-07T09:00:00.000Z' },
];

describe('dashboard', () => {
  beforeEach(() => {
    mockedApiFetch.mockReset().mockImplementation(async (path) => {
      if (path === '/wallet') return wallet;
      if (path === '/transactions?page=1&perPage=50') return transactions;
      if (path === '/notifications') return notifications;
      if (path === '/trade/catalog/featured') return [featuredBrand, unavailableBrand];
      if (path === '/services') return [
        { id: 'airtime', name: 'Airtime' },
        { id: 'electricity', name: 'Electricity' },
      ];
      throw new Error(`Unexpected request: ${String(path)}`);
    });
  });

  it('loads live account data and supports balance visibility', async () => {
    const user = userEvent.setup();
    render(<MemoryRouter><DashboardPage /></MemoryRouter>);

    expect(await screen.findByRole('heading', { name: /Good (morning|afternoon|evening), Amara/ })).toBeInTheDocument();
    expect(await screen.findByText('₦2,500.00')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Deposit/ })).toHaveAttribute('href', '/app/wallet/add-money');
    expect(screen.getByRole('link', { name: /Withdraw/ })).toHaveAttribute('href', '/app/wallet/withdraw');
    expect(screen.getByRole('link', { name: /Transfer/ })).toHaveAttribute('href', '/app/wallet/transfer');

    const services = screen.getByRole('region', { name: 'Everyday services' });
    expect(within(services).getByRole('link', { name: /Flights/ })).toBeInTheDocument();
    expect(within(services).getByRole('link', { name: /Airtime/ })).toBeInTheDocument();
    expect(within(services).getByRole('link', { name: /Electricity/ })).toBeInTheDocument();
    expect(within(services).queryByRole('link', { name: /Data/ })).not.toBeInTheDocument();

    expect(screen.getByRole('link', { name: /Start a trade/ })).toHaveAttribute('href', '/app/trade');
    const featured = await screen.findByRole('region', { name: 'Featured gift cards' });
    expect(await within(featured).findByRole('link', { name: /Apple Gift Card/ })).toHaveAttribute('href', '/app/trade/apple');
    expect(within(featured).getByRole('article', { name: 'Steam Gift Card, unavailable' })).toHaveTextContent('Currently unavailable');
    expect(within(featured).queryByRole('link', { name: /Steam Gift Card/ })).not.toBeInTheDocument();
    expect(featured).not.toHaveTextContent('Provider terms should stay private.');
    expect(screen.getByRole('link', { name: /Refer and earn/ })).toHaveAttribute('href', '/app/referrals');
    expect(screen.getByText('Transaction 1')).toBeInTheDocument();
    expect(screen.getByText('Transaction 3')).toBeInTheDocument();
    expect(screen.queryByText('Transaction 4')).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Notifications/ })).not.toBeInTheDocument();
    expect(screen.getByText(/Protected by Daniruk Secure/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Hide balance' }));
    expect(screen.queryByText('₦2,500.00')).not.toBeInTheDocument();
    expect(screen.getByText('₦ ••••••')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Show balance' }));
    expect(screen.getByText('₦2,500.00')).toBeInTheDocument();

    expect(mockedApiFetch).toHaveBeenCalledWith('/wallet');
    expect(mockedApiFetch).toHaveBeenCalledWith('/services');
  });
});
