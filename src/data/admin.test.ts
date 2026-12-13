import {
  calculateGiftCardRate,
  createAdminGiftCardBrand,
  deleteAdminGiftCardBrand,
  getAdminGiftCardBrands,
  getAdminKycSubmission,
  getAdminKycSubmissions,
  getAdminStats,
  getAdminTradeSubmission,
  getAdminTradeSubmissions,
  getAdminTransactions,
  getAdminUsers,
  getCompleteAdminUsers,
  reviewAdminKycSubmission,
  reviewAdminTradeSubmission,
  updateAdminGiftCardBrandRate,
  type AdminGiftCardBrand,
  type AdminUserRow,
} from '@/data/admin';
import type { KycSubmission, TradeSubmission, Transaction } from '@/data/types';
import { setAuthToken } from '@/lib/session';

function apiResponse(body: unknown, status = 200): Response {
  return new Response(status === 204 ? null : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

const trade: TradeSubmission = {
  id: 'sub_1',
  userId: 'usr_1',
  userName: 'Chidi Eze',
  brandId: 'apple',
  brandName: 'Apple Gift Card',
  amountUsd: 50,
  payoutKobo: 7_125_000,
  frontImageUri: 'https://signed.example/front',
  transactionId: 'txn_1',
  status: 'pending',
  createdAt: '2026-12-01T10:00:00.000Z',
};

const kyc: KycSubmission = {
  id: 'kyc_1',
  userId: 'usr_1',
  fullName: 'Chidi Eze',
  dateOfBirth: '1992-04-18',
  address: '12 Adeola Odeku Street, Lagos',
  idNumberType: 'bvn',
  idNumber: '••••••••901',
  idType: 'nin-slip',
  idFrontImageUri: 'https://signed.example/id-front',
  selfieImageUri: 'https://signed.example/selfie',
  status: 'pending',
  createdAt: '2026-12-01T10:00:00.000Z',
};

const brand: AdminGiftCardBrand = {
  id: 'apple',
  name: 'Apple Gift Card',
  category: 'Tech',
  baseRatePerDollar: 900,
  markupPercentage: '5.00',
  ratePerDollar: 945,
  minUsd: 25,
  maxUsd: 500,
  isActive: true,
};

function adminUser(id: string): AdminUserRow {
  return {
    id,
    fullName: `Customer ${id}`,
    email: `${id}@example.com`,
    kycStatus: 'verified',
  };
}

function transaction(id: string): Transaction {
  return {
    id,
    userId: 'usr_1',
    type: 'trade',
    title: 'Apple Gift Card',
    amountKobo: 7_125_000,
    currency: 'NGN',
    status: 'successful',
    reference: `DNR-${id}`,
    createdAt: '2026-12-01T10:00:00.000Z',
  };
}

describe('admin API adapter', () => {
  beforeEach(() => {
    localStorage.clear();
    setAuthToken('admin-token');
  });

  it('loads dashboard stats from the authenticated admin endpoint', async () => {
    const stats = {
      pendingTrades: 2,
      pendingKyc: 3,
      totalUsers: 40,
      approvedTradeVolumeKobo: 12_500_000,
    };
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(apiResponse(stats));

    await expect(getAdminStats()).resolves.toEqual(stats);
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.danirukexchange.com/api/v1/admin/stats',
      expect.objectContaining({
        method: 'GET',
        headers: { Accept: 'application/json', Authorization: 'Bearer admin-token' },
      }),
    );
  });

  it('returns the live user directory with server-provided KYC states', async () => {
    const users = [
      { id: 'usr_1', fullName: 'Chidi Eze', email: 'chidi@example.com', kycStatus: 'verified' },
    ];
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(apiResponse(users));

    await expect(getAdminUsers()).resolves.toEqual(users);
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.danirukexchange.com/api/v1/admin/users',
      expect.objectContaining({ method: 'GET' }),
    );
  });

  it('loads every 50-item user page and deduplicates overlapping accounts', async () => {
    const firstPage = Array.from({ length: 50 }, (_, index) => adminUser(`usr_${index + 1}`));
    const secondPage = [adminUser('usr_50'), adminUser('usr_51')];
    const fetchMock = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(apiResponse(firstPage))
      .mockResolvedValueOnce(apiResponse(secondPage));

    const result = await getCompleteAdminUsers();

    expect(result).toHaveLength(51);
    expect(new Set(result.map((user) => user.id)).size).toBe(51);
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      'https://api.danirukexchange.com/api/v1/admin/users?page=1&perPage=50',
      'https://api.danirukexchange.com/api/v1/admin/users?page=2&perPage=50',
    ]);
  });

  it('lists admin brand rates and sends both rate values with an optional audit reason', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(apiResponse([brand]))
      .mockResolvedValueOnce(apiResponse(brand));

    await expect(getAdminGiftCardBrands()).resolves.toEqual([brand]);
    await expect(updateAdminGiftCardBrandRate('apple/us', {
      baseRatePerDollar: 900,
      markupPercentage: '5.00',
      reason: 'Weekly rate review',
    })).resolves.toEqual(brand);

    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      'https://api.danirukexchange.com/api/v1/admin/gift-card-brands',
      expect.objectContaining({ method: 'GET' }),
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      'https://api.danirukexchange.com/api/v1/admin/gift-card-brands/apple%2Fus/rate',
      expect.objectContaining({
        method: 'PUT',
        body: JSON.stringify({
          baseRatePerDollar: 900,
          markupPercentage: '5.00',
          reason: 'Weekly rate review',
        }),
      }),
    );
  });

  it('creates brands and deletes them with optional audit reasons', async () => {
    const created: AdminGiftCardBrand = {
      id: 'razer-gold',
      name: 'Razer Gold',
      category: 'Gaming',
      baseRatePerDollar: 800,
      markupPercentage: '12.50',
      ratePerDollar: 900,
      minUsd: 10,
      maxUsd: 1000,
      isActive: true,
    };
    const fetchMock = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(apiResponse(created, 201))
      .mockResolvedValueOnce(apiResponse(null, 204))
      .mockResolvedValueOnce(apiResponse(null, 204));

    await expect(createAdminGiftCardBrand({
      name: 'Razer Gold',
      category: 'Gaming',
      baseRatePerDollar: 800,
      markupPercentage: '12.50',
      minUsd: 10,
      maxUsd: 1000,
      isActive: true,
      reason: 'New supplier',
    })).resolves.toEqual(created);
    await expect(deleteAdminGiftCardBrand('razer/gold', 'Supplier removed')).resolves.toBeNull();
    await expect(deleteAdminGiftCardBrand('razer-gold')).resolves.toBeNull();

    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      'https://api.danirukexchange.com/api/v1/admin/gift-card-brands',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({
          name: 'Razer Gold',
          category: 'Gaming',
          baseRatePerDollar: 800,
          markupPercentage: '12.50',
          minUsd: 10,
          maxUsd: 1000,
          isActive: true,
          reason: 'New supplier',
        }),
      }),
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      'https://api.danirukexchange.com/api/v1/admin/gift-card-brands/razer%2Fgold',
      expect.objectContaining({ method: 'DELETE', body: JSON.stringify({ reason: 'Supplier removed' }) }),
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      3,
      'https://api.danirukexchange.com/api/v1/admin/gift-card-brands/razer-gold',
      expect.objectContaining({ method: 'DELETE' }),
    );
    expect(fetchMock.mock.calls[2][1]).not.toHaveProperty('body');
  });

  it('calculates marked-up customer rates with integer half-up rounding', () => {
    expect(calculateGiftCardRate(900, '5.00')).toBe(945);
    expect(calculateGiftCardRate(917, '2.25')).toBe(938);
    expect(calculateGiftCardRate(917, '0')).toBe(917);
    expect(calculateGiftCardRate(900, '100')).toBe(1800);
    expect(calculateGiftCardRate(900, '100.01')).toBeNull();
    expect(calculateGiftCardRate(900, '1.234')).toBeNull();
    expect(calculateGiftCardRate(0, '5.00')).toBeNull();
    expect(calculateGiftCardRate(1_000_001, '5.00')).toBeNull();
  });

  it('uses admin trade list, detail, and exact review payloads', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(apiResponse([trade]))
      .mockResolvedValueOnce(apiResponse(trade))
      .mockResolvedValueOnce(apiResponse({ ...trade, status: 'approved' }))
      .mockResolvedValueOnce(apiResponse({ ...trade, status: 'declined' }));

    await expect(getAdminTradeSubmissions()).resolves.toEqual([trade]);
    await expect(getAdminTradeSubmission('sub/1')).resolves.toEqual(trade);
    await reviewAdminTradeSubmission('sub_1', { approved: true });
    await reviewAdminTradeSubmission('sub_1', {
      approved: false,
      reason: 'Card already redeemed',
    });

    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      'https://api.danirukexchange.com/api/v1/admin/trade-submissions',
      expect.objectContaining({ method: 'GET' }),
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      'https://api.danirukexchange.com/api/v1/admin/trade-submissions/sub%2F1',
      expect.objectContaining({ method: 'GET' }),
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      3,
      'https://api.danirukexchange.com/api/v1/admin/trade-submissions/sub_1/review',
      expect.objectContaining({ method: 'POST', body: JSON.stringify({ approved: true }) }),
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      4,
      'https://api.danirukexchange.com/api/v1/admin/trade-submissions/sub_1/review',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ approved: false, reason: 'Card already redeemed' }),
      }),
    );
  });

  it('uses admin KYC list, detail, verification, and rejection endpoints', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(apiResponse([kyc]))
      .mockResolvedValueOnce(apiResponse(kyc))
      .mockResolvedValueOnce(apiResponse({ ...kyc, status: 'verified' }))
      .mockResolvedValueOnce(apiResponse({ ...kyc, status: 'rejected' }));

    await expect(getAdminKycSubmissions()).resolves.toEqual([kyc]);
    await expect(getAdminKycSubmission('kyc/1')).resolves.toEqual(kyc);
    await reviewAdminKycSubmission('kyc_1', { approved: true });
    await reviewAdminKycSubmission('kyc_1', { approved: false, reason: 'ID photo is blurry' });

    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      'https://api.danirukexchange.com/api/v1/admin/kyc-submissions',
      expect.objectContaining({ method: 'GET' }),
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      'https://api.danirukexchange.com/api/v1/admin/kyc-submissions/kyc%2F1',
      expect.objectContaining({ method: 'GET' }),
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      3,
      'https://api.danirukexchange.com/api/v1/admin/kyc-submissions/kyc_1/review',
      expect.objectContaining({ method: 'POST', body: JSON.stringify({ approved: true }) }),
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      4,
      'https://api.danirukexchange.com/api/v1/admin/kyc-submissions/kyc_1/review',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ approved: false, reason: 'ID photo is blurry' }),
      }),
    );
  });

  it('loads every 50-item ledger page and deduplicates overlapping writes', async () => {
    const firstPage = Array.from({ length: 50 }, (_, index) => transaction(`txn_${index + 1}`));
    const secondPage = [
      transaction('txn_50'),
      ...Array.from({ length: 49 }, (_, index) => transaction(`txn_${index + 51}`)),
    ];
    const fetchMock = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(apiResponse(firstPage))
      .mockResolvedValueOnce(apiResponse(secondPage))
      .mockResolvedValueOnce(apiResponse([transaction('txn_100')]));

    const result = await getAdminTransactions();

    expect(result).toHaveLength(100);
    expect(new Set(result.map((item) => item.id)).size).toBe(100);
    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      'https://api.danirukexchange.com/api/v1/admin/transactions?page=1&perPage=50',
      expect.objectContaining({ method: 'GET' }),
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      'https://api.danirukexchange.com/api/v1/admin/transactions?page=2&perPage=50',
      expect.any(Object),
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      3,
      'https://api.danirukexchange.com/api/v1/admin/transactions?page=3&perPage=50',
      expect.any(Object),
    );
  });

  it('rejects a non-advancing ledger page instead of looping forever', async () => {
    const repeatedPage = Array.from({ length: 50 }, (_, index) => transaction(`txn_${index + 1}`));
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(
      async () => apiResponse(repeatedPage),
    );

    await expect(getAdminTransactions()).rejects.toThrow('invalid paginated response');
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
