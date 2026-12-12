import { ApiError, apiFetch } from '@/lib/api';
import { uploadImage } from './files';
import type { GiftCardBrand, ID, TradeQuote, TradeSubmission, Transaction } from './types';

const defaultGiftCardBrands: GiftCardBrand[] = [
  {
    id: 'apple',
    name: 'Apple Gift Card',
    category: 'Shopping',
    ratePerDollar: 0,
    minUsd: 10,
    maxUsd: 500,
  },
  {
    id: 'steam',
    name: 'Steam Gift Card',
    category: 'Gaming',
    ratePerDollar: 0,
    minUsd: 5,
    maxUsd: 250,
  },
];

export async function getGiftCardBrands(): Promise<GiftCardBrand[]> {
  const brands = await apiFetch<GiftCardBrand[]>('/trade/brands');
  return brands.length ? brands : defaultGiftCardBrands;
}

export async function getGiftCardBrand(brandId: ID): Promise<GiftCardBrand> {
  try {
    return await apiFetch<GiftCardBrand>(`/trade/brands/${encodeURIComponent(brandId)}`);
  } catch (error) {
    const fallback = defaultGiftCardBrands.find((brand) => brand.id === brandId);
    if (error instanceof ApiError && error.status === 404 && fallback) return fallback;
    throw error;
  }
}

export function getTradeQuote(brandId: ID, amountUsd: number): Promise<TradeQuote> {
  return apiFetch<TradeQuote>('/trade/quote', {
    method: 'POST',
    body: { brandId, amountUsd },
  });
}

export interface SubmitTradeInput {
  brandId: ID;
  amountUsd: number;
  region?: 'US' | 'CA' | 'GB';
  cardCode?: string;
  frontImage: File;
  backImage?: File;
}

export async function submitTrade(input: SubmitTradeInput): Promise<Transaction> {
  const frontImageId = await uploadImage(input.frontImage, 'trade-card-front');
  const backImageId = input.backImage
    ? await uploadImage(input.backImage, 'trade-card-back')
    : undefined;
  const result = await apiFetch<{ submission: TradeSubmission; transaction: Transaction }>(
    '/trade/submissions',
    {
      method: 'POST',
      body: {
        brandId: input.brandId,
        amountUsd: input.amountUsd,
        ...(input.region ? { region: input.region } : {}),
        ...(input.cardCode?.trim() ? { cardCode: input.cardCode.trim() } : {}),
        frontImageId,
        ...(backImageId ? { backImageId } : {}),
      },
    },
  );
  return result.transaction;
}
