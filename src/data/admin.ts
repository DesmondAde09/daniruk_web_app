import { apiFetch, queryString } from '@/lib/api';
import { getCompleteTransactions } from '@/data/transactions';
import type {
  GiftCardCatalogBrand,
  GiftCardCategory,
  GiftCardRegion,
  ID,
  KycStatus,
  KycSubmission,
  Paginated,
  TradeSubmission,
} from '@/data/types';

export interface AdminUserRow {
  id: ID;
  fullName: string;
  email: string;
  kycStatus: KycStatus;
}

export interface AdminStats {
  pendingTrades: number;
  pendingKyc: number;
  totalUsers: number;
  approvedTradeVolumeKobo: number;
}

export function getAdminStats(): Promise<AdminStats> {
  return apiFetch<AdminStats>('/admin/stats');
}

export function getAdminUsers(page?: number, perPage?: number): Promise<AdminUserRow[]> {
  return apiFetch<AdminUserRow[]>(`/admin/users${queryString({ page, perPage })}`);
}

export async function getCompleteAdminUsers(): Promise<AdminUserRow[]> {
  const perPage = 50;
  const all: AdminUserRow[] = [];
  const seen = new Set<string>();
  let page = 1;

  while (true) {
    const batch = await getAdminUsers(page, perPage);
    const newItems = batch.filter((user) => !seen.has(user.id));
    if (page > 1 && batch.length > 0 && newItems.length === 0) {
      throw new Error('The server returned an invalid paginated response.');
    }
    newItems.forEach((user) => {
      seen.add(user.id);
      all.push(user);
    });
    if (batch.length < perPage) return all;
    page += 1;
  }
}

export interface AdminGiftCardBrand extends GiftCardCatalogBrand {
  baseRatePerDollar: number;
  markupPercentage: string;
  providerBrandCode: string | null;
  providerCurrency: string | null;
  variablePrice: boolean | null;
  providerMinPriceInCents: number | null;
  providerMaxPriceInCents: number | null;
  allowedPricesInCents: number[];
  lastSyncedAt?: string;
}

export interface AdminGiftCardRateInput {
  baseRatePerDollar: number;
  markupPercentage: string;
  reason?: string;
}

export interface CreateAdminGiftCardBrandInput extends AdminGiftCardRateInput {
  name: string;
  category: string;
  minUsd: number;
  maxUsd: number;
  isActive?: boolean;
  sellingRatePerDollar?: number | null;
  isTradingEnabled?: boolean;
  isFeatured?: boolean;
  featuredSortOrder?: number;
  imageUrl?: string | null;
  countryIds?: ID[];
  currencies?: string[];
}

export type UpdateAdminGiftCardBrandInput = Partial<Omit<CreateAdminGiftCardBrandInput, 'category'>> & {
  categoryId?: ID;
};

export interface AdminGiftCardCatalogFilters {
  page?: number;
  perPage?: number;
  search?: string;
  category?: ID;
  country?: ID;
  currency?: string;
  featured?: boolean;
  status?: 'active' | 'inactive' | 'trading' | 'trading-disabled';
}

export interface GiftCardCatalogImport {
  id: ID;
  status: 'pending' | 'running' | 'completed' | 'successful' | 'failed';
  totalBrands: number | null;
  createdBrands: number | null;
  updatedBrands: number | null;
  skippedBrands: number | null;
  categoriesCount: number | null;
  regionsCount: number | null;
  errorMessage?: string;
  startedAt?: string;
  finishedAt?: string;
}

export function getAdminGiftCardCatalog(
  filters: AdminGiftCardCatalogFilters = {},
): Promise<Paginated<AdminGiftCardBrand>> {
  return apiFetch<Paginated<AdminGiftCardBrand>>(
    `/admin/gift-card-catalog${queryString({ ...filters })}`,
  );
}

export function getAdminGiftCardBrands(): Promise<AdminGiftCardBrand[]> {
  return apiFetch<AdminGiftCardBrand[]>('/admin/gift-card-brands');
}

export function getAdminGiftCardCategories(): Promise<GiftCardCategory[]> {
  return apiFetch<GiftCardCategory[]>('/admin/gift-card-categories');
}

export function getAdminGiftCardRegions(): Promise<GiftCardRegion[]> {
  return apiFetch<GiftCardRegion[]>('/admin/gift-card-regions');
}

export function importAdminGiftCardCatalog(): Promise<GiftCardCatalogImport> {
  return apiFetch<GiftCardCatalogImport>('/admin/gift-card-catalog/import', { method: 'POST' });
}

