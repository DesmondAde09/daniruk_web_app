import { ApiError, apiFetch, queryString } from '@/lib/api';
import { uploadImage } from './files';
import type {
  GiftCardBrand,
  GiftCardCatalogBrand,
  GiftCardCategory,
  GiftCardRegion,
  ID,
  Paginated,
  TradeQuote,
  TradeSubmission,
  Transaction,
} from './types';

export interface GiftCardCatalogFilters {
  page?: number;
  perPage?: number;
  search?: string;
  category?: ID;
  country?: ID;
  currency?: string;
  trading?: 1;
}

export function getGiftCardCatalog(
  filters: GiftCardCatalogFilters = {},
): Promise<Paginated<GiftCardCatalogBrand>> {
  return apiFetch<Paginated<GiftCardCatalogBrand>>(`/trade/catalog${queryString({ ...filters })}`);
}

export function getFeaturedGiftCards(): Promise<GiftCardCatalogBrand[]> {
  return apiFetch<GiftCardCatalogBrand[]>('/trade/catalog/featured');
}

export function getTradeCategories(): Promise<GiftCardCategory[]> {
  return apiFetch<GiftCardCategory[]>('/trade/categories');
}

export function getTradeRegions(): Promise<GiftCardRegion[]> {
  return apiFetch<GiftCardRegion[]>('/trade/regions');
}

export function getGiftCardBrands(): Promise<GiftCardBrand[]> {
  return apiFetch<GiftCardBrand[]>('/trade/brands');
}

export function getGiftCardBrand(brandId: ID): Promise<GiftCardBrand> {
  return apiFetch<GiftCardBrand>(`/trade/brands/${encodeURIComponent(brandId)}`);
}

export async function getGiftCardCatalogBrand(brandId: ID): Promise<GiftCardCatalogBrand> {
  const first = await getGiftCardCatalog({ page: 1, perPage: 50 });
  const match = first.data.find((brand) => brand.id === brandId);
  if (match) return match;
  for (let page = 2; page <= first.meta.last_page; page += 1) {
    const next = await getGiftCardCatalog({ page, perPage: 50 });
    const nextMatch = next.data.find((brand) => brand.id === brandId);
    if (nextMatch) return nextMatch;
  }
  throw new ApiError(404, `Unknown gift card brand: ${brandId}`);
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
  region?: string;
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
