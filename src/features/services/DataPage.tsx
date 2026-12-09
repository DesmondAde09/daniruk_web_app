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
import type { ServicePlan, Transaction } from '@/data/types';
import { getDataPlans, getNetworks, payBill } from '@/data/services';
import { useAsync } from '@/hooks/useAsync';
import { formatNaira } from '@/lib/format';
import { BillResult, ServiceGate } from './shared';
import { validNigerianPhone } from './validation';

export function DataPage() {
  return <ServiceGate serviceId="data"><DataContent /></ServiceGate>;
}

function DataContent() {
  const networks = useAsync(getNetworks);
  if (networks.loading && !networks.data) return <Loading label="Loading data options…" />;
  if (networks.error || !networks.data) {
    return <ErrorState title="Couldn't load data options" message={networks.error ?? 'Please try again.'} onRetry={networks.reload} />;
  }
  return <DataForm networks={networks.data} />;
}

function DataForm({ networks }: { networks: ServicePlan[] }) {
  const [networkId, setNetworkId] = useState(networks[0]?.id ?? '');
  const [planId, setPlanId] = useState('');
  const [phone, setPhone] = useState('');
  const [reviewing, setReviewing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [completed, setCompleted] = useState<Transaction | null>(null);
  const plans = useAsync(() => networkId ? getDataPlans(networkId) : Promise.resolve([]), networkId);
  const network = networks.find((entry) => entry.id === networkId);
  const plan = plans.data?.find((entry) => entry.id === planId);
  const priced = plan?.priceKobo != null && Number.isInteger(plan.priceKobo) && plan.priceKobo > 0;
  const phoneError = phone && !validNigerianPhone(phone) ? 'Enter a valid 11-digit Nigerian mobile number.' : null;

  const confirm = async () => {
    if (!network || !plan || !priced || plan.priceKobo == null) return;
    setSubmitting(true);
    setError(null);
    try {
      const result = await payBill({
        type: 'data',
        amountKobo: plan.priceKobo,
        meta: { network: network.id, plan: plan.id, phone },
      });
      setReviewing(false);
      setCompleted(result);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not submit this purchase.');
    } finally {
      setSubmitting(false);
    }
  };

  if (completed) return <main><BillResult transaction={completed} operation="Data purchase" /></main>;

  return (
    <main>
      <PageHeader eyebrow="Services" title="Buy data" description="Choose a live network plan. The server-provided price is used for payment." />
      <form className="card" onSubmit={(event) => { event.preventDefault(); setReviewing(true); }}>
        <SelectField
          label="Network"
          value={networkId}
          onChange={(event) => {
            setNetworkId(event.target.value);
            setPlanId('');
          }}
        >
          <option value="">Select a network</option>
          {networks.map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}
        </SelectField>
        <SelectField
          label="Data plan"
          value={planId}
          onChange={(event) => setPlanId(event.target.value)}
          hint={plans.loading ? 'Loading plans…' : plans.error ?? 'Only a plan with a server price can be purchased.'}
          error={plans.error ?? undefined}
        >
          <option value="">Select a plan</option>
          {(plans.data ?? []).map((entry) => (
            <option key={entry.id} value={entry.id}>
              {entry.name}{entry.priceKobo != null ? ` — ${formatNaira(entry.priceKobo)}` : ' — price unavailable'}
            </option>
          ))}
        </SelectField>
        <TextField
          label="Phone number"
          inputMode="tel"
          maxLength={11}
          value={phone}
          onChange={(event) => setPhone(event.target.value.replace(/\D/g, '').slice(0, 11))}
          error={phoneError ?? undefined}
        />
        {error && !reviewing && <p className="form-error" role="alert">{error}</p>}
        <Button type="submit" disabled={!network || !priced || !validNigerianPhone(phone)}>Review data purchase</Button>
      </form>
      {reviewing && network && plan && priced && plan.priceKobo != null && (
        <Modal title="Confirm data purchase" onClose={() => setReviewing(false)} closeDisabled={submitting}>
          <SummaryRow label="Network" value={network.name} />
          <SummaryRow label="Plan" value={plan.name} />
          <SummaryRow label="Phone" value={phone} />
          <SummaryRow label="Price" value={formatNaira(plan.priceKobo)} />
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
