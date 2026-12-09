import { apiFetch } from '@/lib/api';
import type { Transaction } from '@/data/types';
import { getCompleteTransactions } from '@/data/transactions';

vi.mock('@/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api')>();
  return { ...actual, apiFetch: vi.fn() };
});

const mockedApiFetch = vi.mocked(apiFetch);

function transaction(id: string): Transaction {
  return {
    id,
    type: 'trade',
    title: `Trade ${id}`,
    amountKobo: 125000,
    currency: 'NGN',
    status: 'successful',
    reference: `REF-${id}`,
    createdAt: '2026-12-07T10:00:00.000Z',
  };
}

describe('transaction pagination', () => {
  beforeEach(() => {
    mockedApiFetch.mockReset();
  });

  it('loads every page, removes duplicate IDs, and stops on a short page', async () => {
    mockedApiFetch
      .mockResolvedValueOnce(Array.from({ length: 50 }, (_, index) => transaction(String(index + 1))))
      .mockResolvedValueOnce([transaction('50'), transaction('51')]);

    const result = await getCompleteTransactions();

    expect(mockedApiFetch).toHaveBeenNthCalledWith(1, '/transactions?page=1&perPage=50');
    expect(mockedApiFetch).toHaveBeenNthCalledWith(2, '/transactions?page=2&perPage=50');
    expect(result).toHaveLength(51);
    expect(result.filter((item) => item.id === '50')).toHaveLength(1);
  });

  it('rejects a full follow-up page that makes no progress', async () => {
    mockedApiFetch
      .mockResolvedValueOnce(Array.from({ length: 50 }, (_, index) => transaction(String(index + 1))))
      .mockResolvedValueOnce(Array.from({ length: 50 }, (_, index) => transaction(String(index + 1))));

    await expect(getCompleteTransactions()).rejects.toThrow('invalid paginated response');
    expect(mockedApiFetch).toHaveBeenCalledTimes(2);
  });
});
