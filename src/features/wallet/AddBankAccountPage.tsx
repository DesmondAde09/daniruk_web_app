import { useState, type FormEvent } from 'react';
import {
  Button,
  EmptyState,
  ErrorState,
  Loading,
  Modal,
  PageHeader,
  SelectField,
  SummaryRow,
  TextField,
} from '@/components/ui';
import { features } from '@/config';
import { addBankAccount, getBanks, resolveBankAccountName } from '@/data/wallet';
import { useAsync } from '@/hooks/useAsync';

export function AddBankAccountPage() {
  const banks = useAsync(() => features.banking ? getBanks() : Promise.resolve(null));

  if (!features.banking || banks.errorStatus === 404) {
    return <BankingUnavailable />;
  }
  if (banks.loading && !banks.data) return <Loading label="Loading banks…" />;
  if (banks.error || !banks.data) {
    return <ErrorState title="Couldn't load banks" message={banks.error ?? 'Please try again.'} onRetry={banks.reload} />;
  }
  return <AddBankAccountForm banks={banks.data} />;
}

function AddBankAccountForm({ banks }: { banks: string[] }) {
  const [bankName, setBankName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [resolvedName, setResolvedName] = useState('');
  const [reviewing, setReviewing] = useState(false);
  const [resolving, setResolving] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const resolve = async (event: FormEvent) => {
    event.preventDefault();
    if (!/^\d{10}$/.test(accountNumber) || !bankName) return;
    setResolving(true);
    setError(null);
    try {
      setResolvedName(await resolveBankAccountName(bankName, accountNumber));
      setReviewing(true);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not resolve this account.');
    } finally {
      setResolving(false);
    }
  };

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      await addBankAccount({ bankName, accountNumber });
      setReviewing(false);
      setSaved(true);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not save this account.');
    } finally {
      setSaving(false);
    }
  };

  if (saved) {
    return (
      <main className="card page-state">
        <h1>Bank account saved</h1>
        <p>{resolvedName} · {bankName} · {accountNumber}</p>
      </main>
    );
  }

  return (
    <main>
      <PageHeader eyebrow="Wallet" title="Add bank account" description="Resolve the account name before saving your Nigerian bank account." />
      <form className="card" onSubmit={resolve}>
        <SelectField label="Bank" required value={bankName} onChange={(event) => setBankName(event.target.value)}>
          <option value="">Select a bank</option>
          {banks.map((bank) => <option key={bank} value={bank}>{bank}</option>)}
        </SelectField>
        <TextField
          label="Account number"
          required
          inputMode="numeric"
          maxLength={10}
          value={accountNumber}
          onChange={(event) => setAccountNumber(event.target.value.replace(/\D/g, '').slice(0, 10))}
          error={accountNumber && !/^\d{10}$/.test(accountNumber) ? 'Account number must be exactly 10 digits.' : undefined}
          hint="Enter the 10-digit NUBAN."
        />
        {error && !reviewing && <p className="form-error" role="alert">{error}</p>}
        <Button type="submit" loading={resolving} disabled={!bankName || !/^\d{10}$/.test(accountNumber)}>Resolve account</Button>
      </form>
      {reviewing && (
        <Modal title="Review bank account" onClose={() => setReviewing(false)} closeDisabled={saving}>
          <SummaryRow label="Account name" value={resolvedName} />
          <SummaryRow label="Bank" value={bankName} />
          <SummaryRow label="Account number" value={accountNumber} />
          {error && <p className="form-error" role="alert">{error}</p>}
          <div className="modal__actions">
            <Button variant="secondary" onClick={() => setReviewing(false)} disabled={saving}>Edit details</Button>
            <Button onClick={save} loading={saving}>Save bank account</Button>
          </div>
        </Modal>
      )}
    </main>
  );
}

function BankingUnavailable() {
  return (
    <main>
      <PageHeader eyebrow="Wallet" title="Bank account" />
      <EmptyState title="Banking unavailable" message="Bank accounts and transfers are not available right now." />
    </main>
  );
}
