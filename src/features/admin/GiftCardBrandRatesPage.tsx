import { useState, type FormEvent } from 'react';
import {
  Button,
  EmptyState,
  ErrorState,
  Loading,
  Modal,
  PageHeader,
  SummaryRow,
  TextField,
} from '@/components/ui';
import {
  calculateGiftCardRate,
  getAdminGiftCardBrands,
  updateAdminGiftCardBrandRate,
  type AdminGiftCardBrand,
} from '@/data/admin';
import { useAsync } from '@/hooks/useAsync';
import { AdminGate } from './AdminGate';

const rateFormatter = new Intl.NumberFormat('en-NG', {
  style: 'currency',
  currency: 'NGN',
  maximumFractionDigits: 0,
});

function formatRate(rate: number): string {
  return `${rateFormatter.format(rate)}/$`;
}

interface RateErrors {
  base?: string;
  markup?: string;
  reason?: string;
  form?: string;
}

function RateEditor({
  brand,
  onClose,
  onSaved,
}: {
  brand: AdminGiftCardBrand;
  onClose: () => void;
  onSaved: (brand: AdminGiftCardBrand) => void;
}) {
  const [baseRate, setBaseRate] = useState(String(brand.baseRatePerDollar));
  const [markup, setMarkup] = useState(brand.markupPercentage);
  const [reason, setReason] = useState('');
  const [errors, setErrors] = useState<RateErrors>({});
  const [saving, setSaving] = useState(false);
  const parsedBase = /^\d+$/.test(baseRate) ? Number(baseRate) : Number.NaN;
  const preview = calculateGiftCardRate(parsedBase, markup);

  const save = async (event: FormEvent) => {
    event.preventDefault();
    const nextErrors: RateErrors = {};
    if (!Number.isInteger(parsedBase) || parsedBase < 1 || parsedBase > 1_000_000) {
      nextErrors.base = 'Enter a whole Naira rate from 1 to 1,000,000.';
    }
    if (calculateGiftCardRate(1, markup) === null) {
      nextErrors.markup = 'Enter a percentage from 0 to 100 with at most two decimal places.';
    }
    if (reason.length > 500) nextErrors.reason = 'Keep the reason to 500 characters or fewer.';
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setSaving(true);
    setErrors({});
    try {
      const trimmedReason = reason.trim();
      const updated = await updateAdminGiftCardBrandRate(brand.id, {
        baseRatePerDollar: parsedBase,
        markupPercentage: markup,
        ...(trimmedReason ? { reason: trimmedReason } : {}),
      });
      onSaved(updated);
    } catch (error) {
      setErrors({ form: error instanceof Error ? error.message : 'Something went wrong.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title={`Update ${brand.name} rate`} onClose={onClose} closeDisabled={saving}>
      <form onSubmit={(event) => void save(event)} noValidate>
        <TextField
          label="Base rate (NGN per USD)"
          inputMode="numeric"
          value={baseRate}
          error={errors.base}
          hint="Whole Naira amount before markup."
          onChange={(event) => {
            setBaseRate(event.target.value);
            setErrors((current) => ({ ...current, base: undefined, form: undefined }));
          }}
        />
        <TextField
          label="Markup percentage"
          inputMode="decimal"
          value={markup}
          error={errors.markup}
          hint="From 0 to 100, with up to two decimal places."
          onChange={(event) => {
            setMarkup(event.target.value);
            setErrors((current) => ({ ...current, markup: undefined, form: undefined }));
          }}
        />
        <TextField
          label="Reason (optional)"
          value={reason}
          error={errors.reason}
          maxLength={500}
          placeholder="For example, weekly rate review"
          onChange={(event) => {
            setReason(event.target.value);
            setErrors((current) => ({ ...current, reason: undefined, form: undefined }));
          }}
        />
        <section className="admin-rate-preview" aria-label="New customer rate" aria-live="polite">
          <span>New customer rate</span>
          <strong>{preview === null ? 'Enter a valid rate' : formatRate(preview)}</strong>
          <p>This applies to new quotes. Existing submissions keep their frozen payout.</p>
        </section>
        {errors.form && <p className="form-error" role="alert">{errors.form}</p>}
        <div className="modal__actions">
          <Button type="button" variant="ghost" disabled={saving} onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={saving}>Save rate</Button>
        </div>
      </form>
    </Modal>
  );
}

function BrandRates({ onUpdated }: { onUpdated: (name: string) => void }) {
  const state = useAsync(getAdminGiftCardBrands);
  const [editing, setEditing] = useState<AdminGiftCardBrand | null>(null);

  if (state.loading && !state.data) return <Loading label="Loading gift-card rates…" />;
  if (state.error || !state.data) {
    return (
      <ErrorState
        title="Couldn't load gift-card rates"
        message={state.error ?? 'Please try again.'}
        onRetry={state.reload}
      />
    );
  }
  if (state.data.length === 0) {
    return <EmptyState title="No gift-card brands" message="Brands will appear here when they are configured." />;
  }

  return (
    <>
      <section className="admin-rate-grid" aria-label="Gift-card brand rates">
        {state.data.map((brand) => (
          <article className="card admin-rate-card" key={brand.id} aria-label={brand.name}>
            <header className="admin-rate-card__header">
              <div><h2>{brand.name}</h2><p>{brand.category}</p></div>
              <span className={`admin-brand-status ${brand.isActive ? 'admin-brand-status--active' : ''}`}>
                {brand.isActive ? 'Active' : 'Inactive'}
              </span>
            </header>
            <SummaryRow label="Base rate" value={formatRate(brand.baseRatePerDollar)} />
            <SummaryRow label="Markup" value={`${brand.markupPercentage}%`} />
            <SummaryRow label="Customer rate" value={<span className="admin-rate-card__customer">{formatRate(brand.ratePerDollar)}</span>} />
            <SummaryRow label="Accepted value" value={`$${brand.minUsd} – $${brand.maxUsd}`} />
            <Button variant="secondary" full onClick={() => setEditing(brand)}>Edit {brand.name} rate</Button>
          </article>
        ))}
      </section>
      {editing && (
        <RateEditor
          brand={editing}
          onClose={() => setEditing(null)}
          onSaved={(updated) => {
            state.setData(state.data?.map((brand) => brand.id === updated.id ? updated : brand) ?? null);
            setEditing(null);
            onUpdated(updated.name);
          }}
        />
      )}
    </>
  );
}

export function AdminGiftCardBrandRatesPage() {
  const [updatedName, setUpdatedName] = useState<string | null>(null);

  return (
    <AdminGate>
      <main className="admin-page">
        <PageHeader
          eyebrow="Operations"
          title="Gift-card rates"
          description="Set the base Naira rate and markup used for each brand's new customer quotes."
        />
        <aside className="admin-rates-note">
          Base rates and markup are visible only to admins. Saving a rate does not change existing submissions.
        </aside>
        {updatedName && <p className="admin-rate-success" role="status">{updatedName} rate updated.</p>}
        <BrandRates onUpdated={setUpdatedName} />
      </main>
    </AdminGate>
  );
}
