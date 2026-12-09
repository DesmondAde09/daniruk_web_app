import { apiFetch, queryString } from '@/lib/api';
import type { ID, Transaction, TransactionStatus, TransactionType } from '@/data/types';

export interface TransactionFilter {
  type?: TransactionType;
  status?: TransactionStatus;
  forUserId?: ID;
  allUsers?: boolean;
  page?: number;
  perPage?: number;
}

export function getTransactions(filter: TransactionFilter = {}): Promise<Transaction[]> {
  const admin = filter.allUsers === true || filter.forUserId !== undefined;
  const path = admin ? '/admin/transactions' : '/transactions';
  const query = queryString({
    type: filter.type,
    status: filter.status,
    userId: filter.forUserId,
    page: filter.page,
    perPage: filter.perPage,
  });
  return apiFetch<Transaction[]>(`${path}${query}`);
}

export async function getCompleteTransactions(
  filter: Omit<TransactionFilter, 'page' | 'perPage'> = {},
): Promise<Transaction[]> {
  const perPage = 50;
  const all: Transaction[] = [];
  const seen = new Set<string>();
  let page = 1;

  while (true) {
    const batch = await getTransactions({ ...filter, page, perPage });
    const newItems = batch.filter((transaction) => !seen.has(transaction.id));
    if (page > 1 && batch.length > 0 && newItems.length === 0) {
      throw new Error('The server returned an invalid paginated response.');
    }
    newItems.forEach((transaction) => {
      seen.add(transaction.id);
      all.push(transaction);
    });
    if (batch.length < perPage) return all;
    page += 1;
  }
}

export function getTransaction(id: ID): Promise<Transaction> {
  return apiFetch<Transaction>(`/transactions/${encodeURIComponent(id)}`);
}
