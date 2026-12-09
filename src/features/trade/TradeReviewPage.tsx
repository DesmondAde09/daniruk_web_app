import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Button, ButtonLink, ErrorState, Loading, Modal, PageHeader, SummaryRow } from '@/components/ui';
import { getTradeQuote, submitTrade } from '@/data/trade';
import { useAsync } from '@/hooks/useAsync';
import { formatNaira } from '@/lib/format';
import type { TradeReviewState } from './tradeState';

const REGION_LABELS = {
  US: 'United States — USD',
  CA: 'Canada — USD',
  GB: 'United Kingdom — USD',
};

function isReviewState(value: unknown): value is TradeReviewState {
  if (!value || typeof value !== 'object') return false;
  const state = value as Partial<TradeReviewState>;
  return Boolean(
    state.brand?.id &&
    typeof state.amountUsd === 'number' && Number.isFinite(state.amountUsd) &&
    state.frontImage instanceof File &&
    (!state.backImage || state.backImage instanceof File),
  );
}

export function TradeReviewPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const state: unknown = location.state;
  const quoteState = useAsync(async () => {
    if (!isReviewState(state)) throw new Error('Missing trade details. Go back and enter an amount.');
    return { details: state, quote: await getTradeQuote(state.brand.id, state.amountUsd) };
  }, location.key);
  const [confirming, setConfirming] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const submit = async () => {
    if (!quoteState.data) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const { details, quote } = quoteState.data;
      const transaction = await submitTrade({
        brandId: details.brand.id,
        amountUsd: quote.amountUsd,
        region: details.region,
        ...(details.cardCode ? { cardCode: details.cardCode } : {}),
        frontImage: details.frontImage,
        ...(details.backImage ? { backImage: details.backImage } : {}),
      });
      navigate('/app/trade/success', { replace: true, state: { transaction } });
    } catch (error) {
      setSubmitting(false);
      setSubmitError(error instanceof Error ? error.message : 'Something went wrong.');
    }
  };

  return (
    <main className="trade-page trade-details">
      <PageHeader title="Review trade" description="Check the live server quote before submitting your card." />
      {quoteState.loading && !quoteState.data ? (
        <Loading label="Getting your quote…" />
      ) : quoteState.error || !quoteState.data ? (
        <>
          <ErrorState title="Couldn't get a quote" message={quoteState.error ?? 'Please try again.'} onRetry={quoteState.reload} />
          <ButtonLink to="/app/trade" variant="secondary">Back to brands</ButtonLink>
        </>
      ) : (
        <>
          <section className="trade-payout" aria-label="Server quote">
            <span>Server payout</span>
            <strong>{formatNaira(quoteState.data.quote.payoutKobo)}</strong>
            <small>This payout was returned by the server for this quote.</small>
          </section>
          <section className="card trade-review-summary" aria-label="Trade summary">
            <SummaryRow label="Brand" value={quoteState.data.details.brand.name} />
            <SummaryRow label="Card country" value={REGION_LABELS[quoteState.data.details.region]} />
            <SummaryRow label="Card value" value={`$${quoteState.data.quote.amountUsd.toFixed(2)}`} />
            <SummaryRow label="Card code" value={quoteState.data.details.cardCode ?? 'Not provided'} />
            <SummaryRow label="Card photos" value={quoteState.data.details.backImage ? 'Front & back attached' : 'Front attached'} />
          </section>
          <Button full onClick={() => setConfirming(true)}>Confirm trade</Button>
        </>
      )}
      {confirming && quoteState.data ? (
        <Modal title="Confirm your trade" onClose={() => setConfirming(false)} closeDisabled={submitting}>
          <p>Your trade will be submitted for operations review. Your wallet is credited only after approval.</p>
          {submitError ? <p className="form-error" role="alert">{submitError}</p> : null}
          <div className="modal__actions">
            <Button variant="ghost" disabled={submitting} onClick={() => setConfirming(false)}>Cancel</Button>
            <Button loading={submitting} onClick={submit}>Submit for review</Button>
          </div>
        </Modal>
      ) : null}
    </main>
  );
}
