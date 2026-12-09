import { useEffect } from 'react';
import { ArrowLeft, ReceiptText } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { ErrorState, Loading, StatusBadge, SummaryRow } from '@/components/ui';
import { getTransaction } from '@/data/transactions';
import type { ID } from '@/data/types';
import { useAsync } from '@/hooks/useAsync';
import { formatDate, formatNaira } from '@/lib/format';
import './transactions.css';

function humanize(value: string): string {
  const spaced = value
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .trim()
    .toLowerCase();
  return spaced ? spaced[0].toUpperCase() + spaced.slice(1) : '';
}

function metadataLabel(key: string): string {
  return humanize(key.replace(/kobo$/i, ''));
}

function metadataValue(key: string, value: string): string {
  if (!/kobo$/i.test(key) || !/^-?\d+$/.test(value)) return value;
  const kobo = Number(value);
  return Number.isSafeInteger(kobo) ? formatNaira(kobo) : value;
}

function TransactionDetailContent({ id }: { id: ID }) {
  const { data: transaction, error, loading, reload, setData } = useAsync(() => getTransaction(id), id);

  useEffect(() => {
    if (transaction?.status !== 'pending') return;
    let active = true;
    const timer = window.setInterval(() => {
      void getTransaction(id).then((updated) => {
        if (active) setData(updated);
      }).catch(() => undefined);
    }, 5000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [id, setData, transaction?.status]);

  if (loading) return <Loading label="Loading transaction details…" />;
  if (error || !transaction) return <ErrorState message={error || 'Transaction not found.'} onRetry={() => void reload()} />;

  const amount = `${transaction.amountKobo > 0 ? '+' : transaction.amountKobo < 0 ? '−' : ''}${formatNaira(Math.abs(transaction.amountKobo))}`;
  return (
    <article className="transaction-detail-card">
      <header className="transaction-detail-hero">
        <span className="transaction-detail-hero__icon"><ReceiptText size={28} aria-hidden="true" /></span>
        <h1>{transaction.title}</h1>
        <strong className={`transaction-detail-hero__amount ${transaction.amountKobo > 0 ? 'money-in' : ''}`}>{amount}</strong>
        <StatusBadge status={transaction.status} />
      </header>
      <div className="transaction-detail-body">
        <SummaryRow label="Transaction type" value={humanize(transaction.type)} />
        <SummaryRow label="Reference" value={transaction.reference} />
        <SummaryRow label="Date" value={formatDate(transaction.createdAt, true)} />
        {transaction.meta && Object.keys(transaction.meta).length > 0 && (
          <section aria-labelledby="transaction-metadata-heading">
            <h2 id="transaction-metadata-heading">Payment details</h2>
            {Object.entries(transaction.meta).map(([key, value]) => (
              <SummaryRow key={key} label={metadataLabel(key)} value={metadataValue(key, value)} />
            ))}
          </section>
        )}
      </div>
      {transaction.status === 'failed' && (
        <div className="transaction-detail-support">
          <p>This payment did not complete. Support can help you investigate reference <strong>{transaction.reference}</strong>.</p>
          <a
            href={`mailto:support@danirukexchange.com?subject=${encodeURIComponent(`Failed transaction ${transaction.reference}`)}&body=${encodeURIComponent(`Hello Daniruk support, please help me investigate failed transaction ${transaction.reference}.`)}`}
          >
            Contact support
          </a>
        </div>
      )}
    </article>
  );
}

export function TransactionDetailPage() {
  const { id } = useParams();
  return (
    <div className="transaction-detail-page">
      <Link to="/app/transactions" className="transaction-back"><ArrowLeft size={17} aria-hidden="true" /> All transactions</Link>
      {id ? <TransactionDetailContent key={id} id={id} /> : <ErrorState message="Transaction not found." />}
    </div>
  );
}