export function getAdminGiftCardCatalogImport(id: ID): Promise<GiftCardCatalogImport> {
  return apiFetch<GiftCardCatalogImport>(
    `/admin/gift-card-catalog/imports/${encodeURIComponent(id)}`,
  );
}

export function createAdminGiftCardBrand(
  input: CreateAdminGiftCardBrandInput,
): Promise<AdminGiftCardBrand> {
  return apiFetch<AdminGiftCardBrand>('/admin/gift-card-brands', {
    method: 'POST',
    body: input,
  });
}

export function updateAdminGiftCardBrand(
  id: ID,
  input: UpdateAdminGiftCardBrandInput,
): Promise<AdminGiftCardBrand> {
  return apiFetch<AdminGiftCardBrand>(
    `/admin/gift-card-brands/${encodeURIComponent(id)}`,
    { method: 'PATCH', body: input },
  );
}

export function updateAdminGiftCardCategory(
  id: ID,
  isActive: boolean,
  reason?: string,
): Promise<GiftCardCategory> {
  return apiFetch<GiftCardCategory>(
    `/admin/gift-card-categories/${encodeURIComponent(id)}`,
    { method: 'PATCH', body: { isActive, ...(reason ? { reason } : {}) } },
  );
}

export function updateAdminGiftCardRegion(
  id: ID,
  isActive: boolean,
  reason?: string,
): Promise<GiftCardRegion> {
  return apiFetch<GiftCardRegion>(
    `/admin/gift-card-regions/${encodeURIComponent(id)}`,
    { method: 'PATCH', body: { isActive, ...(reason ? { reason } : {}) } },
  );
}

export function updateAdminGiftCardBrandRate(
  id: ID,
  input: AdminGiftCardRateInput,
): Promise<AdminGiftCardBrand> {
  return apiFetch<AdminGiftCardBrand>(
    `/admin/gift-card-brands/${encodeURIComponent(id)}/rate`,
    { method: 'PUT', body: input },
  );
}

export function deleteAdminGiftCardBrand(id: ID, reason?: string): Promise<null> {
  return apiFetch<null>(
    `/admin/gift-card-brands/${encodeURIComponent(id)}`,
    { method: 'DELETE', ...(reason ? { body: { reason } } : {}) },
  );
}

export function calculateGiftCardRate(baseRatePerDollar: number, markupPercentage: string): number | null {
  if (!Number.isInteger(baseRatePerDollar) || baseRatePerDollar < 1 || baseRatePerDollar > 1_000_000) {
    return null;
  }
  const match = /^(?:100(?:\.0{1,2})?|(\d{1,2})(?:\.(\d{1,2}))?)$/.exec(markupPercentage);
  if (!match) return null;
  const [whole, fraction = ''] = markupPercentage.split('.');
  const markupBasisPoints = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
  return Math.floor((baseRatePerDollar * (10_000 + markupBasisPoints) + 5_000) / 10_000);
}

export type AdminReviewDecision = { approved: true } | { approved: false; reason: string };

export function getAdminTradeSubmissions(): Promise<TradeSubmission[]> {
  return apiFetch<TradeSubmission[]>('/admin/trade-submissions');
}

export function getAdminTradeSubmission(id: ID): Promise<TradeSubmission> {
  return apiFetch<TradeSubmission>(`/admin/trade-submissions/${encodeURIComponent(id)}`);
}

export function reviewAdminTradeSubmission(
  id: ID,
  decision: AdminReviewDecision,
): Promise<TradeSubmission> {
  return apiFetch<TradeSubmission>(
    `/admin/trade-submissions/${encodeURIComponent(id)}/review`,
    { method: 'POST', body: decision },
  );
}

export function getAdminKycSubmissions(): Promise<KycSubmission[]> {
  return apiFetch<KycSubmission[]>('/admin/kyc-submissions');
}

export function getAdminKycSubmission(id: ID): Promise<KycSubmission> {
  return apiFetch<KycSubmission>(`/admin/kyc-submissions/${encodeURIComponent(id)}`);
}

export function reviewAdminKycSubmission(
  id: ID,
  decision: AdminReviewDecision,
): Promise<KycSubmission> {
  return apiFetch<KycSubmission>(
    `/admin/kyc-submissions/${encodeURIComponent(id)}/review`,
    { method: 'POST', body: decision },
  );
}

export function getAdminTransactions() {
  return getCompleteTransactions({ allUsers: true });
}
