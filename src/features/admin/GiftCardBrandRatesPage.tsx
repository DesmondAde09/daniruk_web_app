import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Download, Plus, RefreshCw, Search } from 'lucide-react';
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
import { GiftCardLogo } from '@/components/GiftCardLogo';
import {
  deleteAdminGiftCardBrand,
  getAdminGiftCardCatalog,
  getAdminGiftCardCatalogImport,
  getAdminGiftCardCategories,
  getAdminGiftCardRegions,
  importAdminGiftCardCatalog,
  updateAdminGiftCardBrand,
  updateAdminGiftCardCategory,
  updateAdminGiftCardRegion,
  type AdminGiftCardBrand,
  type AdminGiftCardCatalogFilters,
  type GiftCardCatalogImport,
  type UpdateAdminGiftCardBrandInput,
} from '@/data/admin';
import type { GiftCardCategory, GiftCardRegion } from '@/data/types';
import { useAsync } from '@/hooks/useAsync';
import { AdminGate } from './AdminGate';
import { GiftCardBrandForm } from './GiftCardBrandForm';

const rateFormatter = new Intl.NumberFormat('en-NG', {
  style: 'currency',
  currency: 'NGN',
  maximumFractionDigits: 0,
});

function formatRate(rate: number | null): string {
  return rate === null ? 'Not set' : `${rateFormatter.format(rate)}/$`;
}

async function loadMetadata() {
  const [categories, regions] = await Promise.all([
    getAdminGiftCardCategories(),
    getAdminGiftCardRegions(),
  ]);
  return { categories, regions };
}

function CatalogImport({ onCompleted }: { onCompleted: () => Promise<void> }) {
  const [currentImport, setCurrentImport] = useState<GiftCardCatalogImport | null>(null);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const active = currentImport?.status === 'pending' || currentImport?.status === 'running';
  const completed = currentImport?.status === 'completed' || currentImport?.status === 'successful';

  useEffect(() => {
    if (!currentImport) return;
    if (currentImport.status === 'completed' || currentImport.status === 'successful') {
      void onCompleted();
      return;
    }
    if (currentImport.status === 'failed') return;
    const timeout = window.setTimeout(() => {
      getAdminGiftCardCatalogImport(currentImport.id)
        .then(setCurrentImport)
        .catch((caught) => setError(caught instanceof Error ? caught.message : 'Import status could not be loaded.'));
    }, 2500);
    return () => window.clearTimeout(timeout);
  }, [currentImport, onCompleted]);

  const start = async () => {
    setStarting(true);
    setError(null);
    try {
      setCurrentImport(await importAdminGiftCardCatalog());
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Catalog import could not be started.');
    } finally {
      setStarting(false);
    }
  };

  return (
    <section className="admin-import" aria-labelledby="catalog-import-heading">
      <div className="admin-import__copy">
        <span className="admin-import__icon"><Download size={21} aria-hidden="true" /></span>
        <div>
          <h2 id="catalog-import-heading">Provider catalog</h2>
          <p>Import predefined categories, brands, logos, denominations, countries, and currencies. Your existing admin settings are preserved.</p>
        </div>
      </div>
      <Button variant="secondary" loading={starting} disabled={active} onClick={() => void start()}>
        <RefreshCw size={16} aria-hidden="true" />
        {active ? 'Import in progress' : currentImport ? 'Import again' : 'Import gift cards'}
      </Button>
      {currentImport && (
        <div className={`admin-import__status admin-import__status--${currentImport.status}`} role="status">
          <strong>{completed ? 'Import completed' : currentImport.status === 'failed' ? 'Import failed' : 'Importing provider catalog…'}</strong>
          <span>{currentImport.totalBrands ?? '—'} brands found · {currentImport.createdBrands ?? '—'} added · {currentImport.updatedBrands ?? '—'} updated · {currentImport.skippedBrands ?? '—'} skipped</span>
          <small>{currentImport.categoriesCount ?? '—'} categories · {currentImport.regionsCount ?? '—'} countries. New imports stay inactive until you review pricing and availability.</small>
          {currentImport.errorMessage && <span className="form-error">{currentImport.errorMessage}</span>}
        </div>
      )}
      {error && <p className="form-error" role="alert">{error} <button className="admin-text-button" onClick={() => setError(null)}>Dismiss</button></p>}
    </section>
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
        <p className="admin-delete-warning">This removes the brand from the customer catalog. Existing submissions, transactions, rate history, and audit records are preserved.</p>
        <TextField label="Reason (optional)" value={reason} maxLength={500} placeholder="For example, supplier no longer available" onChange={(event) => { setReason(event.target.value); setError(null); }} />
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="modal__actions">
          <Button type="button" variant="ghost" disabled={deleting} onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="danger" loading={deleting}>Delete brand</Button>
        </div>
      </form>
    </Modal>
  );
}

