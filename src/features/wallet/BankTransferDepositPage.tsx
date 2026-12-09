import { useState } from 'react';
import { Button, ErrorState, Loading, Modal, PageHeader, SummaryRow, TextField } from '@/components/ui';
import { features } from '@/config';
import {
  confirmNgnDeposit,
  getDepositAccount,
  MAX_NGN_DEPOSIT_KOBO,
  MIN_NGN_DEPOSIT_KOBO,
} from '@/data/wallet';
import { useAsync } from '@/hooks/useAsync';
import { formatNaira, nairaToKobo } from '@/lib/format';
import { BankingUnavailable, CopyButton } from './shared';

export function BankTransferDepositPage() {
  const account = useAsync(() => features.banking ? getDepositAccount() : Promise.resolve(null));

  if (!features.banking || account.errorStatus === 404) return <BankingUnavailable />;
  if (account.loading && !account.data) return <Loading label="Loading deposit account…" />;
  if (account.error || !account.data) {
    return <ErrorState title="Couldn't load account details" message={account.error ?? 'Please try again.'} onRetry={account.reload} />;
  }
  return <DepositForm account={account.data} />;
}

function DepositForm({ account }: { account: { bankName: string; accountNumber: string; accountName: string } }) {
  const [amount, setAmount] = useState('');
  const [reviewing, setReviewing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const amountKobo = nairaToKobo(amount);
  const amountError = !amount
    ? null
    : amountKobo == null
      ? 'Enter a valid amount with at most two decimal places.'
      : amountKobo < MIN_NGN_DEPOSIT_KOBO
        ? 'Minimum deposit is ₦100.'
        : amountKobo > MAX_NGN_DEPOSIT_KOBO
          ? 'Maximum deposit is ₦10,000,000.'
          : null;

  const confirm = async () => {
    if (amountKobo == null) return;
    setSubmitting(true);
    setError(null);
    try {
      await confirmNgnDeposit(amountKobo);
      setReviewing(false);
      setCompleted(true);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not record your transfer intent.');
    } finally {
      setSubmitting(false);
    }
  };

  if (completed) {
    return (
      <main className="card page-state">
        <h1>Transfer intent recorded</h1>
        <p>Your wallet will be credited only after the bank transfer is confirmed. No deposit has been marked successful yet.</p>
      </main>
    );
  }

  return (
    <main>
      <PageHeader eyebrow="Add money" title="Bank transfer" description="Transfer from any Nigerian bank to your personal deposit account." />
      <section className="card" aria-label="Your deposit account">
        <SummaryRow label="Bank" value={account.bankName} />
        <SummaryRow label="Account name" value={account.accountName} />
        <SummaryRow label="Account number" value={account.accountNumber} />
        <CopyButton value={account.accountNumber} label="Copy account number" feedback="Account number copied" />
      </section>
      <form className="card" onSubmit={(event) => { event.preventDefault(); setReviewing(true); }}>
        <TextField
          label="Transfer amount (NGN)"
          inputMode="decimal"
          placeholder="0.00"
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
          error={amountError ?? undefined}
          hint={`Minimum ${formatNaira(MIN_NGN_DEPOSIT_KOBO, false)}; maximum ${formatNaira(MAX_NGN_DEPOSIT_KOBO, false)}.`}
        />
        <Button type="submit" disabled={amountKobo == null || amountError != null}>I've made the transfer</Button>
      </form>
      {reviewing && amountKobo != null && (
        <Modal title="Review deposit intent" onClose={() => setReviewing(false)} closeDisabled={submitting}>
          <SummaryRow label="Bank" value={account.bankName} />
          <SummaryRow label="Account number" value={account.accountNumber} />
          <SummaryRow label="Amount" value={formatNaira(amountKobo)} />
          <p>This records your intent only. Your balance changes after the transfer is confirmed.</p>
          {error && <p className="form-error" role="alert">{error}</p>}
          <div className="modal__actions">
            <Button variant="secondary" onClick={() => setReviewing(false)} disabled={submitting}>Cancel</Button>
            <Button onClick={confirm} loading={submitting}>Confirm transfer intent</Button>
          </div>
        </Modal>
      )}
    </main>
  );
}
