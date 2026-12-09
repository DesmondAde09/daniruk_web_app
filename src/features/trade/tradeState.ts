import type { GiftCardBrand } from '@/data/types';

export interface TradeReviewState {
  brand: GiftCardBrand;
  amountUsd: number;
  region: 'US' | 'CA' | 'GB';
  cardCode?: string;
  frontImage: File;
  backImage?: File;
}
