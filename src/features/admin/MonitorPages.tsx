import { EmptyState, ErrorState, KycBadge, Loading, PageHeader, TransactionRow } from '@/components/ui';
import { getAdminTransactions, getCompleteAdminUsers } from '@/data/admin';
import { useAsync } from '@/hooks/useAsync';
import { AdminGate } from './AdminGate';

function TransactionMonitor() {
  const state = useAsync(getAdminTransactions);

  if (state.loading && !state.data) return <Loading label="Loading transactions…" />;
  if (state.error || !state.data) {
    return (
      <ErrorState
        title="Couldn't load transactions"
        message={state.error ?? 'Please try again.'}
        onRetry={state.reload}
      />
    );
  }
  if (state.data.length === 0) {
    return <EmptyState title="No transactions" message="Ledger entries will appear here." />;
  }
  return (
    <section className="card admin-ledger" aria-label="Transaction ledger">
      {state.data.map((transaction) => (
        <TransactionRow key={transaction.id} transaction={transaction} />
      ))}
    </section>
  );
}

export function AdminTransactionsPage() {
  return (
    <AdminGate>
      <main className="admin-page">
        <PageHeader
          eyebrow="Operations"
          title="Transactions"
          description="A read-only monitor of money movement across all users."
        />
        <TransactionMonitor />
      </main>
    </AdminGate>
  );
}

function UserDirectory() {
  const state = useAsync(getCompleteAdminUsers);

  if (state.loading && !state.data) return <Loading label="Loading users…" />;
  if (state.error || !state.data) {
    return (
      <ErrorState
        title="Couldn't load users"
        message={state.error ?? 'Please try again.'}
        onRetry={state.reload}
      />
    );
  }
  if (state.data.length === 0) {
    return <EmptyState title="No users" message="Customers will appear here." />;
  }
  return (
    <section className="admin-users" aria-label="User directory">
      {state.data.map((user) => (
        <article className="admin-user-row card" key={user.id} aria-label={user.fullName}>
          <div>
            <strong>{user.fullName}</strong>
            <span>{user.email}</span>
          </div>
          <KycBadge status={user.kycStatus} />
        </article>
      ))}
    </section>
  );
}

export function AdminUsersPage() {
  return (
    <AdminGate>
      <main className="admin-page">
        <PageHeader
          eyebrow="Operations"
          title="Users"
          description="A read-only directory of customer accounts and live KYC status."
        />
        <UserDirectory />
      </main>
    </AdminGate>
  );
}
