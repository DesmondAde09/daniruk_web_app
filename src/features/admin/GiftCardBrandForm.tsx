import { useState, type FormEvent } from 'react';
import { Button, Modal, SelectField, TextField } from '@/components/ui';
import { GiftCardLogo } from '@/components/GiftCardLogo';
import {
  calculateGiftCardRate,
  createAdminGiftCardBrand,
  updateAdminGiftCardBrand,
  updateAdminGiftCardBrandRate,
  type AdminGiftCardBrand,
  type AdminGiftCardRateInput,
  type UpdateAdminGiftCardBrandInput,
} from '@/data/admin';
import type { GiftCardCategory, GiftCardRegion } from '@/data/types';

const rateFormatter = new Intl.NumberFormat('en-NG', {
  style: 'currency',
  currency: 'NGN',
  maximumFractionDigits: 0,
});

const commonCurrencies = ['USD', 'CAD', 'GBP', 'EUR', 'AUD'];

interface FormErrors {
  name?: string;
  category?: string;
  base?: string;
  markup?: string;
  selling?: string;
  min?: string;
  max?: string;
  image?: string;
  countries?: string;
  currencies?: string;
  sortOrder?: string;
  reason?: string;
  form?: string;
}

function wholeNumber(value: string): number {
  return /^\d+$/.test(value) ? Number(value) : Number.NaN;
}

function sameStrings(first: string[], second: string[]): boolean {
  return [...first].sort().join(',') === [...second].sort().join(',');
}

function validImageUrl(value: string): boolean {
  if (!value) return true;
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
}

