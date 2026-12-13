import { setAuthToken } from '@/lib/session';
import {
  addBankAccount,
  confirmNgnDeposit,
  getBankAccounts,
  getBanks,
  getDepositAccount,
  getRecentRecipients,
  getWallet,
  resolveBankAccountName,
  resolveRecipientAccount,
  transferNgn,
  withdrawCrypto,
  withdrawNgnToBank,
} from '@/data/wallet';

function response(body: unknown, status = 200): Response {
  return new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

beforeEach(() => {
  setAuthToken('test-token');
});

describe('wallet API adapter', () => {
  it('gets the authenticated wallet from the live endpoint', async () => {
    const wallet = {
      ngn: { balanceKobo: 34820000 },
      crypto: [{ asset: 'BTC', balance: '0.0048', address: 'bc1qexample' }],
    };
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(response(wallet));

    await expect(getWallet()).resolves.toEqual(wallet);

    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.danirukexchange.com/api/v1/wallet',
      expect.objectContaining({
        method: 'GET',
        headers: { Accept: 'application/json', Authorization: 'Bearer test-token' },
      }),
    );
  });

  it('lists banks, resolves a NUBAN, and saves the resolved bank account', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(response(['GTBank', 'Kuda']))
      .mockResolvedValueOnce(response({ accountName: 'Adebayo Okafor' }))
      .mockResolvedValueOnce(response([]))
      .mockResolvedValueOnce(response({
        id: 'bank_123',
        bankName: 'GTBank',
        accountNumber: '0123456789',
        accountName: 'Adebayo Okafor',
      }, 201));

    await expect(getBanks()).resolves.toEqual(['GTBank', 'Kuda']);
    await expect(resolveBankAccountName('GTBank', '0123456789')).resolves.toBe('Adebayo Okafor');
    await expect(getBankAccounts()).resolves.toEqual([]);
    await addBankAccount({ bankName: 'GTBank', accountNumber: '0123456789' });

    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      'https://api.danirukexchange.com/api/v1/banks',
      'https://api.danirukexchange.com/api/v1/banks/resolve',
      'https://api.danirukexchange.com/api/v1/wallet/bank-accounts',
      'https://api.danirukexchange.com/api/v1/wallet/bank-accounts',
    ]);
    expect(fetchMock.mock.calls[1][1]).toEqual(expect.objectContaining({
      method: 'POST',
      body: JSON.stringify({ bankName: 'GTBank', accountNumber: '0123456789' }),
    }));
    expect(fetchMock.mock.calls[3][1]).toEqual(expect.objectContaining({
      method: 'POST',
      body: JSON.stringify({ bankName: 'GTBank', accountNumber: '0123456789' }),
    }));
  });

  it('posts integer kobo withdrawals with the selected bank account id', async () => {
    const transaction = {
      id: 'txn_123',
      type: 'withdraw',
      title: 'Withdrawal',
      amountKobo: -500000,
      currency: 'NGN',
      status: 'pending',
      reference: 'DNR-300001',
      createdAt: '2026-12-07T12:00:00.000Z',
    };
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(response(transaction));

    await expect(withdrawNgnToBank({ accountId: 'bank_123', amountKobo: 500000 }))
      .resolves.toEqual(transaction);

    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.danirukexchange.com/api/v1/wallet/withdraw/ngn',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ bankAccountId: 'bank_123', amountKobo: 500000 }),
      }),
    );
  });

  it('loads deposit instructions and records only the deposit intent', async () => {
    const account = {
      bankName: 'Wema Bank',
      accountNumber: '8129460173',
      accountName: 'DANIRUK / ADEBAYO OKAFOR',
    };
    const fetchMock = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(response(account))
      .mockResolvedValueOnce(response(undefined, 204));

    await expect(getDepositAccount()).resolves.toEqual(account);
    await expect(confirmNgnDeposit(1_000_000_000)).resolves.toBeUndefined();

    expect(fetchMock).toHaveBeenLastCalledWith(
      'https://api.danirukexchange.com/api/v1/wallet/deposits/confirm-intent',
      expect.objectContaining({ method: 'POST', body: JSON.stringify({ amountKobo: 1_000_000_000 }) }),
    );
  });

  it('resolves transfer recipients and preserves optional remarks', async () => {
    const recipient = {
      bankName: 'Kuda',
      accountNumber: '2034567891',
      accountName: 'Chiamaka Nwosu',
    };
    const transaction = { ...recipient, id: 'txn_transfer', status: 'successful', reference: 'DNR-9' };
    const fetchMock = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(response([recipient]))
      .mockResolvedValueOnce(response({ accountName: recipient.accountName }))
      .mockResolvedValueOnce(response(transaction));

    await expect(getRecentRecipients()).resolves.toEqual([recipient]);
    await expect(resolveRecipientAccount(recipient.bankName, recipient.accountNumber))
      .resolves.toBe(recipient.accountName);
    await transferNgn({ ...recipient, amountKobo: 250000, remark: 'Lunch money' });

    expect(fetchMock).toHaveBeenLastCalledWith(
      'https://api.danirukexchange.com/api/v1/wallet/transfer',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ ...recipient, amountKobo: 250000, remark: 'Lunch money' }),
      }),
    );
  });

  it('posts crypto withdrawals without inventing a local outcome', async () => {
    const input = { asset: 'USDT' as const, address: 'TAddress', amount: '250.00' };
    const transaction = { id: 'txn_crypto', status: 'failed', reference: 'DNR-CRYPTO-1' };
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(response(transaction));

    await expect(withdrawCrypto(input)).resolves.toEqual(transaction);

    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.danirukexchange.com/api/v1/wallet/withdraw/crypto',
      expect.objectContaining({ method: 'POST', body: JSON.stringify(input) }),
    );
  });
});
