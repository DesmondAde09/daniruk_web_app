import { useState } from 'react';
import {
  Button,
  ErrorState,
  Loading,
  Modal,
  PageHeader,
  SelectField,
  SummaryRow,
  TextField,
} from '@/components/ui';
import { features } from '@/config';
import type { Transaction, TransferRecipient, Wallet } from '@/data/types';
import {
  getBanks,
  getRecentRecipients,
  getWallet,
  MIN_NGN_TRANSFER_KOBO,
  resolveRecipientAccount,
  transferNgn,
} from '@/data/wallet';
import { useAsync } from '@/hooks/useAsync';
import { formatNaira, nairaToKobo } from '@/lib/format';
import { BankingUnavailable, TransactionResult } from './shared';

export function TransferPage() {
  const request = useAsync(() => features.banking
    ? Promise.all([getBanks(), getWallet(), getRecentRecipients()])
    : Promise.resolve(null));

  if (!features.banking || request.errorStatus === 404) return <BankingUnavailable />;
  if (request.loading && !request.data) return <Loading label="Loading transfer options…" />;
  if (request.error || !request.data) {
    return <ErrorState title="Couldn't load transfer" message={request.error ?? 'Please try again.'} onRetry={request.reload} />;
  }
  return <TransferForm banks={request.data[0]} wallet={request.data[1]} recipients={request.data[2]} />;
}

function TransferForm({ banks, wallet, recipients }: { banks: string[]; wallet: Wallet; recipients: TransferRecipient[] }) {
  const [bankName, setBankName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [resolvedName, setResolvedName] = useState('');
  const [amount, setAmount] = useState('');
  const [remark, setRemark] = useState('');
  const [resolving, setResolving] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [completed, setCompleted] = useState<Transaction | null>(null);
  const amountKobo = nairaToKobo(amount);
  const amountError = !amount
    ? null
    : amountKobo == null
      ? 'Enter a valid amount with at most two decimal places.'
      : amountKobo < MIN_NGN_TRANSFER_KOBO
        ? 'Minimum transfer is ₦100.'
        : amountKobo > wallet.ngn.balanceKobo
          ? 'Amount exceeds your wallet balance.'
          : null;

  const clearResolution = () => {
    setResolvedName('');
    setError(null);
  };

  const resolve = async () => {
    if (!bankName || !/^\d{10}$/.test(accountNumber)) return;
    setResolving(true);
    setError(null);
    try {
      setResolvedName(await resolveRecipientAccount(bankName, accountNumber));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not resolve this recipient.');
    } finally {
      setResolving(false);
    }
  };

  const confirm = async () => {
    if (!resolvedName || amountKobo == null) return;
    setSubmitting(true);
    setError(null);
    try {
      const result = await transferNgn({
        bankName,
        accountNumber,
        accountName: resolvedName,
        amountKobo,
        remark: remark.trim() || undefined,
      });
      setReviewing(false);
      setCompleted(result);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not submit this transfer.');
    } finally {
      setSubmitting(false);
    }
  };

  if (completed) return <main><TransactionResult transaction={completed} operation="Transfer" /></main>;

  return (
    <main>
      <PageHeader eyebrow="Wallet" title="Transfer money" description={`Available balance: ${formatNaira(wallet.ngn.balanceKobo)}`} />
      <form className="card" onSubmit={(event) => { event.preventDefault(); setReviewing(true); }}>
        {recipients.length > 0 && (
          <SelectField
            label="Recent recipient (optional)"
            value=""
            onChange={(event) => {
              const recipient = recipients.find((entry) => `${entry.bankName}|${entry.accountNumber}` === event.target.value);
              if (recipient) {
                setBankName(recipient.bankName);
                setAccountNumber(recipient.accountNumber);
                clearResolution();
              }
            }}
          >
            <option value="">Choose a recent recipient</option>
            {recipients.map((entry) => (
              <option key={`${entry.bankName}|${entry.accountNumber}`} value={`${entry.bankName}|${entry.accountNumber}`}>
                {entry.accountName} · {entry.bankName} · {entry.accountNumber}
              </option>
            ))}
          </SelectField>
        )}
        <SelectField label="Bank" value={bankName} onChange={(event) => { setBankName(event.target.value); clearResolution(); }}>
          <option value="">Select a bank</option>
          {banks.map((bank) => <option key={bank} value={bank}>{bank}</option>)}
        </SelectField>
        <TextField
          label="Account number"
          inputMode="numeric"
          maxLength={10}
          value={accountNumber}
          onChange={(event) => { setAccountNumber(event.target.value.replace(/\D/g, '').slice(0, 10)); clearResolution(); }}
          error={accountNumber && !/^\d{10}$/.test(accountNumber) ? 'Account number must be exactly 10 digits.' : undefined}
        />
        <Button type="button" variant="secondary" loading={resolving} onClick={resolve} disabled={!bankName || !/^\d{10}$/.test(accountNumber)}>Resolve recipient</Button>
        {resolvedName && <p role="status">Verified recipient: {resolvedName}</p>}
        <TextField
          label="Transfer amount (NGN)"
          inputMode="decimal"
          placeholder="0.00"
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
          error={amountError ?? undefined}
          hint={`Minimum ${formatNaira(MIN_NGN_TRANSFER_KOBO, false)}; cannot exceed your balance.`}
        />
        <TextField label="Remark (optional)" value={remark} onChange={(event) => setRemark(event.target.value)} maxLength={140} />
        {error && !reviewing && <p className="form-error" role="alert">{error}</p>}
        <Button type="submit" disabled={!resolvedName || resolving || amountKobo == null || amountError != null}>Review transfer</Button>
      </form>
      {reviewing && resolvedName && amountKobo != null && (
        <Modal title="Confirm transfer" onClose={() => setReviewing(false)} closeDisabled={submitting}>
          <SummaryRow label="Recipient" value={resolvedName} />
          <SummaryRow label="Bank" value={bankName} />
          <SummaryRow label="Account number" value={accountNumber} />
          <SummaryRow label="Amount" value={formatNaira(amountKobo)} />
          {remark.trim() && <SummaryRow label="Remark" value={remark.trim()} />}
          {error && <p className="form-error" role="alert">{error}</p>}
          <div className="modal__actions">
            <Button variant="secondary" onClick={() => setReviewing(false)} disabled={submitting}>Cancel</Button>
            <Button onClick={confirm} loading={submitting}>Confirm & send</Button>
          </div>
        </Modal>
      )}
    </main>
  );
}