type ActivationTarget =
  | { kind: 'category'; item: GiftCardCategory }
  | { kind: 'region'; item: GiftCardRegion };

function ActivationEditor({ target, onClose, onSaved }: { target: ActivationTarget; onClose: () => void; onSaved: () => void }) {
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const nextActive = !target.item.isActive;
  const label = target.kind === 'category' ? 'category' : 'country';

  const save = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const trimmedReason = reason.trim();
      if (target.kind === 'category') await updateAdminGiftCardCategory(target.item.id, nextActive, trimmedReason || undefined);
      else await updateAdminGiftCardRegion(target.item.id, nextActive, trimmedReason || undefined);
      onSaved();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Something went wrong.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title={`${nextActive ? 'Activate' : 'Deactivate'} ${target.item.name}?`} onClose={onClose} closeDisabled={saving}>
      <form onSubmit={(event) => void save(event)}>
        <p className="admin-activation-impact">
          {target.kind === 'category'
            ? nextActive ? 'Its active brands can reappear in the customer catalog. Individual brand settings remain unchanged.' : 'The entire category will be hidden from customers, including its featured brands.'
            : nextActive ? 'Brands mapped to this country can become eligible for trading again.' : 'This country will be removed from public availability. Brands without another active country cannot be traded.'}
        </p>
        <TextField label={`Reason for ${label} change (optional)`} value={reason} maxLength={500} onChange={(event) => setReason(event.target.value)} />
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="modal__actions">
          <Button type="button" variant="ghost" disabled={saving} onClick={onClose}>Cancel</Button>
          <Button type="submit" variant={nextActive ? 'primary' : 'danger'} loading={saving}>{nextActive ? 'Activate' : 'Deactivate'} {label}</Button>
        </div>
      </form>
    </Modal>
  );
}

