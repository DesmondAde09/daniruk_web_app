import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ProtectedImage } from '@/components/ProtectedImage';
import {
  Button,
  EmptyState,
  ErrorState,
  Loading,
  Modal,
  PageHeader,
  StatusBadge,
  SummaryRow,
} from '@/components/ui';
import {
  getAdminTradeSubmission,
  getAdminTradeSubmissions,
  reviewAdminTradeSubmission,
} from '@/data/admin';
import type { TradeSubmission, TransactionStatus } from '@/data/types';
import { useAsync } from '@/hooks/useAsync';
import { formatDate, formatNaira } from '@/lib/format';
import { AdminGate } from './AdminGate';

const tradeStatuses: Record<TradeSubmission['status'], TransactionStatus> = {
  pending: 'pending',
  approved: 'successful',
  declined: 'failed',
};

function TradeQueue() {
  const state = useAsync(getAdminTradeSubmissions);

  if (state.loading && !state.data) return <Loading label="Loading trade submissions…" />;
  if (state.error || !state.data) {
    return (
      <ErrorState
        title="Couldn't load trade submissions"
        message={state.error ?? 'Please try again.'}
        onRetry={state.reload}
      />
    );
  }
  if (state.data.length === 0) {
    return <EmptyState title="No trade submissions" message="New card submissions will appear here." />;
  }
  return (
    <div className="admin-list card">
      {state.data.map((submission) => (
        <Link
          className="admin-list__row"
          key={submission.id}
          to={`/app/admin/trade/${encodeURIComponent(submission.id)}`}
        >
          <span className="admin-list__main">
            <strong>{submission.brandName}</strong>
            <small>{submission.userName} · ${submission.amountUsd.toFixed(2)}</small>
          </span>
          <span className="admin-list__aside">
            <strong>{formatNaira(submission.payoutKobo)}</strong>
            <StatusBadge status={tradeStatuses[submission.status]} />
          </span>
        </Link>
      ))}
    </div>
  );
}

export function AdminTradesPage() {
  return (
    <AdminGate>
      <main className="admin-page">
        <PageHeader
          eyebrow="Operations"
          title="Trade submissions"
          description="Review submitted gift cards and their server-calculated payouts."
        />
        <TradeQueue />
      </main>
    </AdminGate>
  );
}

function TradeDetail({ submission: initial, onRefresh }: { submission: TradeSubmission; onRefresh: () => void }) {
  const [submission, setSubmission] = useState(initial);
  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [declineOpen, setDeclineOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState<string | null>(null);

  const approve = async () => {
    setSubmitting(true);
    setActionError(null);
    try {
      setSubmission(await reviewAdminTradeSubmission(submission.id, { approved: true }));
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Something went wrong.');
    } finally {
      setSubmitting(false);
    }
  };

  const decline = async () => {
    const trimmedReason = reason.trim();
    if (!trimmedReason) {
      setReasonError('Enter a reason for declining the trade.');
      return;
    }
    setSubmitting(true);
    setActionError(null);
    try {
      setSubmission(await reviewAdminTradeSubmission(submission.id, {
        approved: false,
        reason: trimmedReason,
      }));
      setDeclineOpen(false);
      setReason('');
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Something went wrong.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <section className="admin-detail-user card" aria-label="Submitting user">
        <div>
          <strong>{submission.userName}</strong>
          <span>{submission.userId}</span>
        </div>
        <StatusBadge status={tradeStatuses[submission.status]} />
      </section>
      <section className="card admin-detail-summary" aria-label="Trade details">
        <SummaryRow label="Brand" value={submission.brandName} />
        <SummaryRow label="Card value" value={`$${submission.amountUsd.toFixed(2)}`} />
        <SummaryRow label="Payout" value={formatNaira(submission.payoutKobo)} />
        <SummaryRow label="Region" value={submission.region ?? 'Not provided'} />
        <SummaryRow label="Card code" value={submission.cardCode ?? 'Not provided'} />
        <SummaryRow label="Submitted" value={formatDate(submission.createdAt, true)} />
      </section>
      <section className="admin-documents" aria-label="Card photos">
        <h2>Card photos</h2>
        <figure>
          <figcaption>Card front</figcaption>
          <ProtectedImage src={submission.frontImageUri} alt="Card front" onRefresh={onRefresh} />
        </figure>
        {submission.backImageUri && (
          <figure>
            <figcaption>Card back</figcaption>
            <ProtectedImage src={submission.backImageUri} alt="Card back" onRefresh={onRefresh} />
          </figure>
        )}
      </section>
      {submission.status === 'pending' ? (
        <div className="admin-review-actions">
          <Button onClick={() => void approve()} loading={submitting}>Approve trade</Button>
          <Button
            variant="danger"
            disabled={submitting}
            onClick={() => setDeclineOpen(true)}
          >
            Decline trade
          </Button>
          {actionError && <p className="admin-action-error" role="alert">{actionError}</p>}
        </div>
      ) : (
        <section className={`admin-outcome admin-outcome--${submission.status}`} aria-live="polite">
          <h2>{submission.status === 'approved' ? 'Trade approved' : 'Trade declined'}</h2>
          <p>
            {submission.status === 'approved'
              ? "The user's wallet has been credited."
              : submission.declineReason}
          </p>
        </section>
      )}
      {declineOpen && (
        <Modal
          title="Decline trade"
          onClose={() => setDeclineOpen(false)}
          closeDisabled={submitting}
        >
          <form onSubmit={(event) => { event.preventDefault(); void decline(); }}>
            <div className={`field ${reasonError ? 'field--error' : ''}`}>
              <label htmlFor="trade-decline-reason">Decline reason</label>
              <textarea
                id="trade-decline-reason"
                value={reason}
                aria-invalid={Boolean(reasonError)}
                aria-describedby={reasonError ? 'trade-decline-reason-error' : undefined}
                onChange={(event) => {
                  setReason(event.target.value);
                  setReasonError(null);
                }}
                placeholder="For example, the card code was already redeemed"
              />
              {reasonError && (
                <span id="trade-decline-reason-error" className="field__error" role="alert">
                  {reasonError}
                </span>
              )}
            </div>
            {actionError && <p className="admin-action-error" role="alert">{actionError}</p>}
            <div className="modal__actions">
              <Button type="button" variant="ghost" disabled={submitting} onClick={() => setDeclineOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="danger" loading={submitting}>Confirm decline</Button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}

function TradeDetailBody() {
  const { id = '' } = useParams();
  const state = useAsync(() => getAdminTradeSubmission(id), id);
  const refresh = () => { void state.reload(); };

  if (state.loading && !state.data) return <Loading label="Loading the submission…" />;
  if (state.error || !state.data) {
    return (
      <ErrorState
        title="Couldn't load the submission"
        message={state.error ?? 'Please try again.'}
        onRetry={state.reload}
      />
    );
  }
  return (
    <TradeDetail
      key={`${state.data.id}:${state.data.frontImageUri}:${state.data.backImageUri ?? ''}`}
      submission={state.data}
      onRefresh={refresh}
    />
  );
}

export function AdminTradeDetailPage() {
  return (
    <AdminGate>
      <main className="admin-page">
        <Link className="admin-back-link" to="/app/admin/trades">Back to trade submissions</Link>
        <PageHeader eyebrow="Trade review" title="Trade submission" />
        <TradeDetailBody />
      </main>
    </AdminGate>
  );
}
