import { apiFetch } from '@/lib/api';
import type { ReferralSummary } from '@/data/types';

export function getReferralSummary(): Promise<ReferralSummary> {
  return apiFetch<ReferralSummary>('/referrals/summary');
}