export function GiftCardBrandForm({
  brand,
  categories,
  regions,
  onClose,
  onSaved,
}: {
  brand?: AdminGiftCardBrand;
  categories: GiftCardCategory[];
  regions: GiftCardRegion[];
  onClose: () => void;
  onSaved: (brand: AdminGiftCardBrand) => void;
}) {
  const [name, setName] = useState(brand?.name ?? '');
  const [category, setCategory] = useState(brand?.categoryId ?? brand?.category ?? '');
  const [baseRate, setBaseRate] = useState(brand ? String(brand.baseRatePerDollar) : '');
  const [markup, setMarkup] = useState(brand?.markupPercentage ?? '0.00');
  const [sellingRate, setSellingRate] = useState(brand?.sellingRatePerDollar?.toString() ?? '');
  const [minUsd, setMinUsd] = useState(brand ? String(brand.minUsd) : '');
  const [maxUsd, setMaxUsd] = useState(brand ? String(brand.maxUsd) : '');
  const [imageUrl, setImageUrl] = useState(brand?.imageUrl ?? '');
  const [countryIds, setCountryIds] = useState<string[]>(brand?.countries.map((country) => country.id) ?? []);
  const [currencies, setCurrencies] = useState<string[]>(brand?.currencies ?? ['USD']);
  const [availableCurrencies, setAvailableCurrencies] = useState(() => Array.from(new Set([
    ...commonCurrencies,
    ...(brand?.currencies ?? []),
  ])));
  const [customCurrency, setCustomCurrency] = useState('');
  const [isActive, setIsActive] = useState(brand?.isActive ?? true);
  const [isTradingEnabled, setIsTradingEnabled] = useState(brand?.isTradingEnabled ?? true);
  const [isFeatured, setIsFeatured] = useState(brand?.isFeatured ?? false);
  const [featuredSortOrder, setFeaturedSortOrder] = useState(String(brand?.featuredSortOrder ?? 0));
  const [reason, setReason] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});
  const [saving, setSaving] = useState(false);
  const parsedBase = wholeNumber(baseRate);
  const parsedSelling = sellingRate ? wholeNumber(sellingRate) : null;
  const parsedMin = wholeNumber(minUsd);
  const parsedMax = wholeNumber(maxUsd);
  const parsedSortOrder = wholeNumber(featuredSortOrder);
  const preview = calculateGiftCardRate(parsedBase, markup);

  const clearError = (field: keyof FormErrors) => {
    setErrors((current) => ({ ...current, [field]: undefined, form: undefined }));
  };

  const toggleCurrency = (currency: string) => {
    setCurrencies((current) => current.includes(currency)
      ? current.filter((item) => item !== currency)
      : [...current, currency]);
    clearError('currencies');
  };

  const addCurrency = () => {
    const currency = customCurrency.trim().toUpperCase();
    if (!/^[A-Z]{3}$/.test(currency)) {
      setErrors((current) => ({ ...current, currencies: 'Currency codes contain exactly three letters.' }));
      return;
    }
    setAvailableCurrencies((current) => Array.from(new Set([...current, currency])));
    setCurrencies((current) => Array.from(new Set([...current, currency])));
    setCustomCurrency('');
    clearError('currencies');
  };

  const save = async (event: FormEvent) => {
    event.preventDefault();
    const nextErrors: FormErrors = {};
    if (!name.trim()) nextErrors.name = 'Enter the gift-card brand name.';
    else if (name.trim().length > 100) nextErrors.name = 'Keep the brand name to 100 characters or fewer.';
    if (!category.trim()) nextErrors.category = brand ? 'Select a category.' : 'Enter a category.';
    else if (category.trim().length > 100) nextErrors.category = 'Keep the category to 100 characters or fewer.';
    if (!Number.isInteger(parsedBase) || parsedBase < 1 || parsedBase > 1_000_000) {
      nextErrors.base = 'Enter a whole Naira rate from 1 to 1,000,000.';
    }
    if (calculateGiftCardRate(1, markup) === null) {
      nextErrors.markup = 'Enter a percentage from 0 to 100 with at most two decimal places.';
    }
    if (isActive && parsedBase === 1) {
      nextErrors.base = 'Replace the placeholder rate before activating this brand.';
    }
    if (parsedSelling !== null && (!Number.isInteger(parsedSelling) || parsedSelling < 1 || parsedSelling > 1_000_000)) {
      nextErrors.selling = 'Enter a whole Naira rate from 1 to 1,000,000, or leave it blank.';
    }
    if (!Number.isInteger(parsedMin) || parsedMin < 1 || parsedMin > 1_000_000) {
      nextErrors.min = 'Enter a whole USD amount from 1 to 1,000,000.';
    }
    if (!Number.isInteger(parsedMax) || parsedMax < 1 || parsedMax > 1_000_000) {
      nextErrors.max = 'Enter a whole USD amount from 1 to 1,000,000.';
    } else if (Number.isInteger(parsedMin) && parsedMax < parsedMin) {
      nextErrors.max = 'Maximum card value must be at least the minimum.';
    }
    if (imageUrl.trim().length > 2048 || !validImageUrl(imageUrl.trim())) {
      nextErrors.image = 'Use a valid HTTPS image URL, or leave it blank for initials.';
    }
    if (currencies.length === 0) nextErrors.currencies = 'Select at least one supported currency.';
    if (!Number.isInteger(parsedSortOrder) || parsedSortOrder < 0 || parsedSortOrder > 100_000) {
      nextErrors.sortOrder = 'Enter a whole number from 0 to 100,000.';
    }
    if (reason.length > 500) nextErrors.reason = 'Keep the reason to 500 characters or fewer.';
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const trimmedReason = reason.trim();
    const normalizedImageUrl = imageUrl.trim() || null;
    const payload: UpdateAdminGiftCardBrandInput = {};
    let rateInput: AdminGiftCardRateInput | null = null;
    let hasSettingsChanges = false;
    if (brand) {
      if (parsedBase !== brand.baseRatePerDollar || markup !== brand.markupPercentage) {
        rateInput = {
          baseRatePerDollar: parsedBase,
          markupPercentage: markup,
          ...(trimmedReason ? { reason: trimmedReason } : {}),
        };
      }
      if (name.trim() !== brand.name) payload.name = name.trim();
      if (category !== brand.categoryId) payload.categoryId = category;
      if (parsedSelling !== brand.sellingRatePerDollar) payload.sellingRatePerDollar = parsedSelling;
      if (parsedMin !== brand.minUsd) payload.minUsd = parsedMin;
      if (parsedMax !== brand.maxUsd) payload.maxUsd = parsedMax;
      if (normalizedImageUrl !== brand.imageUrl) payload.imageUrl = normalizedImageUrl;
      if (isActive !== brand.isActive) payload.isActive = isActive;
      if (isTradingEnabled !== brand.isTradingEnabled) payload.isTradingEnabled = isTradingEnabled;
      if (isFeatured !== brand.isFeatured) payload.isFeatured = isFeatured;
      if (parsedSortOrder !== brand.featuredSortOrder) payload.featuredSortOrder = parsedSortOrder;
      if (!sameStrings(countryIds, brand.countries.map((country) => country.id))) payload.countryIds = countryIds;
      if (!sameStrings(currencies, brand.currencies)) payload.currencies = currencies;
      hasSettingsChanges = Object.keys(payload).length > 0;
      if (!rateInput && !hasSettingsChanges) {
        setErrors({ form: 'Change at least one field before saving.' });
        return;
      }
      if (trimmedReason && hasSettingsChanges) payload.reason = trimmedReason;
    }

    setSaving(true);
    setErrors({});
    try {
      let saved: AdminGiftCardBrand;
      if (brand) {
        saved = brand;
        if (rateInput) saved = await updateAdminGiftCardBrandRate(brand.id, rateInput);
        if (hasSettingsChanges) saved = await updateAdminGiftCardBrand(brand.id, payload);
      } else {
        saved = await createAdminGiftCardBrand({
          name: name.trim(),
          category: category.trim(),
          baseRatePerDollar: parsedBase,
          markupPercentage: markup,
          sellingRatePerDollar: parsedSelling,
          minUsd: parsedMin,
          maxUsd: parsedMax,
          imageUrl: normalizedImageUrl,
          isActive,
          isTradingEnabled,
          isFeatured,
          featuredSortOrder: parsedSortOrder,
          countryIds,
          currencies,
          ...(trimmedReason ? { reason: trimmedReason } : {}),
        });
      }
      onSaved(saved);
    } catch (error) {
      setErrors({ form: error instanceof Error ? error.message : 'Something went wrong.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title={brand ? `Edit ${brand.name}` : 'Add gift-card brand'} onClose={onClose} closeDisabled={saving}>
      <form className="admin-brand-form" onSubmit={(event) => void save(event)} noValidate>
        <div className="admin-brand-form__identity">
          <GiftCardLogo brand={{ name: name || 'Gift card', imageUrl: validImageUrl(imageUrl) ? imageUrl || null : null, imageFallback: brand?.imageFallback ?? 'GC' }} />
          <div><strong>{name || 'New gift-card brand'}</strong><span>Use the provider logo or a custom HTTPS image.</span></div>
        </div>
        <div className="form-grid form-grid--2">
          <TextField label="Brand name" value={name} error={errors.name} maxLength={100} placeholder="For example, Razer Gold" onChange={(event) => { setName(event.target.value); clearError('name'); }} />
          {brand ? (
            <SelectField label="Category" value={category} error={errors.category} onChange={(event) => { setCategory(event.target.value); clearError('category'); }}>
              <option value="">Select a category</option>
              {categories.map((item) => <option value={item.id} key={item.id}>{item.name}{item.isActive ? '' : ' (inactive)'}</option>)}
            </SelectField>
          ) : (
            <TextField label="Category" value={category} error={errors.category} maxLength={100} placeholder="For example, Gaming" onChange={(event) => { setCategory(event.target.value); clearError('category'); }} />
          )}
        </div>
        <TextField label="Logo URL (optional)" type="url" value={imageUrl} error={errors.image} maxLength={2048} placeholder="https://images.example.com/brand.png" hint="Leave blank to display the brand initials." onChange={(event) => { setImageUrl(event.target.value); clearError('image'); }} />
        {brand?.imageUrl && (
          <button className="admin-text-button" type="button" onClick={() => { setImageUrl(''); clearError('image'); }}>Remove custom logo and use initials</button>
        )}

        <fieldset className="admin-form-section">
          <legend>Pricing and limits</legend>
          <div className="form-grid form-grid--2">
            <TextField label="Base buying rate (NGN per USD)" inputMode="numeric" value={baseRate} error={errors.base} hint="Before markup." onChange={(event) => { setBaseRate(event.target.value); clearError('base'); }} />
            <TextField label="Markup percentage" inputMode="decimal" value={markup} error={errors.markup} hint="0–100, up to two decimals." onChange={(event) => { setMarkup(event.target.value); clearError('markup'); }} />
          </div>
          <TextField label="Selling rate (NGN per USD, optional)" inputMode="numeric" value={sellingRate} error={errors.selling} hint="Leave blank when this brand is not sold to customers." onChange={(event) => { setSellingRate(event.target.value); clearError('selling'); }} />
          <div className="form-grid form-grid--2">
            <TextField label="Minimum card value (USD)" inputMode="numeric" value={minUsd} error={errors.min} onChange={(event) => { setMinUsd(event.target.value); clearError('min'); }} />
            <TextField label="Maximum card value (USD)" inputMode="numeric" value={maxUsd} error={errors.max} onChange={(event) => { setMaxUsd(event.target.value); clearError('max'); }} />
          </div>
          <section className="admin-rate-preview" aria-label="New customer rate" aria-live="polite">
            <span>Customer buying rate</span>
            <strong>{preview === null ? 'Enter a valid rate' : `${rateFormatter.format(preview)}/$`}</strong>
            <p>New quotes use this rate. Existing submissions keep their frozen payout.</p>
          </section>
        </fieldset>

        <fieldset className="admin-form-section">
          <legend>Availability</legend>
          <label className="admin-brand-active"><input type="checkbox" checked={isActive} onChange={(event) => setIsActive(event.target.checked)} /><span><strong>Active in customer catalog</strong><small>Inactive brands are hidden from customers.</small></span></label>
          <label className="admin-brand-active"><input type="checkbox" checked={isTradingEnabled} onChange={(event) => setIsTradingEnabled(event.target.checked)} /><span><strong>Trading enabled</strong><small>Quotes also require an active category and country.</small></span></label>
          <span className="admin-field-label">Supported countries</span>
          {regions.length ? (
            <div className="admin-check-grid">
              {regions.map((region) => (
                <label className="admin-check-pill" key={region.id}>
                  <input type="checkbox" checked={countryIds.includes(region.id)} onChange={() => { setCountryIds((current) => current.includes(region.id) ? current.filter((id) => id !== region.id) : [...current, region.id]); clearError('countries'); }} />
                  <span>{region.name}{region.isActive ? '' : ' (inactive)'}</span>
                </label>
              ))}
            </div>
          ) : <p className="admin-form-hint">Import the provider catalog to add supported countries.</p>}
          <span className="admin-field-label">Supported currencies</span>
          <div className="admin-check-grid admin-check-grid--currencies">
            {availableCurrencies.map((currency) => (
              <label className="admin-check-pill" key={currency}><input type="checkbox" checked={currencies.includes(currency)} onChange={() => toggleCurrency(currency)} /><span>{currency}</span></label>
            ))}
          </div>
          <div className="admin-currency-adder">
            <TextField label="Add currency code" value={customCurrency} maxLength={3} placeholder="e.g. NZD" error={errors.currencies} onChange={(event) => { setCustomCurrency(event.target.value.toUpperCase()); clearError('currencies'); }} />
            <Button type="button" variant="secondary" onClick={addCurrency}>Add currency</Button>
          </div>
        </fieldset>

        <fieldset className="admin-form-section">
          <legend>Homepage placement</legend>
          <label className="admin-brand-active"><input type="checkbox" checked={isFeatured} onChange={(event) => setIsFeatured(event.target.checked)} /><span><strong>Feature on the customer dashboard</strong><small>Up to 12 active featured brands appear in sort order.</small></span></label>
          <TextField label="Featured sort order" inputMode="numeric" value={featuredSortOrder} error={errors.sortOrder} hint="Lower numbers appear first." onChange={(event) => { setFeaturedSortOrder(event.target.value); clearError('sortOrder'); }} />
        </fieldset>

        {brand?.disclaimer && <section className="admin-provider-disclaimer"><strong>Provider disclaimer</strong><p>{brand.disclaimer}</p></section>}
        {brand?.providerBrandCode && (
          <details className="admin-provider-details">
            <summary>Provider metadata</summary>
            <dl>
              <div><dt>Brand code</dt><dd>{brand.providerBrandCode}</dd></div>
              <div><dt>Provider currency</dt><dd>{brand.providerCurrency ?? 'Not supplied'}</dd></div>
              <div><dt>Pricing</dt><dd>{brand.variablePrice ? 'Variable' : 'Fixed denominations'}</dd></div>
              <div><dt>Last synced</dt><dd>{brand.lastSyncedAt ? new Date(brand.lastSyncedAt).toLocaleString('en-NG') : 'Not synced'}</dd></div>
            </dl>
          </details>
        )}
        <TextField label="Reason (optional)" value={reason} error={errors.reason} maxLength={500} placeholder="For example, weekly catalog review" onChange={(event) => { setReason(event.target.value); clearError('reason'); }} />
        {errors.form && <p className="form-error" role="alert">{errors.form}</p>}
        <div className="modal__actions">
          <Button type="button" variant="ghost" disabled={saving} onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={saving}>{brand ? 'Save changes' : 'Create brand'}</Button>
        </div>
      </form>
    </Modal>
  );
}
