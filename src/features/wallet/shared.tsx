import { useState } from 'react';
import { Copy } from 'lucide-react';
import { Button, EmptyState, PageHeader, StatusBadge } from '@/components/ui';
import type { Transaction } from '@/data/types';

export function BankingUnavailable() {
  return (
    <main>
      <PageHeader eyebrow="Wallet" title="Banking" />
      <EmptyState title="Banking unavailable" message="Bank accounts and transfers are not available right now." />
    </main>
  );
}

export function TransactionResult({ transaction, operation }: { transaction: Transaction; operation: string }) {
  const title = transaction.status === 'pending'
    ? `${operation} initiated`
    : transaction.status === 'failed'
      ? `${operation} failed`
      : `${operation} successful`;
  const message = transaction.status === 'pending'
    ? 'The server is still processing this request. Track the reference in Transactions.'
    : transaction.status === 'failed'
      ? 'The server returned a failed outcome for this request.'
      : 'The server confirmed that this request completed successfully.';
  return (
    <section className="card page-state" aria-live="polite">
      <h1>{title}</h1>
      <StatusBadge status={transaction.status} />
      <p>{message}</p>
      <p><strong>Reference: {transaction.reference}</strong></p>
    </section>
  );
}

export function CopyButton({
  value,
  label,
  feedback,
}: {
  value: string;
  label: string;
  feedback: string;
}) {
  const [message, setMessage] = useState('');
  const copy = async () => {
    try {
      if (!navigator.clipboard) throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(value);
      setMessage(feedback);
    } catch {
      setMessage('Copy failed. Select and copy the value manually.');
    }
  };
  return (
    <span>
      <Button type="button" variant="secondary" onClick={copy} aria-label={label}>
        <Copy size={17} aria-hidden="true" />{label}
      </Button>
      <span role="status" aria-live="polite">{message}</span>
    </span>
  );
}
