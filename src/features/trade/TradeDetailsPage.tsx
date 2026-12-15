import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button, ErrorState, Loading, PageHeader, TextField } from '@/components/ui';
import { GiftCardDisclaimer } from '@/components/GiftCardDisclaimer';
import { GiftCardLogo } from '@/components/GiftCardLogo';
import { getGiftCardCatalogBrand } from '@/data/trade';
import type { GiftCardCatalogBrand } from '@/data/types';
import { useAsync } from '@/hooks/useAsync';
import { ImageFileField } from './ImageFileField';
import type { TradeReviewState } from './tradeState';

export function TradeDetailsPage() {
  const { brandId = '' } = useParams();
  const brand = useAsync(() => getGiftCardCatalogBrand(brandId), brandId);

  return (
    <main className="trade-page trade-details">
      <PageHeader title="Card details" description="Enter the card information for an operations review." />
      {brand.loading && !brand.data ? (
        <Loading label="Loading brand…" />
      ) : brand.error || !brand.data ? (
        <ErrorState title="Couldn't load this brand" message={brand.error ?? 'Please try again.'} onRetry={brand.reload} />
      ) : (
        <DetailsForm brand={brand.data} />
      )}
    </main>
  );
}

function DetailsForm({ brand }: { brand: GiftCardCatalogBrand }) {
  const navigate = useNavigate();
  const [region, setRegion] = useState<TradeReviewState['region']>(brand.countries[0]?.name ?? '');
  const [amount, setAmount] = useState('');
  const [cardCode, setCardCode] = useState('');
  const [frontImage, setFrontImage] = useState<File | null>(null);
  const [backImage, setBackImage] = useState<File | null>(null);
  const [amountError, setAmountError] = useState<string>();
  const [frontError, setFrontError] = useState<string>();

  const continueToReview = () => {
    if (!brand.isTradingEligible) return;
    const amountUsd = Number(amount);
    const nextAmountError = !amount.trim() || !Number.isFinite(amountUsd) || amountUsd <= 0
      ? 'Card value is required'
      : amountUsd < brand.minUsd
        ? `Card value must be at least ${brand.minUsd}`
        : amountUsd > brand.maxUsd
          ? `Card value must be at most ${brand.maxUsd}`
          : undefined;
    const nextFrontError = frontImage ? undefined : 'Front card image is required';
    setAmountError(nextAmountError);
    setFrontError(nextFrontError);
    if (nextAmountError || nextFrontError || !frontImage) return;

    navigate('/app/trade/review', {
      state: {
        brand,
        amountUsd,
        region,
        ...(cardCode.trim() ? { cardCode: cardCode.trim() } : {}),
        frontImage,
        ...(backImage ? { backImage } : {}),
      } satisfies TradeReviewState,
    });
  };

  return (
    <>
      <section className="card trade-selected-brand" aria-label="Selected brand">
        <div className="trade-selected-brand__identity"><GiftCardLogo brand={brand} /><div><h2>{brand.name}</h2><p>{brand.category}</p></div></div>
        <span className="trade-selected-brand__rate">
          {brand.buyingRatePerDollar > 0 ? `₦${brand.buyingRatePerDollar.toLocaleString('en-NG')}/$` : 'Live rate at quote'}
        </span>
        <p className="trade-selected-brand__range">This card accepts ${brand.minUsd} – ${brand.maxUsd}, inclusive.</p>
        {!brand.isTradingEligible && <p className="trade-selected-brand__unavailable" role="alert">This brand is currently unavailable for new quotes.</p>}
        {brand.disclaimer && <GiftCardDisclaimer disclaimer={brand.disclaimer} className="trade-selected-brand__disclaimer" />}
      </section>
      <form className="card trade-form" onSubmit={(event) => { event.preventDefault(); continueToReview(); }} noValidate>
        <fieldset className="trade-regions">
          <legend>Card country</legend>
          {brand.countries.map((country) => (
            <label className="choice" key={country.id}>
              <input
                type="radio"
                name="trade-region"
                value={country.name}
                checked={region === country.name}
                onChange={() => setRegion(country.name)}
              />
              {country.name}
            </label>
          ))}
        </fieldset>
        <TextField
          label="Card value (USD)"
          type="number"
          inputMode="decimal"
          min={brand.minUsd}
          max={brand.maxUsd}
          step="0.01"
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
          error={amountError}
          hint={`Enter an amount from $${brand.minUsd} through $${brand.maxUsd}.`}
        />
        <TextField
          label="Card code (optional)"
          value={cardCode}
          onChange={(event) => setCardCode(event.target.value)}
          autoComplete="off"
        />
        <div className="trade-file-grid">
          <ImageFileField
            label="Front card image"
            file={frontImage}
            onChange={setFrontImage}
            previewAlt="Front card preview"
            removeLabel="Remove front card image"
            error={frontError}
          />
          <ImageFileField
            label="Back card image"
            optional
            file={backImage}
            onChange={setBackImage}
            previewAlt="Back card preview"
            removeLabel="Remove back card image"
          />
        </div>
        <Button type="submit" full disabled={!brand.isTradingEligible}>{brand.isTradingEligible ? 'Continue' : 'Trading unavailable'}</Button>
      </form>
    </>
  );
}
