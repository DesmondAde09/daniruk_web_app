import type { ReactNode } from 'react';
import { EmptyState, ErrorState, Loading, PageHeader, StatusBadge } from '@/components/ui';
import type { Transaction } from '@/data/types';
import { getServices, type ServiceId } from '@/data/services';
import { useAsync } from '@/hooks/useAsync';

export function ServiceGate({ serviceId, children }: { serviceId: ServiceId; children: ReactNode }) {
  const services = useAsync(getServices);

  if (services.data?.some((service) => service.id === serviceId)) return children;
  if (services.loading && !services.data) return <Loading label="Checking service availability…" />;
  if (services.error || !services.data) {
    return <ErrorState title="Couldn't check service availability" message={services.error ?? 'Please try again.'} onRetry={services.reload} />;
  }
  return (
    <main>
      <PageHeader eyebrow="Services" title="Services" />
      <EmptyState title="Service unavailable" message="This service is not available in the current server catalogue." />
    </main>
  );
}

export function BillResult({ transaction, operation }: { transaction: Transaction; operation: string }) {
  const title = transaction.status === 'pending'
    ? `${operation} initiated`
    : transaction.status === 'failed'
      ? `${operation} failed`
      : `${operation} successful`;
  const message = transaction.status === 'pending'
    ? 'The provider outcome is still pending. Use this reference to track the transaction.'
    : transaction.status === 'failed'
      ? 'The provider or server returned a failed outcome for this payment.'
      : 'The server returned a successful provider outcome.';
  return (
    <section className="card page-state" aria-live="polite">
      <h1>{title}</h1>
      <StatusBadge status={transaction.status} />
      <p>{message}</p>
      <p><strong>Reference: {transaction.reference}</strong></p>
    </section>
  );
}
