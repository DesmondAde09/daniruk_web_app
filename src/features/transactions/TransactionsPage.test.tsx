import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { apiFetch } from '@/lib/api';
import type { Transaction, TransactionType } from '@/data/types';
import { TransactionsPage } from '@/features/transactions';

vi.mock('@/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api')>();
  return { ...actual, apiFetch: vi.fn() };
});

const mockedApiFetch = vi.mocked(apiFetch);

function transaction(id: string, type: TransactionType, amountKobo: number): Transaction {
  return {
    id,
    type,
    title: `${type} payment`,
    amountKobo,
    currency: 'NGN',
    status: 'successful',
    reference: `REF-${id}`,
    createdAt: '2026-12-07T10:00:00.000Z',
  };
}

describe('transaction history', () => {
  beforeEach(() => {
    mockedApiFetch.mockReset().mockResolvedValue([
      transaction('trade', 'trade', -200000),
      transaction('airtime', 'airtime', -50000),
      transaction('receive', 'receive', 300000),
      transaction('transfer', 'transfer', -100000),
      transaction('withdraw', 'withdraw', -75000),
    ]);
  });

  it('filters the loaded history by customer-friendly categories', async () => {
    const user = userEvent.setup();
    render(<MemoryRouter><TransactionsPage /></MemoryRouter>);

    expect(await screen.findByText('trade payment')).toBeInTheDocument();
    expect(screen.getByText('airtime payment')).toBeInTheDocument();
    expect(screen.getByText('receive payment')).toBeInTheDocument();
    expect(screen.getByText('transfer payment')).toBeInTheDocument();
    expect(screen.getByText('withdraw payment')).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: /payment/ })).toHaveLength(5);

    await user.click(screen.getByRole('button', { name: 'Trades' }));
    expect(screen.getByText('trade payment')).toBeInTheDocument();
    expect(screen.queryByText('airtime payment')).not.toBeInTheDocument();
    expect(screen.queryByText('receive payment')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Services' }));
    expect(screen.getByText('airtime payment')).toBeInTheDocument();
    expect(screen.queryByText('trade payment')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Money in' }));
    expect(screen.getByText('receive payment')).toBeInTheDocument();
    expect(screen.queryByText('transfer payment')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Money out' }));
    expect(screen.getByText('trade payment')).toBeInTheDocument();
    expect(screen.getByText('airtime payment')).toBeInTheDocument();
    expect(screen.getByText('transfer payment')).toBeInTheDocument();
    expect(screen.queryByText('receive payment')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Money out' }));
    await user.click(screen.getByRole('button', { name: 'Receive' }));
    expect(screen.getByText('receive payment')).toBeInTheDocument();
    expect(screen.queryByText('transfer payment')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Transfer' }));
    expect(screen.getByText('transfer payment')).toBeInTheDocument();
    expect(screen.queryByText('receive payment')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Withdraw' }));
    expect(screen.getByText('withdraw payment')).toBeInTheDocument();
    expect(screen.queryByText('trade payment')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'All' }));
    expect(screen.getAllByRole('link', { name: /payment/ })).toHaveLength(5);
    expect(mockedApiFetch).toHaveBeenCalledWith('/transactions?page=1&perPage=50');
  });
});
