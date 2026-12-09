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
import { getDiscos, payBill, verifyElectricityMeter } from '@/data/services';
import { getWallet } from '@/data/wallet';
import { useAsync } from '@/hooks/useAsync';
import { formatNaira, nairaToKobo } from '@/lib/format';
import { BillResult, ServiceGate } from './shared';
import { validNigerianPhone } from './validation';

export const MIN_ELECTRICITY_KOBO = 50_000;

type MeterType = 'prepaid' | 'postpaid';

export function ElectricityPage() {
  return <ServiceGate serviceId="electricity"><ElectricityContent /></ServiceGate>;
}

function ElectricityContent() {
  const request = useAsync(() => Promise.all([getDiscos(), getWallet()]));
  if (request.loading && !request.data) return <Loading label="Loading electricity options…" />;
  if (request.error || !request.data) {
    return <ErrorState title="Couldn't load electricity options" message={request.error ?? 'Please try again.'} onRetry={request.reload} />;
  }
  return <ElectricityForm discos={request.data[0]} wallet={request.data[1]} />;
}

function ElectricityForm({ discos, wallet }: { discos: ServicePlan[]; wallet: Wallet }) {
  const [discoId, setDiscoId] = useState(discos[0]?.id ?? '');
  const [meterNumber, setMeterNumber] = useState('');
  const [meterType, setMeterType] = useState<MeterType>('prepaid');
  const [phone, setPhone] = useState('');
  const [amount, setAmount] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [completed, setCompleted] = useState<Transaction | null>(null);
  const disco = discos.find((entry) => entry.id === discoId);
  const amountKobo = nairaToKobo(amount);
  const meterError = meterNumber && !/^\d{6,13}$/.test(meterNumber) ? 'Meter number must be 6 to 13 digits.' : null;
  const phoneError = phone && !validNigerianPhone(phone) ? 'Enter a valid 11-digit Nigerian mobile number.' : null;
  const amountError = !amount
    ? null
    : amountKobo == null
      ? 'Enter a valid amount with at most two decimal places.'
      : amountKobo < MIN_ELECTRICITY_KOBO
        ? 'Minimum electricity payment is ₦500.'
        : amountKobo > wallet.ngn.balanceKobo
          ? 'Amount exceeds your wallet balance.'
          : null;
  const valid = Boolean(
    disco && /^\d{6,13}$/.test(meterNumber) && validNigerianPhone(phone)
    && amountKobo != null && amountError == null,
  );

  const clearVerification = () => {
    setCustomerName('');
    setError(null);
  };

  const verify = async () => {
    if (!disco || !valid) return;
    setVerifying(true);
    setError(null);
    try {
      const name = await verifyElectricityMeter({ discoId: disco.id, meterNumber, meterType });
      setCustomerName(name);
      setReviewing(true);
    } catch (caught) {
      setCustomerName('');
      setError(caught instanceof Error ? caught.message : 'Could not verify this meter.');
    } finally {
      setVerifying(false);
    }
  };

  const confirm = async () => {
    if (!disco || amountKobo == null || !customerName) return;
    setSubmitting(true);
    setError(null);
    try {
      const result = await payBill({
        type: 'electricity',
        amountKobo,
        meta: { disco: disco.id, meterNumber, meterType, customerName, phone },
      });
      setReviewing(false);
      setCompleted(result);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not submit this payment.');
    } finally {
      setSubmitting(false);
    }
  };

  if (completed) return <main><BillResult transaction={completed} operation="Electricity payment" /></main>;

  return (
    <main>
      <PageHeader eyebrow="Services" title="Pay electricity" description={`Wallet balance: ${formatNaira(wallet.ngn.balanceKobo)}`} />
      <form className="card" onSubmit={(event) => { event.preventDefault(); void verify(); }}>
        <SelectField label="Disco" value={discoId} onChange={(event) => { setDiscoId(event.target.value); clearVerification(); }}>
          <option value="">Select a disco</option>
          {discos.map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}
        </SelectField>
        <TextField
          label="Meter number"
          inputMode="numeric"
          maxLength={13}
          value={meterNumber}
          onChange={(event) => { setMeterNumber(event.target.value.replace(/\D/g, '').slice(0, 13)); clearVerification(); }}
          error={meterError ?? undefined}
        />
        <SelectField label="Meter type" value={meterType} onChange={(event) => { setMeterType(event.target.value as MeterType); clearVerification(); }}>
          <option value="prepaid">Prepaid</option>
          <option value="postpaid">Postpaid</option>
        </SelectField>
        <TextField
          label="Recipient phone number"
          inputMode="tel"
          maxLength={11}
          value={phone}
          onChange={(event) => setPhone(event.target.value.replace(/\D/g, '').slice(0, 11))}
          error={phoneError ?? undefined}
        />
        <TextField
          label="Electricity amount (NGN)"
          inputMode="decimal"
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
          error={amountError ?? undefined}
          hint={`Minimum ${formatNaira(MIN_ELECTRICITY_KOBO, false)}; cannot exceed your balance.`}
        />
        {error && !reviewing && <p className="form-error" role="alert">{error}</p>}
        <Button type="submit" loading={verifying} disabled={!valid}>Verify meter & review</Button>
      </form>
      {reviewing && disco && amountKobo != null && customerName && (
        <Modal title="Confirm electricity payment" onClose={() => setReviewing(false)} closeDisabled={submitting}>
          <SummaryRow label="Disco" value={disco.name} />
          <SummaryRow label="Meter number" value={meterNumber} />
          <SummaryRow label="Customer name" value={customerName} />
          <SummaryRow label="Meter type" value={meterType === 'prepaid' ? 'Prepaid' : 'Postpaid'} />
          <SummaryRow label="Recipient phone" value={phone} />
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
