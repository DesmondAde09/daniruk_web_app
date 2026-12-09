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
import type { ServicePlan, Transaction, Wallet } from '@/data/types';
import { getNetworks, payBill } from '@/data/services';
import { getWallet } from '@/data/wallet';
import { useAsync } from '@/hooks/useAsync';
import { formatNaira, nairaToKobo } from '@/lib/format';
import { BillResult, ServiceGate } from './shared';
import { validNigerianPhone } from './validation';

export const MIN_AIRTIME_KOBO = 5_000;

export function AirtimePage() {
  return <ServiceGate serviceId="airtime"><AirtimeContent /></ServiceGate>;
}

function AirtimeContent() {
  const request = useAsync(() => Promise.all([getNetworks(), getWallet()]));
  if (request.loading && !request.data) return <Loading label="Loading airtime options…" />;
  if (request.error || !request.data) {
    return <ErrorState title="Couldn't load airtime options" message={request.error ?? 'Please try again.'} onRetry={request.reload} />;
  }
  return <AirtimeForm networks={request.data[0]} wallet={request.data[1]} />;
}

function AirtimeForm({ networks, wallet }: { networks: ServicePlan[]; wallet: Wallet }) {
  const [networkId, setNetworkId] = useState(networks[0]?.id ?? '');
  const [phone, setPhone] = useState('');
  const [amount, setAmount] = useState('');
  const [reviewing, setReviewing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [completed, setCompleted] = useState<Transaction | null>(null);
  const network = networks.find((entry) => entry.id === networkId);
  const amountKobo = nairaToKobo(amount);
  const phoneError = phone && !validNigerianPhone(phone) ? 'Enter a valid 11-digit Nigerian mobile number.' : null;
  const amountError = !amount
    ? null
    : amountKobo == null
      ? 'Enter a valid amount with at most two decimal places.'
      : amountKobo < MIN_AIRTIME_KOBO
        ? 'Minimum airtime purchase is ₦50.'
        : amountKobo > wallet.ngn.balanceKobo
          ? 'Amount exceeds your wallet balance.'
          : null;

  const confirm = async () => {
    if (!network || amountKobo == null) return;
    setSubmitting(true);
    setError(null);
    try {
      const result = await payBill({
        type: 'airtime',
        amountKobo,
        meta: { network: network.id, phone },
      });
      setReviewing(false);
      setCompleted(result);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not submit this purchase.');
    } finally {
      setSubmitting(false);
    }
  };

  if (completed) return <main><BillResult transaction={completed} operation="Airtime purchase" /></main>;

  return (
    <main>
      <PageHeader eyebrow="Services" title="Buy airtime" description={`Wallet balance: ${formatNaira(wallet.ngn.balanceKobo)}`} />
      <form className="card" onSubmit={(event) => { event.preventDefault(); setReviewing(true); }}>
        <SelectField label="Network" value={networkId} onChange={(event) => setNetworkId(event.target.value)}>
          <option value="">Select a network</option>
          {networks.map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}
        </SelectField>
        <TextField
          label="Phone number"
          inputMode="tel"
          maxLength={11}
          value={phone}
          onChange={(event) => setPhone(event.target.value.replace(/\D/g, '').slice(0, 11))}
          error={phoneError ?? undefined}
          hint="11 digits with a valid Nigerian mobile prefix."
        />
        <TextField
          label="Airtime amount (NGN)"
          inputMode="decimal"
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
          error={amountError ?? undefined}
          hint={`Minimum ${formatNaira(MIN_AIRTIME_KOBO, false)}; cannot exceed your balance.`}
        />
        {error && !reviewing && <p className="form-error" role="alert">{error}</p>}
        <Button type="submit" disabled={!network || !validNigerianPhone(phone) || amountKobo == null || amountError != null}>Review airtime purchase</Button>
      </form>
      {reviewing && network && amountKobo != null && (
        <Modal title="Confirm airtime purchase" onClose={() => setReviewing(false)} closeDisabled={submitting}>
          <SummaryRow label="Network" value={network.name} />
          <SummaryRow label="Phone" value={phone} />
          <SummaryRow label="Amount" value={formatNaira(amountKobo)} />
          {error && <p className="form-error" role="alert">{error}</p>}
          <div className="modal__actions">
            <Button variant="secondary" onClick={() => setReviewing(false)} disabled={submitting}>Cancel</Button>
            <Button onClick={confirm} loading={submitting}>Confirm & pay</Button>
          </div>
        </Modal>
      )}
    </main>
  );
}
