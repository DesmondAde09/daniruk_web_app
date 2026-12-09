import { CircleCheck, CircleX, Clock3 } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { ButtonLink, ErrorState, StatusBadge, SummaryRow } from '@/components/ui';
import type { Transaction } from '@/data/types';
import { formatNaira } from '@/lib/format';

function isTransaction(value: unknown): value is Transaction {
  if (!value || typeof value !== 'object') return false;
  const transaction = value as Partial<Transaction>;
  return typeof transaction.id === 'string' && Number.isInteger(transaction.amountKobo);
}

export function TradeSuccessPage() {
  const location = useLocation();
  const state = location.state as { transaction?: unknown } | null;
  const transaction = state?.transaction;

  if (!isTransaction(transaction)) {
    return (
      <main className="trade-page trade-success">
        <ErrorState title="Trade details unavailable" message="Return to the catalogue to start a new trade." />
        <ButtonLink to="/app/trade">Back to gift cards</ButtonLink>
      </main>
    );
  }

  const outcome = {
    pending: {
      icon: Clock3,
      eyebrow: 'Pending operations review',
      title: 'Trade submitted',
      description: 'Your card is awaiting review. No wallet credit has been applied yet.',
    },
    successful: {
      icon: CircleCheck,
      eyebrow: 'Trade approved',
      title: 'Trade completed',
      description: 'The returned transaction is successful. Your transaction history contains the final wallet record.',
    },
    failed: {
      icon: CircleX,
      eyebrow: 'Trade not completed',
      title: 'Trade failed',
      description: 'The returned transaction failed and was not a successful payout. Review the transaction details for more information.',
    },
  }[transaction.status];
  const OutcomeIcon = outcome.icon;

  return (
    <main className="trade-page trade-success">
      <div className="trade-success__icon"><OutcomeIcon size={42} aria-hidden="true" /></div>
      <span className="eyebrow">{outcome.eyebrow}</span>
      <h1>{outcome.title}</h1>
      <strong className="trade-success__amount">{formatNaira(transaction.amountKobo)}</strong>
      <p>{outcome.description}</p>
      <section className="card trade-success__record" aria-label="Transaction record">
        <SummaryRow label="Transaction ID" value={transaction.id} />
        <SummaryRow label="Reference" value={transaction.reference} />
        <SummaryRow label="Status" value={<StatusBadge status={transaction.status} />} />
      </section>
      <div className="trade-success__actions">
        <ButtonLink to={`/app/transactions/${encodeURIComponent(transaction.id)}`}>View transaction</ButtonLink>
        <ButtonLink to="/app/trade" variant="secondary">Trade another card</ButtonLink>
      </div>
    </main>
  );
}
