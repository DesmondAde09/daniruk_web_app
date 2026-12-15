import type { GiftCardCatalogBrand } from '@/data/types';

export interface TradeReviewState {
  brand: GiftCardCatalogBrand;
  amountUsd: number;
  region: string;
  cardCode?: string;
  frontImage: File;
  backImage?: File;
}
