import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import { Button, EmptyState, ErrorState, Loading, PageHeader, SelectField, TextField } from '@/components/ui';
import { GiftCardLogo } from '@/components/GiftCardLogo';
import { getGiftCardCatalog, getTradeCategories, getTradeRegions, type GiftCardCatalogFilters } from '@/data/trade';
import type { GiftCardCatalogBrand } from '@/data/types';
import { useAsync } from '@/hooks/useAsync';

function formatRate(ratePerDollar: number): string {
  if (ratePerDollar <= 0) return 'Live rate at quote';
  return `${new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    maximumFractionDigits: 0,
  }).format(ratePerDollar)}/$`;
}

async function loadFilters() {
  const [categories, regions] = await Promise.all([getTradeCategories(), getTradeRegions()]);
  return { categories, regions };
}

function BrandCard({ brand }: { brand: GiftCardCatalogBrand }) {
  const content = (
    <>
      <div className="trade-brand-card__heading">
        <GiftCardLogo brand={brand} />
        <div><h2>{brand.name}</h2><p>{brand.category}</p></div>
      </div>
      <span className="trade-brand-card__rate">{formatRate(brand.buyingRatePerDollar)}</span>
      <span className="trade-brand-card__range">${brand.minUsd} – ${brand.maxUsd} per card · {brand.currencies.join(', ')}</span>
      {!brand.isTradingEligible && <span className="trade-brand-card__unavailable">Currently unavailable for trading</span>}
      {brand.disclaimer && <span className="trade-brand-card__disclaimer">{brand.disclaimer}</span>}
    </>
  );
  return brand.isTradingEligible ? (
    <Link className="trade-brand-card" to={`/app/trade/${encodeURIComponent(brand.id)}`}>{content}</Link>
  ) : (
    <article className="trade-brand-card trade-brand-card--disabled" aria-label={`${brand.name}, unavailable`}>{content}</article>
  );
}

export function TradeBrandsPage() {
  const [filters, setFilters] = useState<GiftCardCatalogFilters>({ page: 1, perPage: 12 });
  const [query, setQuery] = useState('');
  const brands = useAsync(() => getGiftCardCatalog(filters), JSON.stringify(filters));
  const metadata = useAsync(loadFilters);
  const updateFilter = (next: Partial<GiftCardCatalogFilters>) => {
    setFilters((current) => ({ ...current, ...next, page: next.page ?? 1 }));
  };
  const visibleBrands = brands.data?.data ?? [];

  return (
    <main className="trade-page">
      <PageHeader eyebrow="Gift-card trading" title="Trade gift cards" description="Browse supported brands, compare current rates, and request a live quote." />
      <form className="trade-search" onSubmit={(event) => { event.preventDefault(); updateFilter({ search: query.trim() || undefined }); }}>
        <TextField label="Search brands or categories" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Try Apple or Gaming" />
        <Button type="submit" variant="secondary" aria-label="Search gift-card brands"><Search size={18} aria-hidden="true" /></Button>
      </form>
      {metadata.data && (
        <div className="trade-categories" aria-label="Filter by category">
          <button type="button" aria-pressed={!filters.category} onClick={() => updateFilter({ category: undefined })}>All categories</button>
          {metadata.data.categories.map((item) => (
            <button type="button" aria-pressed={filters.category === item.id} onClick={() => updateFilter({ category: item.id })} key={item.id}>{item.name}<span>{item.brandCount}</span></button>
          ))}
        </div>
      )}
      <section className="trade-filter-bar" aria-label="Availability filters">
        <SelectField label="Card country" value={filters.country ?? ''} onChange={(event) => updateFilter({ country: event.target.value || undefined })}>
          <option value="">All countries</option>
          {metadata.data?.regions.map((region) => <option value={region.id} key={region.id}>{region.name}</option>)}
        </SelectField>
        <SelectField label="Currency" value={filters.currency ?? ''} onChange={(event) => updateFilter({ currency: event.target.value || undefined })}>
          <option value="">All currencies</option>
          {['USD', 'CAD', 'GBP', 'EUR', 'AUD'].map((currency) => <option key={currency}>{currency}</option>)}
        </SelectField>
        <label className="trade-trading-filter"><input type="checkbox" checked={filters.trading === 1} onChange={(event) => updateFilter({ trading: event.target.checked ? 1 : undefined })} /><span>Only cards available to trade</span></label>
      </section>
      {brands.loading && !brands.data ? (
        <Loading label="Loading gift-card brands…" />
      ) : brands.error || !brands.data ? (
        <ErrorState title="Couldn't load brands" message={brands.error ?? 'Please try again.'} onRetry={brands.reload} />
      ) : visibleBrands.length === 0 ? (
        <EmptyState title="No matching brands" message="Try another search or clear the availability filters." action={<Button variant="secondary" onClick={() => { setQuery(''); setFilters({ page: 1, perPage: 12 }); }}>Clear filters</Button>} />
      ) : (
        <>
          <section className="trade-brand-grid" aria-label="Gift-card brands">{visibleBrands.map((brand) => <BrandCard brand={brand} key={brand.id} />)}</section>
          {brands.data.meta.last_page > 1 && (
            <nav className="trade-pagination" aria-label="Gift-card catalog pages">
              <Button variant="secondary" disabled={brands.data.meta.current_page <= 1 || brands.loading} onClick={() => updateFilter({ page: brands.data!.meta.current_page - 1 })}>Previous</Button>
              <span>Page {brands.data.meta.current_page} of {brands.data.meta.last_page}</span>
              <Button variant="secondary" disabled={brands.data.meta.current_page >= brands.data.meta.last_page || brands.loading} onClick={() => updateFilter({ page: brands.data!.meta.current_page + 1 })}>Next</Button>
            </nav>
          )}
        </>
      )}
    </main>
  );
}
