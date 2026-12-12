import { Gift } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState, ErrorState, Loading, PageHeader, TextField } from '@/components/ui';
import { getGiftCardBrands } from '@/data/trade';
import { useAsync } from '@/hooks/useAsync';

function formatRate(ratePerDollar: number): string {
  if (ratePerDollar <= 0) return 'Live rate at quote';
  return `${new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    maximumFractionDigits: 0,
  }).format(ratePerDollar)}/$`;
}

export function TradeBrandsPage() {
  const brands = useAsync(getGiftCardBrands);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string | null>(null);
  const normalized = query.trim().toLowerCase();
  const categories = Array.from(new Set((brands.data ?? []).map((brand) => brand.category)));
  const filtered = (brands.data ?? []).filter((brand) =>
    (!category || brand.category === category) &&
    (!normalized || brand.name.toLowerCase().includes(normalized) || brand.category.toLowerCase().includes(normalized)),
  );

  return (
    <main className="trade-page">
      <PageHeader
        eyebrow="Gift-card trading"
        title="Trade gift cards"
        description="Pick a brand to see its accepted amounts and request a live quote."
      />
      <div className="trade-search">
        <TextField
          label="Search brands or categories"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Try Apple or Gaming"
        />
      </div>
      {brands.data ? (
        <div className="trade-categories" aria-label="Filter by category">
          <button type="button" aria-pressed={category === null} onClick={() => setCategory(null)}>All categories</button>
          {categories.map((item) => (
            <button type="button" aria-pressed={category === item} onClick={() => setCategory(item)} key={item}>{item}</button>
          ))}
        </div>
      ) : null}
      {brands.loading && !brands.data ? (
        <Loading label="Loading gift-card brands…" />
      ) : brands.error ? (
        <ErrorState title="Couldn't load brands" message={brands.error} onRetry={brands.reload} />
      ) : filtered.length === 0 ? (
        <EmptyState title="No matching brands" message="Try another brand name or category." />
      ) : (
        <section className="trade-brand-grid" aria-label="Gift-card brands">
          {filtered.map((brand) => (
            <Link className="trade-brand-card" to={`/app/trade/${encodeURIComponent(brand.id)}`} key={brand.id}>
              <div className="trade-brand-card__heading">
                <span className="trade-brand-card__icon"><Gift size={22} aria-hidden="true" /></span>
                <div><h2>{brand.name}</h2><p>{brand.category}</p></div>
              </div>
              <span className="trade-brand-card__rate">{formatRate(brand.ratePerDollar)}</span>
              <span className="trade-brand-card__range">${brand.minUsd} – ${brand.maxUsd} per card</span>
            </Link>
          ))}
        </section>
      )}
    </main>
  );
}
