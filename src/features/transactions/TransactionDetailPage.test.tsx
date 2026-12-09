import { act, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { apiFetch } from '@/lib/api';
import type { Transaction } from '@/data/types';
import { TransactionDetailPage } from '@/features/transactions/TransactionDetailPage';

vi.mock('@/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api')>();
  return { ...actual, apiFetch: vi.fn() };
});

const mockedApiFetch = vi.mocked(apiFetch);
const pending: Transaction = {
  id: 'tx/1',
  type: 'electricity',
  title: 'Electricity payment',
  amountKobo: -500000,
  currency: 'NGN',
  status: 'pending',
  reference: 'DAN-12345',
  createdAt: '2026-12-07T10:00:00.000Z',
  meta: { meter_number: '1234567890', feeKobo: '10000' },
};

function renderDetail() {
  return render(
    <MemoryRouter initialEntries={['/app/transactions/tx%2F1']}>
      <Routes><Route path="/app/transactions/:id" element={<TransactionDetailPage />} /></Routes>
    </MemoryRouter>,
  );
}

describe('transaction detail', () => {
  beforeEach(() => mockedApiFetch.mockReset());
  afterEach(() => vi.useRealTimers());

  it('polls a pending transaction every five seconds and humanizes metadata', async () => {
    vi.useFakeTimers();
    mockedApiFetch
      .mockResolvedValueOnce(pending)
      .mockResolvedValueOnce({ ...pending, status: 'successful' });
    renderDetail();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });

    expect(screen.getByRole('heading', { name: 'Electricity payment' })).toBeInTheDocument();
    expect(screen.getByText('Pending')).toBeInTheDocument();
    expect(screen.getByText('Meter number')).toBeInTheDocument();
    expect(screen.getByText('1234567890')).toBeInTheDocument();
    expect(screen.getByText('Fee')).toBeInTheDocument();
    expect(screen.getByText('₦100.00')).toBeInTheDocument();
    expect(mockedApiFetch).toHaveBeenCalledWith('/transactions/tx%2F1');

    await act(async () => {
      await vi.advanceTimersByTimeAsync(5000);
    });

    expect(screen.getByText('Successful')).toBeInTheDocument();
    expect(mockedApiFetch).toHaveBeenCalledTimes(2);
  });

  it('links failed transactions to support with the actual reference', async () => {
    mockedApiFetch.mockResolvedValue({ ...pending, status: 'failed' });
    renderDetail();

    expect(await screen.findByText('Failed')).toBeInTheDocument();
    const support = screen.getByRole('link', { name: 'Contact support' });
    expect(support).toHaveAttribute('href', expect.stringMatching(/^mailto:support@danirukexchange\.com\?/));
    expect(support.getAttribute('href')).toContain('subject=');
    expect(support.getAttribute('href')).toContain('DAN-12345');
  });

  it('stops polling when the customer leaves a pending transaction', async () => {
    vi.useFakeTimers();
    mockedApiFetch.mockResolvedValue(pending);
    const view = renderDetail();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });
    expect(screen.getByText('Pending')).toBeInTheDocument();

    view.unmount();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(15000);
    });
    expect(mockedApiFetch).toHaveBeenCalledTimes(1);
  });
});
