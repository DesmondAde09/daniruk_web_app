import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ReceivePage, WithdrawPage } from '@/features/wallet';

const featureFlags = vi.hoisted(() => ({ banking: true, crypto: true }));
vi.mock('@/config', () => ({ features: featureFlags }));

function response(body: unknown): Response {
  return new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } });
}

function renderRoute(path: string, element: React.ReactElement) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes><Route path={path} element={element} /></Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  featureFlags.crypto = true;
  featureFlags.banking = true;
});

describe('crypto wallet routes', () => {
  it('shows a real receiving address with copy feedback and no fake QR', async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(response({
      ngn: { balanceKobo: 0 },
      crypto: [{ asset: 'BTC', balance: '0.0048', address: 'bc1qrealaddress' }],
    }));
    renderRoute('/app/wallet/receive', <ReceivePage />);

    expect(await screen.findByText('bc1qrealaddress')).toBeInTheDocument();
    expect(screen.queryByText(/QR code/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Copy BTC address' }));
    expect(writeText).toHaveBeenCalledWith('bc1qrealaddress');
    expect(await screen.findByRole('status')).toHaveTextContent('BTC address copied');
  });

  it('makes no wallet request when crypto is disabled', () => {
    featureFlags.crypto = false;
    const fetchMock = vi.spyOn(globalThis, 'fetch');
    renderRoute('/app/wallet/receive', <ReceivePage />);

    expect(screen.getByRole('heading', { name: 'Crypto unavailable' })).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('validates, reviews, and submits a crypto withdrawal when banking is disabled', async () => {
    const user = userEvent.setup();
    featureFlags.banking = false;
    const successful = {
      id: 'txn_crypto', type: 'withdraw', title: 'Crypto withdrawal', amountKobo: 0,
      currency: 'BTC', status: 'successful', reference: 'DNR-CRYPTO-OK', createdAt: '2026-12-07T12:00:00Z',
    };
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.endsWith('/wallet')) return response({
        ngn: { balanceKobo: 0 },
        crypto: [{ asset: 'BTC', balance: '0.0048', address: 'bc1qrealaddress' }],
      });
      if (url.endsWith('/wallet/withdraw/crypto')) return response(successful);
      return response({ error: { message: 'Unexpected request' } });
    });
    renderRoute('/app/wallet/withdraw', <WithdrawPage />);

    await user.type(await screen.findByLabelText('Recipient BTC address'), 'bc1qrecipient');
    const amount = screen.getByLabelText('Amount (BTC)');
    await user.type(amount, '0.005');
    expect(screen.getByText('Amount exceeds your BTC balance.')).toBeInTheDocument();
    await user.clear(amount);
    await user.type(amount, '0.001');
    await user.click(screen.getByRole('button', { name: 'Review crypto withdrawal' }));
    expect(await screen.findByRole('dialog', { name: 'Confirm crypto withdrawal' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Confirm & withdraw' }));

    expect(await screen.findByRole('heading', { name: 'Withdrawal successful' })).toBeInTheDocument();
    expect(screen.getByText('Reference: DNR-CRYPTO-OK')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenLastCalledWith(
      'https://api.danirukexchange.com/api/v1/wallet/withdraw/crypto',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ asset: 'BTC', address: 'bc1qrecipient', amount: '0.001' }),
      }),
    );
    expect(fetchMock.mock.calls.every(([url]) => !String(url).endsWith('/wallet/bank-accounts'))).toBe(true);
  });
});
