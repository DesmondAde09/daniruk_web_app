import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ProtectedImage } from '@/components/ProtectedImage';
import {
  Button,
  EmptyState,
  ErrorState,
  KycBadge,
  Loading,
  Modal,
  PageHeader,
  SummaryRow,
} from '@/components/ui';
import {
  getAdminKycSubmission,
  getAdminKycSubmissions,
  reviewAdminKycSubmission,
} from '@/data/admin';
import type { KycIdType, KycSubmission } from '@/data/types';
import { useAsync } from '@/hooks/useAsync';
import { formatDate } from '@/lib/format';
import { AdminGate } from './AdminGate';

const idTypeLabels: Record<KycIdType, string> = {
  'nin-slip': 'NIN slip',
  'drivers-license': "Driver's license",
  passport: 'International passport',
  'voters-card': "Voter's card",
};

function KycQueue() {
  const state = useAsync(getAdminKycSubmissions);

  if (state.loading && !state.data) return <Loading label="Loading KYC submissions…" />;
  if (state.error || !state.data) {
    return (
      <ErrorState
        title="Couldn't load KYC submissions"
        message={state.error ?? 'Please try again.'}
        onRetry={state.reload}
      />
    );
  }
  if (state.data.length === 0) {
    return <EmptyState title="No KYC submissions" message="New identity submissions will appear here." />;
  }
  return (
    <div className="admin-list card">
      {state.data.map((submission) => (
        <Link
          className="admin-list__row"
          key={submission.id}
          to={`/app/admin/kyc/${encodeURIComponent(submission.id)}`}
        >
          <span className="admin-list__main">
            <strong>{submission.fullName}</strong>
            <small>{submission.idNumberType.toUpperCase()} · {submission.idNumber}</small>
          </span>
          <KycBadge status={submission.status} />
        </Link>
      ))}
    </div>
  );
}

export function AdminKycPage() {
  return (
    <AdminGate>
      <main className="admin-page">
        <PageHeader
          eyebrow="Operations"
          title="KYC submissions"
          description="Verify customer identities using the submitted documents."
        />
        <KycQueue />
      </main>
    </AdminGate>
  );
}

function KycDetail({ submission: initial, onRefresh }: { submission: KycSubmission; onRefresh: () => void }) {
  const [submission, setSubmission] = useState(initial);
  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState<string | null>(null);

  const verify = async () => {
    setSubmitting(true);
    setActionError(null);
    try {
      setSubmission(await reviewAdminKycSubmission(submission.id, { approved: true }));
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Something went wrong.');
    } finally {
      setSubmitting(false);
    }
  };

  const reject = async () => {
    const trimmedReason = reason.trim();
    if (!trimmedReason) {
      setReasonError('Enter a reason for rejecting the KYC submission.');
      return;
    }
    setSubmitting(true);
    setActionError(null);
    try {
      setSubmission(await reviewAdminKycSubmission(submission.id, {
        approved: false,
        reason: trimmedReason,
      }));
      setRejectOpen(false);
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
          <strong>{submission.fullName}</strong>
          <span>{submission.userId}</span>
        </div>
        <KycBadge status={submission.status} />
      </section>
      <section className="card admin-detail-summary" aria-label="Identity details">
        <SummaryRow label="Full name" value={submission.fullName} />
        <SummaryRow label="Date of birth" value={submission.dateOfBirth} />
        <SummaryRow label="Address" value={submission.address} />
        <SummaryRow label={submission.idNumberType.toUpperCase()} value={submission.idNumber} />
        <SummaryRow label="ID type" value={idTypeLabels[submission.idType]} />
        <SummaryRow label="Submitted" value={formatDate(submission.createdAt, true)} />
      </section>
      <section className="admin-documents" aria-label="Identity documents">
        <h2>Identity documents</h2>
        <figure>
          <figcaption>ID front</figcaption>
          <ProtectedImage src={submission.idFrontImageUri} alt="ID front" onRefresh={onRefresh} />
        </figure>
        <figure>
          <figcaption>Selfie</figcaption>
          <ProtectedImage src={submission.selfieImageUri} alt="Selfie" onRefresh={onRefresh} />
        </figure>
      </section>
      {submission.status === 'pending' ? (
        <div className="admin-review-actions">
          <Button onClick={() => void verify()} loading={submitting}>Verify KYC</Button>
          <Button variant="danger" disabled={submitting} onClick={() => setRejectOpen(true)}>
            Reject KYC
          </Button>
          {actionError && <p className="admin-action-error" role="alert">{actionError}</p>}
        </div>
      ) : (
        <section className={`admin-outcome admin-outcome--${submission.status}`} aria-live="polite">
          <h2>{submission.status === 'verified' ? 'KYC verified' : 'KYC rejected'}</h2>
          <p>
            {submission.status === 'verified'
              ? 'The user is now verified.'
              : submission.rejectionReason}
          </p>
        </section>
      )}
      {rejectOpen && (
        <Modal title="Reject KYC" onClose={() => setRejectOpen(false)} closeDisabled={submitting}>
          <form onSubmit={(event) => { event.preventDefault(); void reject(); }}>
            <div className={`field ${reasonError ? 'field--error' : ''}`}>
              <label htmlFor="kyc-rejection-reason">Rejection reason</label>
              <textarea
                id="kyc-rejection-reason"
                value={reason}
                aria-invalid={Boolean(reasonError)}
                aria-describedby={reasonError ? 'kyc-rejection-reason-error' : undefined}
                onChange={(event) => {
                  setReason(event.target.value);
                  setReasonError(null);
                }}
                placeholder="For example, the ID photo is blurry"
              />
              {reasonError && (
                <span id="kyc-rejection-reason-error" className="field__error" role="alert">
                  {reasonError}
                </span>
              )}
            </div>
            {actionError && <p className="admin-action-error" role="alert">{actionError}</p>}
            <div className="modal__actions">
              <Button type="button" variant="ghost" disabled={submitting} onClick={() => setRejectOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="danger" loading={submitting}>Confirm rejection</Button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}

function KycDetailBody() {
  const { id = '' } = useParams();
  const state = useAsync(() => getAdminKycSubmission(id), id);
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
    <KycDetail
      key={`${state.data.id}:${state.data.idFrontImageUri}:${state.data.selfieImageUri}`}
      submission={state.data}
      onRefresh={refresh}
    />
  );
}

export function AdminKycDetailPage() {
  return (
    <AdminGate>
      <main className="admin-page">
        <Link className="admin-back-link" to="/app/admin/kyc">Back to KYC submissions</Link>
        <PageHeader eyebrow="Identity review" title="KYC submission" />
        <KycDetailBody />
      </main>
    </AdminGate>
  );
}
