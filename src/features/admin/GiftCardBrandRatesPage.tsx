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
  createAdminGiftCardBrand,
  deleteAdminGiftCardBrand,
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

interface BrandErrors extends RateErrors {
  name?: string;
  category?: string;
  min?: string;
  max?: string;
}

function BrandCreator({
  onClose,
  onSaved,
}: {
  onClose: () => void;
  onSaved: (brand: AdminGiftCardBrand) => void;
}) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [baseRate, setBaseRate] = useState('');
  const [markup, setMarkup] = useState('0.00');
  const [minUsd, setMinUsd] = useState('');
  const [maxUsd, setMaxUsd] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [reason, setReason] = useState('');
  const [errors, setErrors] = useState<BrandErrors>({});
  const [saving, setSaving] = useState(false);
  const parsedBase = /^\d+$/.test(baseRate) ? Number(baseRate) : Number.NaN;
  const parsedMin = /^\d+$/.test(minUsd) ? Number(minUsd) : Number.NaN;
  const parsedMax = /^\d+$/.test(maxUsd) ? Number(maxUsd) : Number.NaN;
  const preview = calculateGiftCardRate(parsedBase, markup);

  const save = async (event: FormEvent) => {
    event.preventDefault();
    const nextErrors: BrandErrors = {};
    if (!name.trim()) nextErrors.name = 'Enter the gift-card brand name.';
    if (name.length > 100) nextErrors.name = 'Keep the brand name to 100 characters or fewer.';
    if (!category.trim()) nextErrors.category = 'Enter a category.';
    if (category.length > 100) nextErrors.category = 'Keep the category to 100 characters or fewer.';
    if (!Number.isInteger(parsedBase) || parsedBase < 1 || parsedBase > 1_000_000) {
      nextErrors.base = 'Enter a whole Naira rate from 1 to 1,000,000.';
    }
    if (calculateGiftCardRate(1, markup) === null) {
      nextErrors.markup = 'Enter a percentage from 0 to 100 with at most two decimal places.';
    }
    if (!Number.isInteger(parsedMin) || parsedMin < 1 || parsedMin > 1_000_000) {
      nextErrors.min = 'Enter a whole USD amount from 1 to 1,000,000.';
    }
    if (!Number.isInteger(parsedMax) || parsedMax < 1 || parsedMax > 1_000_000) {
      nextErrors.max = 'Enter a whole USD amount from 1 to 1,000,000.';
    } else if (Number.isInteger(parsedMin) && parsedMax < parsedMin) {
      nextErrors.max = 'Maximum card value must be at least the minimum.';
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
      const created = await createAdminGiftCardBrand({
        name: name.trim(),
        category: category.trim(),
        baseRatePerDollar: parsedBase,
        markupPercentage: markup,
        minUsd: parsedMin,
        maxUsd: parsedMax,
        isActive,
        ...(trimmedReason ? { reason: trimmedReason } : {}),
      });
      onSaved(created);
    } catch (error) {
      setErrors({ form: error instanceof Error ? error.message : 'Something went wrong.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title="Add gift-card brand" onClose={onClose} closeDisabled={saving}>
      <form onSubmit={(event) => void save(event)} noValidate>
        <div className="form-grid form-grid--2">
          <TextField
            label="Brand name"
            value={name}
            error={errors.name}
            maxLength={100}
            placeholder="For example, Razer Gold"
            onChange={(event) => {
              setName(event.target.value);
              setErrors((current) => ({ ...current, name: undefined, form: undefined }));
            }}
          />
          <TextField
            label="Category"
            value={category}
            error={errors.category}
            maxLength={100}
            placeholder="For example, Gaming"
            onChange={(event) => {
              setCategory(event.target.value);
              setErrors((current) => ({ ...current, category: undefined, form: undefined }));
            }}
          />
        </div>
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
        <div className="form-grid form-grid--2">
          <TextField
            label="Minimum card value (USD)"
            inputMode="numeric"
            value={minUsd}
            error={errors.min}
            onChange={(event) => {
              setMinUsd(event.target.value);
              setErrors((current) => ({ ...current, min: undefined, form: undefined }));
            }}
          />
          <TextField
            label="Maximum card value (USD)"
            inputMode="numeric"
            value={maxUsd}
            error={errors.max}
            onChange={(event) => {
              setMaxUsd(event.target.value);
              setErrors((current) => ({ ...current, max: undefined, form: undefined }));
            }}
          />
        </div>
        <label className="admin-brand-active">
          <input type="checkbox" checked={isActive} onChange={(event) => setIsActive(event.target.checked)} />
          <span><strong>Active in customer catalogue</strong><small>Customers can select this brand for new quotes.</small></span>
        </label>
        <TextField
          label="Reason (optional)"
          value={reason}
          error={errors.reason}
          maxLength={500}
          placeholder="For example, new supplier"
          onChange={(event) => {
            setReason(event.target.value);
            setErrors((current) => ({ ...current, reason: undefined, form: undefined }));
          }}
        />
        <section className="admin-rate-preview" aria-label="New customer rate" aria-live="polite">
          <span>Customer rate</span>
          <strong>{preview === null ? 'Enter a valid rate' : formatRate(preview)}</strong>
          <p>The server generates the brand ID and applies this rate to new quotes.</p>
        </section>
        {errors.form && <p className="form-error" role="alert">{errors.form}</p>}
        <div className="modal__actions">
          <Button type="button" variant="ghost" disabled={saving} onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={saving}>Create brand</Button>
        </div>
      </form>
    </Modal>
  );
}

function BrandDeleteConfirmation({
  brand,
  onClose,
  onDeleted,
}: {
  brand: AdminGiftCardBrand;
  onClose: () => void;
  onDeleted: (brand: AdminGiftCardBrand) => void;
}) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const remove = async (event: FormEvent) => {
    event.preventDefault();
    setDeleting(true);
    setError(null);
    try {
      const trimmedReason = reason.trim();
      await deleteAdminGiftCardBrand(brand.id, trimmedReason || undefined);
      onDeleted(brand);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Something went wrong.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Modal title={`Delete ${brand.name}?`} onClose={onClose} closeDisabled={deleting}>
      <form onSubmit={(event) => void remove(event)}>
        <p className="admin-delete-warning">
          This removes the brand from the customer catalogue. Existing submissions, transactions, rate history, and audit records are preserved.
        </p>
        <TextField
          label="Reason (optional)"
          value={reason}
          maxLength={500}
          placeholder="For example, supplier no longer available"
          onChange={(event) => {
            setReason(event.target.value);
            setError(null);
          }}
        />
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="modal__actions">
          <Button type="button" variant="ghost" disabled={deleting} onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="danger" loading={deleting}>Delete brand</Button>
        </div>
      </form>
    </Modal>
  );
}

function BrandRates({ onNotice }: { onNotice: (message: string) => void }) {
  const state = useAsync(getAdminGiftCardBrands);
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<AdminGiftCardBrand | null>(null);
  const [deleting, setDeleting] = useState<AdminGiftCardBrand | null>(null);
  const addButton = <Button onClick={() => setCreating(true)}>Add gift-card brand</Button>;

  if (state.loading && !state.data) return <Loading label="Loading gift-card brands…" />;
  if (state.error || !state.data) {
    return (
      <ErrorState
        title="Couldn't load gift-card brands"
        message={state.error ?? 'Please try again.'}
        onRetry={state.reload}
      />
    );
  }

  return (
    <>
      {state.data.length === 0 ? (
        <EmptyState
          title="No gift-card brands"
          message="Add the first brand to make it available for customer quotes."
          action={addButton}
        />
      ) : (
        <>
          <div className="admin-brand-toolbar">{addButton}</div>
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
                <div className="admin-rate-card__actions">
                  <Button variant="secondary" full onClick={() => setEditing(brand)}>Edit {brand.name} rate</Button>
                  <Button variant="danger" aria-label={`Delete brand: ${brand.name}`} onClick={() => setDeleting(brand)}>Delete brand</Button>
                </div>
              </article>
            ))}
          </section>
        </>
      )}
      {creating && (
        <BrandCreator
          onClose={() => setCreating(false)}
          onSaved={(created) => {
            setCreating(false);
            onNotice(`${created.name} added.`);
            void state.reload();
          }}
        />
      )}
      {editing && (
        <RateEditor
          brand={editing}
          onClose={() => setEditing(null)}
          onSaved={(updated) => {
            setEditing(null);
            onNotice(`${updated.name} rate updated.`);
            void state.reload();
          }}
        />
      )}
      {deleting && (
        <BrandDeleteConfirmation
          brand={deleting}
          onClose={() => setDeleting(null)}
          onDeleted={(deleted) => {
            setDeleting(null);
            onNotice(`${deleted.name} deleted.`);
            void state.reload();
          }}
        />
      )}
    </>
  );
}

export function AdminGiftCardBrandRatesPage() {
  const [notice, setNotice] = useState<string | null>(null);

  return (
    <AdminGate>
      <main className="admin-page">
        <PageHeader
          eyebrow="Operations"
          title="Gift-card brands"
          description="Add brands, set customer rates and card limits, or remove brands from the customer catalogue."
        />
        <aside className="admin-rates-note">
          Base rates and markup are visible only to admins. Rate changes do not change existing submissions.
        </aside>
        {notice && <p className="admin-rate-success" role="status">{notice}</p>}
        <BrandRates onNotice={setNotice} />
      </main>
    </AdminGate>
  );
}
