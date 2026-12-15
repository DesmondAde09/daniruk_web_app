export type ID = string;
export type ISODateString = string;

export interface User {
  id: ID;
  fullName: string;
  email: string;
  avatarInitials: string;
  referralCode: string;
  role: 'user' | 'admin';
}

export interface Wallet {
  ngn: { balanceKobo: number };
  crypto: CryptoHolding[];
}

export interface CryptoHolding {
  asset: 'BTC' | 'USDT';
  balance: string;
  address: string;
}

export type TransactionType =
  | 'trade'
  | 'airtime'
  | 'data'
  | 'electricity'
  | 'flight'
  | 'receive'
  | 'transfer'
  | 'withdraw';
export type TransactionStatus = 'successful' | 'pending' | 'failed';

export interface Transaction {
  id: ID;
  userId?: ID;
  type: TransactionType;
  title: string;
  amountKobo: number;
  currency: 'NGN' | 'BTC' | 'USDT';
  status: TransactionStatus;
  reference: string;
  createdAt: ISODateString;
  meta?: Record<string, string>;
}

export interface GiftCardBrand {
  id: ID;
  name: string;
  category: string;
  ratePerDollar: number;
  minUsd: number;
  maxUsd: number;
}

export interface GiftCardCountry {
  id: ID;
  name: string;
  imageUrl: string | null;
}

export interface GiftCardCategory {
  id: ID;
  name: string;
  isActive: boolean;
  sortOrder: number;
  brandCount: number;
}

export interface GiftCardRegion extends GiftCardCountry {
  isActive: boolean;
  brandCount: number;
}

export interface GiftCardCatalogBrand extends GiftCardBrand {
  categoryId: ID | null;
  imageUrl: string | null;
  imageFallback: string;
  buyingRatePerDollar: number;
  sellingRatePerDollar: number | null;
  countries: GiftCardCountry[];
  currencies: string[];
  isActive: boolean;
  isTradingEnabled: boolean;
  isTradingEligible: boolean;
  isFeatured: boolean;
  featuredSortOrder: number;
  disclaimer?: string;
}

export interface Paginated<T> {
  data: T[];
  meta: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
}

export interface TradeQuote {
  brandId: ID;
  amountUsd: number;
  ratePerDollar: number;
  payoutKobo: number;
}

export interface TradeSubmission {
  id: ID;
  userId: ID;
  userName: string;
  brandId: ID;
  brandName: string;
  amountUsd: number;
  payoutKobo: number;
  region?: string;
  cardCode?: string;
  frontImageUri: string;
  backImageUri?: string;
  transactionId: ID;
  status: 'pending' | 'approved' | 'declined';
  declineReason?: string;
  reviewedAt?: ISODateString;
  createdAt: ISODateString;
}

export interface BankAccount {
  id: ID;
  bankName: string;
  accountNumber: string;
  accountName: string;
}

export interface DepositAccount {
  bankName: string;
  accountNumber: string;
  accountName: string;
}

export interface TransferRecipient {
  bankName: string;
  accountNumber: string;
  accountName: string;
}

export interface ServicePlan {
  id: ID;
  name: string;
  priceKobo?: number;
}

export interface AppNotification {
  id: ID;
  title: string;
  body: string;
  read: boolean;
  createdAt: ISODateString;
}

export interface ReferralSummary {
  code: string;
  invitedCount: number;
  earnedKobo: number;
}

export type KycStatus = 'unverified' | 'pending' | 'verified' | 'rejected';
export type KycIdType = 'nin-slip' | 'drivers-license' | 'passport' | 'voters-card';
export type KycIdNumberType = 'bvn' | 'nin';

export interface KycSubmission {
  id: ID;
  userId: ID;
  fullName: string;
  dateOfBirth: string;
  address: string;
  idNumberType: KycIdNumberType;
  idNumber: string;
  idType: KycIdType;
  idFrontImageUri: string;
  selfieImageUri: string;
  status: Exclude<KycStatus, 'unverified'>;
  rejectionReason?: string;
  createdAt: ISODateString;
}
