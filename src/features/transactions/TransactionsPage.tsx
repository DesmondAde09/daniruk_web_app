import { useMemo, useState } from 'react';
import { EmptyState, ErrorState, Loading, PageHeader, TransactionRow } from '@/components/ui';
import { getCompleteTransactions } from '@/data/transactions';
import type { Transaction } from '@/data/types';
import { useAsync } from '@/hooks/useAsync';
import './transactions.css';

type HistoryFilter = 'all' | 'trades' | 'services' | 'receive' | 'transfer' | 'withdraw' | 'in' | 'out';

const filters: { id: HistoryFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'trades', label: 'Trades' },
  { id: 'services', label: 'Services' },
  { id: 'receive', label: 'Receive' },
  { id: 'transfer', label: 'Transfer' },
  { id: 'withdraw', label: 'Withdraw' },
  { id: 'in', label: 'Money in' },
  { id: 'out', label: 'Money out' },
];

function matchesFilter(transaction: Transaction, filter: HistoryFilter): boolean {
  if (filter === 'all') return true;
  if (filter === 'trades') return transaction.type === 'trade';
  if (filter === 'services') return ['airtime', 'data', 'electricity', 'flight'].includes(transaction.type);
  if (filter === 'receive' || filter === 'transfer' || filter === 'withdraw') return transaction.type === filter;
  if (filter === 'in') return transaction.amountKobo > 0;
  return transaction.amountKobo < 0;
}

export function TransactionsPage() {
  const [filter, setFilter] = useState<HistoryFilter>('all');
  const { data, error, loading, reload } = useAsync(() => getCompleteTransactions());
  const visible = useMemo(
    () => (data ?? []).filter((transaction) => matchesFilter(transaction, filter)),
    [data, filter],
  );

  return (
    <div className="transactions-page">
      <PageHeader
        eyebrow="Your activity"
        title="Transactions"
        description="A complete record of your trades, bill payments, and wallet activity."
      />
      <div className="transaction-filters" role="group" aria-label="Filter transactions">
        {filters.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={filter === item.id}
            onClick={() => setFilter(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>
      <section className="transaction-history" aria-label="Transaction history">
        {loading ? (
          <Loading label="Loading your transactions…" />
        ) : error ? (
          <ErrorState message={error} onRetry={() => void reload()} />
        ) : visible.length ? (
          <div className="transaction-history__list">
            {visible.map((transaction) => (
              <TransactionRow
                key={transaction.id}
                transaction={transaction}
                to={`/app/transactions/${transaction.id}`}
              />
            ))}
          </div>
        ) : (
          <EmptyState
            title={filter === 'all' ? 'No transactions yet' : 'No matching transactions'}
            message={filter === 'all'
              ? 'Your trades, payments, and wallet activity will appear here.'
              : 'Try another filter to see the rest of your activity.'}
          />
        )}
      </section>
    </div>
  );
}
