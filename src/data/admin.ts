import { apiFetch } from '@/lib/api';
import { getCompleteTransactions } from '@/data/transactions';
import type { ID, KycStatus, KycSubmission, TradeSubmission } from '@/data/types';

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

export function getAdminUsers(): Promise<AdminUserRow[]> {
  return apiFetch<AdminUserRow[]>('/admin/users');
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