export function AdminGiftCardBrandRatesPage() {
  const [filters, setFilters] = useState<AdminGiftCardCatalogFilters>({ page: 1, perPage: 100 });
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState<'brands' | 'categories' | 'regions'>('brands');
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<AdminGiftCardBrand | null>(null);
  const [deleting, setDeleting] = useState<AdminGiftCardBrand | null>(null);
  const [activation, setActivation] = useState<ActivationTarget | null>(null);
  const [busyBrand, setBusyBrand] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const catalog = useAsync(() => getAdminGiftCardCatalog(filters), JSON.stringify(filters));
  const metadata = useAsync(loadMetadata);
  const filterKey = JSON.stringify(filters);

  const reloadCatalog = catalog.reload;
  const reloadMetadata = metadata.reload;
  const reloadAll = useCallback(async () => {
    await Promise.all([reloadCatalog(), reloadMetadata()]);
  }, [reloadCatalog, reloadMetadata]);

  const updateFilter = (next: Partial<AdminGiftCardCatalogFilters>) => {
    setFilters((current) => ({ ...current, ...next, page: next.page ?? 1 }));
  };

  const quickUpdate = async (brand: AdminGiftCardBrand, input: UpdateAdminGiftCardBrandInput, message: string) => {
    if (input.isActive === true && brand.baseRatePerDollar === 1) {
      setNotice(null);
      setActionError(`Set a real buying rate for ${brand.name} before activating it.`);
      return;
    }
    setBusyBrand(brand.id);
    setActionError(null);
    setNotice(null);
    try {
      await updateAdminGiftCardBrand(brand.id, input);
      setNotice(message);
      await reloadAll();
    } catch (caught) {
      setActionError(caught instanceof Error ? caught.message : 'Brand could not be updated.');
    } finally {
      setBusyBrand(null);
    }
  };

  const saved = (brand: AdminGiftCardBrand, created: boolean) => {
    setCreating(false);
    setEditing(null);
    setActionError(null);
    setNotice(created ? `${brand.name} added.` : `${brand.name} updated.`);
    void reloadAll();
  };

  const brands = catalog.data?.data ?? [];
  const categories = metadata.data?.categories ?? [];
  const regions = metadata.data?.regions ?? [];
  const currencies = Array.from(new Set(['USD', 'CAD', 'GBP', 'EUR', ...brands.flatMap((brand) => brand.currencies)]));

  return (
    <AdminGate>
      <main className="admin-page admin-catalog-page">
        <PageHeader
          eyebrow="Operations"
          title="Gift-card catalog"
          description="Import provider brands, control pricing and availability, and choose what customers see on their dashboard."
          action={<Button disabled={!metadata.data} onClick={() => setCreating(true)}><Plus size={17} aria-hidden="true" />Add gift-card brand</Button>}
        />
        <aside className="admin-rates-note">Imported brands start inactive with trading disabled. Review buying and selling prices, countries, and currencies before making them available.</aside>
        {notice && <p className="admin-rate-success" role="status">{notice}</p>}
        {actionError && <p className="form-error admin-catalog-error" role="alert">{actionError}</p>}

        <div className="admin-catalog-tabs" role="tablist" aria-label="Catalog management">
          <button role="tab" aria-selected={tab === 'brands'} onClick={() => setTab('brands')}>Brands</button>
          <button role="tab" aria-selected={tab === 'categories'} onClick={() => setTab('categories')}>Categories</button>
          <button role="tab" aria-selected={tab === 'regions'} onClick={() => setTab('regions')}>Countries & currencies</button>
        </div>

        {tab === 'brands' && (
          <div role="tabpanel" className="admin-catalog-panel">
            <CatalogImport onCompleted={reloadAll} />
            <form className="admin-catalog-filters" aria-label="Filter gift-card brands" onSubmit={(event) => { event.preventDefault(); updateFilter({ search: search.trim() || undefined }); }}>
              <TextField label="Search catalog" type="search" value={search} placeholder="Brand, category, or provider code" onChange={(event) => setSearch(event.target.value)} />
              <SelectField label="Category" value={filters.category ?? ''} onChange={(event) => updateFilter({ category: event.target.value || undefined })}>
                <option value="">All categories</option>
                {categories.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}
              </SelectField>
              <SelectField label="Country" value={filters.country ?? ''} onChange={(event) => updateFilter({ country: event.target.value || undefined })}>
                <option value="">All countries</option>
                {regions.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}
              </SelectField>
              <SelectField label="Currency" value={filters.currency ?? ''} onChange={(event) => updateFilter({ currency: event.target.value || undefined })}>
                <option value="">All currencies</option>
                {currencies.map((item) => <option value={item} key={item}>{item}</option>)}
              </SelectField>
              <SelectField label="Availability" value={filters.status ?? ''} onChange={(event) => updateFilter({ status: (event.target.value || undefined) as AdminGiftCardCatalogFilters['status'] })}>
                <option value="">All statuses</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="trading">Trading eligible</option>
                <option value="trading-disabled">Trading disabled</option>
              </SelectField>
              <SelectField label="Homepage" value={filters.featured === undefined ? '' : String(filters.featured)} onChange={(event) => updateFilter({ featured: event.target.value === '' ? undefined : event.target.value === 'true' })}>
                <option value="">Featured and standard</option>
                <option value="true">Featured only</option>
                <option value="false">Not featured</option>
              </SelectField>
              <div className="admin-catalog-filter-actions">
                <Button type="submit" variant="secondary"><Search size={16} aria-hidden="true" />Apply search</Button>
                <Button type="button" variant="ghost" onClick={() => { setSearch(''); setFilters({ page: 1, perPage: 100 }); }}>Clear filters</Button>
              </div>
            </form>

            {catalog.loading && !catalog.data ? <Loading label="Loading gift-card catalog…" /> : catalog.error || !catalog.data ? (
              <ErrorState title="Couldn't load gift-card catalog" message={catalog.error ?? 'Please try again.'} onRetry={catalog.reload} />
            ) : brands.length === 0 ? (
              <EmptyState title="No matching gift-card brands" message={filterKey === JSON.stringify({ page: 1, perPage: 100 }) ? 'Import the provider catalog or add a brand manually to get started.' : 'Change or clear the filters to see more brands.'} action={<Button onClick={() => setCreating(true)}>Add gift-card brand</Button>} />
            ) : (
              <>
                <div className="admin-catalog-results"><span>{catalog.data.meta.total} brands</span><span>Page {catalog.data.meta.current_page} of {catalog.data.meta.last_page}</span></div>
                <section className="admin-rate-grid" aria-label="Gift-card brand catalog">
                  {brands.map((brand) => (
                    <article className="card admin-rate-card" key={brand.id} aria-label={brand.name}>
                      <header className="admin-rate-card__header">
                        <div className="admin-brand-identity"><GiftCardLogo brand={brand} /><div><h2>{brand.name}</h2><p>{brand.category}</p></div></div>
                        <span className={`admin-brand-status ${brand.isActive ? 'admin-brand-status--active' : ''}`}>{brand.isActive ? 'Active' : 'Inactive'}</span>
                      </header>
                      <div className="admin-brand-badges">
                        {brand.baseRatePerDollar === 1 && <span className="needs-setup">Needs setup</span>}
                        <span className={brand.isTradingEligible ? 'is-ready' : ''}>{brand.isTradingEligible ? 'Trading ready' : 'Not tradable'}</span>
                        {brand.isFeatured && <span className="is-featured">Featured · {brand.featuredSortOrder}</span>}
                      </div>
                      <div className="admin-brand-pricing">
                        <SummaryRow label="Buying rate" value={<span className="admin-rate-card__customer">{formatRate(brand.buyingRatePerDollar)}</span>} />
                        <SummaryRow label="Selling rate" value={formatRate(brand.sellingRatePerDollar)} />
                        <SummaryRow label="Accepted value" value={`$${brand.minUsd} – $${brand.maxUsd}`} />
                      </div>
                      <p className="admin-brand-availability"><strong>{brand.currencies.join(', ') || 'No currencies'}</strong><span>{brand.countries.length ? brand.countries.map((country) => country.name).join(', ') : 'No countries assigned'}</span></p>
                      <div className="admin-brand-switches" aria-label={`${brand.name} quick controls`}>
                        <label title={!brand.isActive && brand.baseRatePerDollar === 1 ? 'Set a real buying rate before activating this brand.' : undefined}><input type="checkbox" aria-label={`Active: ${brand.name}`} checked={brand.isActive} disabled={busyBrand === brand.id || (!brand.isActive && brand.baseRatePerDollar === 1)} onChange={(event) => void quickUpdate(brand, { isActive: event.target.checked }, `${brand.name} ${event.target.checked ? 'activated' : 'deactivated'}.`)} /><span>Active</span></label>
                        <label><input type="checkbox" aria-label={`Trading: ${brand.name}`} checked={brand.isTradingEnabled} disabled={busyBrand === brand.id} onChange={(event) => void quickUpdate(brand, { isTradingEnabled: event.target.checked }, `${brand.name} trading ${event.target.checked ? 'enabled' : 'disabled'}.`)} /><span>Trading</span></label>
                        <label><input type="checkbox" aria-label={`Featured: ${brand.name}`} checked={brand.isFeatured} disabled={busyBrand === brand.id} onChange={(event) => void quickUpdate(brand, { isFeatured: event.target.checked }, `${brand.name} ${event.target.checked ? 'added to' : 'removed from'} the homepage.`)} /><span>Featured</span></label>
                      </div>
                      <div className="admin-rate-card__actions">
                        <Button variant="secondary" full onClick={() => setEditing(brand)}>Edit {brand.name}</Button>
                        <Button variant="ghost" aria-label={`Delete brand: ${brand.name}`} onClick={() => setDeleting(brand)}>Delete brand</Button>
                      </div>
                    </article>
                  ))}
                </section>
                {catalog.data.meta.last_page > 1 && (
                  <nav className="admin-pagination" aria-label="Catalog pages">
                    <Button variant="secondary" disabled={catalog.data.meta.current_page <= 1 || catalog.loading} onClick={() => updateFilter({ page: catalog.data!.meta.current_page - 1 })}>Previous</Button>
                    <span>Page {catalog.data.meta.current_page} of {catalog.data.meta.last_page}</span>
                    <Button variant="secondary" disabled={catalog.data.meta.current_page >= catalog.data.meta.last_page || catalog.loading} onClick={() => updateFilter({ page: catalog.data!.meta.current_page + 1 })}>Next</Button>
                  </nav>
                )}
              </>
            )}
          </div>
        )}

        {tab === 'categories' && (
          <section className="admin-catalog-panel" role="tabpanel" aria-label="Category availability">
            <div className="admin-panel-heading"><div><h2>Category availability</h2><p>Deactivating a category hides all its brands without changing their individual settings.</p></div></div>
            {metadata.loading && !metadata.data ? <Loading label="Loading categories…" /> : metadata.error ? <ErrorState title="Couldn't load categories" message={metadata.error} onRetry={metadata.reload} /> : (
              <div className="admin-availability-grid">
                {categories.map((category) => (
                  <article className="card admin-availability-card" key={category.id}>
                    <div><span className={`admin-brand-status ${category.isActive ? 'admin-brand-status--active' : ''}`}>{category.isActive ? 'Active' : 'Inactive'}</span><h3>{category.name}</h3><p>{category.brandCount} brands</p></div>
                    <Button variant={category.isActive ? 'secondary' : 'primary'} aria-label={`${category.isActive ? 'Deactivate' : 'Activate'} category: ${category.name}`} onClick={() => setActivation({ kind: 'category', item: category })}>{category.isActive ? 'Deactivate' : 'Activate'} category</Button>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {tab === 'regions' && (
          <section className="admin-catalog-panel" role="tabpanel" aria-label="Country availability">
            <div className="admin-panel-heading"><div><h2>Countries & currencies</h2><p>Control active countries here. Assign countries and currency codes to each brand through its edit form.</p></div></div>
            {metadata.loading && !metadata.data ? <Loading label="Loading countries…" /> : metadata.error ? <ErrorState title="Couldn't load countries" message={metadata.error} onRetry={metadata.reload} /> : (
              <div className="admin-availability-grid">
                {regions.map((region) => (
                  <article className="card admin-availability-card" key={region.id}>
                    <div><span className={`admin-brand-status ${region.isActive ? 'admin-brand-status--active' : ''}`}>{region.isActive ? 'Active' : 'Inactive'}</span><h3>{region.name}</h3><p>{region.brandCount} mapped brands</p></div>
                    <Button variant={region.isActive ? 'secondary' : 'primary'} aria-label={`${region.isActive ? 'Deactivate' : 'Activate'} country: ${region.name}`} onClick={() => setActivation({ kind: 'region', item: region })}>{region.isActive ? 'Deactivate' : 'Activate'} country</Button>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {(creating || editing) && metadata.data && (
          <GiftCardBrandForm brand={editing ?? undefined} categories={categories} regions={regions} onClose={() => { setCreating(false); setEditing(null); }} onSaved={(brand) => saved(brand, creating)} />
        )}
        {deleting && <BrandDeleteConfirmation brand={deleting} onClose={() => setDeleting(null)} onDeleted={(brand) => { setDeleting(null); setNotice(`${brand.name} deleted.`); void reloadAll(); }} />}
        {activation && <ActivationEditor target={activation} onClose={() => setActivation(null)} onSaved={() => { setNotice(`${activation.item.name} ${activation.item.isActive ? 'deactivated' : 'activated'}.`); setActivation(null); void reloadAll(); }} />}
      </main>
    </AdminGate>
  );
}
