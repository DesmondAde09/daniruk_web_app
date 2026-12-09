import { apiFetch } from '@/lib/api';
import type {
  BankAccount,
  CryptoHolding,
  DepositAccount,
  ID,
  Transaction,
  TransferRecipient,
  Wallet,
} from './types';

export const MIN_NGN_WITHDRAWAL_KOBO = 100_000;
export const MIN_NGN_DEPOSIT_KOBO = 10_000;
export const MAX_NGN_DEPOSIT_KOBO = 1_000_000_000;
export const MIN_NGN_TRANSFER_KOBO = 10_000;

export function getWallet(): Promise<Wallet> {
  return apiFetch<Wallet>('/wallet');
}

export function getBankAccounts(): Promise<BankAccount[]> {
  return apiFetch<BankAccount[]>('/wallet/bank-accounts');
}

export interface AddBankAccountInput {
  bankName: string;
  accountNumber: string;
}

export function addBankAccount(input: AddBankAccountInput): Promise<BankAccount> {
  return apiFetch<BankAccount>('/wallet/bank-accounts', { method: 'POST', body: input });
}

export function getBanks(): Promise<string[]> {
  return apiFetch<string[]>('/banks');
}

async function resolveAccountName(bankName: string, accountNumber: string): Promise<string> {
  const data = await apiFetch<{ accountName: string }>('/banks/resolve', {
    method: 'POST',
    body: { bankName, accountNumber },
  });
  return data.accountName;
}

export function resolveBankAccountName(bankName: string, accountNumber: string): Promise<string> {
  return resolveAccountName(bankName, accountNumber);
}

export function resolveRecipientAccount(bankName: string, accountNumber: string): Promise<string> {
  return resolveAccountName(bankName, accountNumber);
}

export interface WithdrawNgnInput {
  accountId: ID;
  amountKobo: number;
}

export function withdrawNgnToBank(input: WithdrawNgnInput): Promise<Transaction> {
  return apiFetch<Transaction>('/wallet/withdraw/ngn', {
    method: 'POST',
    body: { bankAccountId: input.accountId, amountKobo: input.amountKobo },
  });
}

export interface WithdrawCryptoInput {
  asset: CryptoHolding['asset'];
  address: string;
  amount: string;
}

export function withdrawCrypto(input: WithdrawCryptoInput): Promise<Transaction> {
  return apiFetch<Transaction>('/wallet/withdraw/crypto', { method: 'POST', body: input });
}

export function getDepositAccount(): Promise<DepositAccount> {
  return apiFetch<DepositAccount>('/wallet/deposit-account');
}

export async function confirmNgnDeposit(amountKobo: number): Promise<void> {
  await apiFetch<null>('/wallet/deposits/confirm-intent', {
    method: 'POST',
    body: { amountKobo },
  });
}

export interface TransferNgnInput extends TransferRecipient {
  amountKobo: number;
  remark?: string;
}

export function transferNgn(input: TransferNgnInput): Promise<Transaction> {
  return apiFetch<Transaction>('/wallet/transfer', {
    method: 'POST',
    body: {
      bankName: input.bankName,
      accountNumber: input.accountNumber,
      accountName: input.accountName,
      amountKobo: input.amountKobo,
      ...(input.remark !== undefined ? { remark: input.remark } : {}),
    },
  });
}

export function getRecentRecipients(): Promise<TransferRecipient[]> {
  return apiFetch<TransferRecipient[]>('/wallet/transfer/recipients');
}
