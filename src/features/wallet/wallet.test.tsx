import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import {
  AddBankAccountPage,
  AddMoneyPage,
  BankTransferDepositPage,
  TransferPage,
  WithdrawPage,
} from '@/features/wallet';

function response(body: unknown, status = 200): Response {
  return new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function renderRoute(path: string, element: React.ReactElement) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes><Route path={path} element={element} /></Routes>
    </MemoryRouter>,
  );
}

describe('wallet routed workflows', () => {
  it('shows a clear unavailable state when banking endpoints return 404', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(response({ error: { message: 'Not found' } }, 404));
    renderRoute('/app/wallet/add-bank-account', <AddBankAccountPage />);

    expect(await screen.findByRole('heading', { name: 'Banking unavailable' })).toBeInTheDocument();
    expect(screen.getByText('Bank accounts and transfers are not available right now.')).toBeInTheDocument();
  });

  it('resolves and reviews a bank account before saving it', async () => {
    const user = userEvent.setup();
    const account = {
      id: 'bank_123',
      bankName: 'GTBank',
      accountNumber: '0123456789',
      accountName: 'Adebayo Okafor',
    };
    const fetchMock = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(response(['GTBank']))
      .mockResolvedValueOnce(response({ accountName: account.accountName }))
      .mockResolvedValueOnce(response(account, 201));
    renderRoute('/app/wallet/add-bank-account', <AddBankAccountPage />);

    await user.selectOptions(await screen.findByLabelText('Bank'), 'GTBank');
    await user.type(screen.getByLabelText('Account number'), '0123456789');
    await user.click(screen.getByRole('button', { name: 'Resolve account' }));

    expect(await screen.findByRole('dialog', { name: 'Review bank account' })).toBeInTheDocument();
    expect(screen.getByText(account.accountName)).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(2);

    await user.click(screen.getByRole('button', { name: 'Save bank account' }));

    expect(await screen.findByRole('heading', { name: 'Bank account saved' })).toBeInTheDocument();
    expect(fetchMock).toHaveBeenLastCalledWith(
      'https://api.danirukexchange.com/api/v1/wallet/bank-accounts',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ bankName: 'GTBank', accountNumber: '0123456789' }),
      }),
    );
  });

  it('copies deposit details and enforces the desktop deposit maximum before review', async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    const account = {
      bankName: 'Wema Bank',
      accountNumber: '8129460173',
      accountName: 'DANIRUK / ADEBAYO OKAFOR',
    };
    const fetchMock = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(response(account))
      .mockResolvedValueOnce(response(undefined, 204));
    renderRoute('/app/wallet/bank-transfer', <BankTransferDepositPage />);

    await user.click(await screen.findByRole('button', { name: 'Copy account number' }));
    expect(writeText).toHaveBeenCalledWith(account.accountNumber);
    expect(await screen.findByRole('status')).toHaveTextContent('Account number copied');

    const amount = screen.getByLabelText('Transfer amount (NGN)');
    await user.type(amount, '10000000.01');
    expect(screen.getByText('Maximum deposit is ₦10,000,000.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: "I've made the transfer" })).toBeDisabled();
    expect(fetchMock).toHaveBeenCalledTimes(1);

    await user.clear(amount);
    await user.type(amount, '10000000');
    await user.click(screen.getByRole('button', { name: "I've made the transfer" }));
    expect(await screen.findByRole('dialog', { name: 'Review deposit intent' })).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await user.click(screen.getByRole('button', { name: 'Confirm transfer intent' }));

    expect(await screen.findByRole('heading', { name: 'Transfer intent recorded' })).toBeInTheDocument();
    expect(fetchMock).toHaveBeenLastCalledWith(
      'https://api.danirukexchange.com/api/v1/wallet/deposits/confirm-intent',
      expect.objectContaining({ body: JSON.stringify({ amountKobo: 1_000_000_000 }) }),
    );
  });

  it('reviews an NGN withdrawal and displays the returned failed status and reference', async () => {
    const user = userEvent.setup();
    const account = {
      id: 'bank_123', bankName: 'GTBank', accountNumber: '0123456789', accountName: 'Adebayo Okafor',
    };
    const wallet = { ngn: { balanceKobo: 500000 }, crypto: [] };
    const failed = {
      id: 'txn_failed', type: 'withdraw', title: 'Withdrawal', amountKobo: -100000,
      currency: 'NGN', status: 'failed', reference: 'DNR-FAILED-1', createdAt: '2026-12-07T12:00:00Z',
    };
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.endsWith('/wallet')) return response(wallet);
      if (url.endsWith('/wallet/bank-accounts')) return response([account]);
      if (url.endsWith('/wallet/withdraw/ngn')) return response(failed);
      return response({ error: { message: 'Unexpected request' } }, 500);
    });
    renderRoute('/app/wallet/withdraw', <WithdrawPage />);

    const amount = await screen.findByLabelText('Withdrawal amount (NGN)');
    await user.type(amount, '999.99');
    expect(screen.getByText('Minimum withdrawal is ₦1,000.')).toBeInTheDocument();
    await user.clear(amount);
    await user.type(amount, '5000.01');
    expect(screen.getByText('Amount exceeds your wallet balance.')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(2);

    await user.clear(amount);
    await user.type(amount, '1000');
    await user.click(screen.getByRole('button', { name: 'Review withdrawal' }));
    expect(await screen.findByRole('dialog', { name: 'Confirm withdrawal' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Confirm & withdraw' }));

    expect(await screen.findByRole('heading', { name: 'Withdrawal failed' })).toBeInTheDocument();
    expect(screen.getByText('Failed')).toBeInTheDocument();
    expect(screen.getByText('Reference: DNR-FAILED-1')).toBeInTheDocument();
    expect(screen.queryByText('Withdrawal successful')).not.toBeInTheDocument();
    expect(fetchMock).toHaveBeenLastCalledWith(
      'https://api.danirukexchange.com/api/v1/wallet/withdraw/ngn',
      expect.objectContaining({ body: JSON.stringify({ bankAccountId: 'bank_123', amountKobo: 100000 }) }),
    );
  });

  it('requires recipient resolution and review before a transfer', async () => {
    const user = userEvent.setup();
    const recipient = {
      bankName: 'Kuda', accountNumber: '2034567891', accountName: 'Chiamaka Nwosu',
    };
    const pending = {
      id: 'txn_pending', type: 'transfer', title: 'Transfer', amountKobo: -10000,
      currency: 'NGN', status: 'pending', reference: 'DNR-PENDING-1', createdAt: '2026-12-07T12:00:00Z',
    };
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      if (url.endsWith('/banks') && init?.method !== 'POST') return response(['Kuda']);
      if (url.endsWith('/wallet')) return response({ ngn: { balanceKobo: 500000 }, crypto: [] });
      if (url.endsWith('/wallet/transfer/recipients')) return response([recipient]);
      if (url.endsWith('/banks/resolve')) return response({ accountName: recipient.accountName });
      if (url.endsWith('/wallet/transfer')) return response(pending);
      return response({ error: { message: 'Unexpected request' } }, 500);
    });
    renderRoute('/app/wallet/transfer', <TransferPage />);

    await user.selectOptions(await screen.findByLabelText('Bank'), 'Kuda');
    await user.type(screen.getByLabelText('Account number'), '2034567891');
    await user.click(screen.getByRole('button', { name: 'Resolve recipient' }));
    expect(await screen.findByText('Verified recipient: Chiamaka Nwosu')).toBeInTheDocument();

    const amount = screen.getByLabelText('Transfer amount (NGN)');
    await user.type(amount, '99');
    expect(screen.getByText('Minimum transfer is ₦100.')).toBeInTheDocument();
    await user.clear(amount);
    await user.type(amount, '5000.01');
    expect(screen.getByText('Amount exceeds your wallet balance.')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(4);

    await user.clear(amount);
    await user.type(amount, '100');
    await user.type(screen.getByLabelText('Remark (optional)'), 'Lunch');
    await user.click(screen.getByRole('button', { name: 'Review transfer' }));
    expect(await screen.findByRole('dialog', { name: 'Confirm transfer' })).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(4);
    await user.click(screen.getByRole('button', { name: 'Confirm & send' }));

    expect(await screen.findByRole('heading', { name: 'Transfer initiated' })).toBeInTheDocument();
    expect(screen.getByText('Pending')).toBeInTheDocument();
    expect(screen.getByText('Reference: DNR-PENDING-1')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenLastCalledWith(
      'https://api.danirukexchange.com/api/v1/wallet/transfer',
      expect.objectContaining({
        body: JSON.stringify({ ...recipient, amountKobo: 10000, remark: 'Lunch' }),
      }),
    );
  });

  it('offers only the supported bank-transfer funding route', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(response({ ngn: { balanceKobo: 123456 }, crypto: [] }));
    renderRoute('/app/wallet/add-money', <AddMoneyPage />);

    expect(await screen.findByText('₦1,234.56')).toBeInTheDocument();
    const link = screen.getByRole('link', { name: /Bank transfer/ });
    expect(link).toHaveAttribute('href', '/app/wallet/bank-transfer');
    expect(screen.queryByRole('link', { name: /Debit card/ })).not.toBeInTheDocument();
  });
});
