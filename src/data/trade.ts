import { apiFetch } from '@/lib/api';
import { uploadImage } from './files';
import type { GiftCardBrand, ID, TradeQuote, TradeSubmission, Transaction } from './types';

export function getGiftCardBrands(): Promise<GiftCardBrand[]> {
  return apiFetch<GiftCardBrand[]>('/trade/brands');
}

export function getGiftCardBrand(brandId: ID): Promise<GiftCardBrand> {
  return apiFetch<GiftCardBrand>(`/trade/brands/${encodeURIComponent(brandId)}`);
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
