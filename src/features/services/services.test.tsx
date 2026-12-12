import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import {
  AirtimePage,
  DataPage,
  ElectricityPage,
  FlightsPage,
  ServicesIndexPage,
} from '@/features/services';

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

describe('services routed workflows', () => {
  it('shows only catalogued services plus upcoming flights', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(response([{ id: 'airtime', name: 'Airtime' }]));
    renderRoute('/app/services', <ServicesIndexPage />);

    const airtimeLink = await screen.findByRole('link', { name: /Airtime/ });
    expect(airtimeLink).toHaveAttribute('href', '/app/services/airtime');
    expect(airtimeLink.querySelector('[data-service-icon="mobile"]')).toBeInTheDocument();
    const flightsLink = screen.getByRole('link', { name: /Flights/ });
    expect(flightsLink).toHaveAttribute('href', '/app/services/flights');
    expect(flightsLink.querySelector('.lucide-plane')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Electricity/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Data/ })).not.toBeInTheDocument();
  });

  it('shows the flights announcement without any provider call', () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch');
    renderRoute('/app/services/flights', <FlightsPage />);

    expect(screen.getByRole('heading', { name: 'Flights are coming soon' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Book/i })).not.toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('blocks a direct airtime route when the service is not catalogued', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(response([]));
    renderRoute('/app/services/airtime', <AirtimePage />);

    expect(await screen.findByRole('heading', { name: 'Service unavailable' })).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.danirukexchange.com/api/v1/services',
      expect.anything(),
    );
  });

  it('validates phone and amount, reviews airtime, and shows the pending reference', async () => {
    const user = userEvent.setup();
    const pending = {
      id: 'txn_airtime', type: 'airtime', title: 'MTN Airtime', amountKobo: -5000,
      currency: 'NGN', status: 'pending', reference: 'DNR-AIRTIME-1', createdAt: '2026-12-07T12:00:00Z',
    };
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.endsWith('/services')) return response([{ id: 'airtime', name: 'Airtime' }]);
      if (url.endsWith('/services/networks')) return response([{ id: 'mtn', name: 'MTN' }]);
      if (url.endsWith('/wallet')) return response({ ngn: { balanceKobo: 500000 }, crypto: [] });
      if (url.endsWith('/services/pay')) return response(pending);
      return response({ error: { message: 'Unexpected request' } }, 500);
    });
    renderRoute('/app/services/airtime', <AirtimePage />);

    await user.selectOptions(await screen.findByLabelText('Network'), 'mtn');
    const phone = screen.getByLabelText('Phone number');
    await user.type(phone, '06034561234');
    expect(screen.getByText('Enter a valid 11-digit Nigerian mobile number.')).toBeInTheDocument();
    const amount = screen.getByLabelText('Airtime amount (NGN)');
    await user.type(amount, '49');
    expect(screen.getByText('Minimum airtime purchase is ₦50.')).toBeInTheDocument();
    await user.clear(amount);
    await user.type(amount, '5000.01');
    expect(screen.getByText('Amount exceeds your wallet balance.')).toBeInTheDocument();

    await user.clear(phone);
    await user.type(phone, '08034561234');
    await user.clear(amount);
    await user.type(amount, '50');
    await user.click(screen.getByRole('button', { name: 'Review airtime purchase' }));
    expect(await screen.findByRole('dialog', { name: 'Confirm airtime purchase' })).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(3);
    await user.click(screen.getByRole('button', { name: 'Confirm & pay' }));

    expect(await screen.findByRole('heading', { name: 'Airtime purchase initiated' })).toBeInTheDocument();
    expect(screen.getByText('Pending')).toBeInTheDocument();
    expect(screen.getByText('Reference: DNR-AIRTIME-1')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenLastCalledWith(
      'https://api.danirukexchange.com/api/v1/services/pay',
      expect.objectContaining({
        body: JSON.stringify({
          type: 'airtime', amountKobo: 5000, meta: { network: 'mtn', phone: '08034561234' },
        }),
      }),
    );
  });

  it('requires a server-priced data plan and preserves a failed provider outcome', async () => {
    const user = userEvent.setup();
    const failed = {
      id: 'txn_data', type: 'data', title: 'MTN Data', amountKobo: -120000,
      currency: 'NGN', status: 'failed', reference: 'DNR-DATA-FAILED', createdAt: '2026-12-07T12:00:00Z',
    };
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.endsWith('/services')) return response([{ id: 'data', name: 'Data' }]);
      if (url.endsWith('/services/networks')) return response([{ id: 'mtn', name: 'MTN' }]);
      if (url.endsWith('/services/networks/mtn/data-plans')) return response([
        { id: 'free', name: 'Promotional plan' },
        { id: 'mtn-2gb', name: '2GB — 30 days', priceKobo: 120000 },
      ]);
      if (url.endsWith('/services/pay')) return response(failed);
      return response({ error: { message: 'Unexpected request' } }, 500);
    });
    renderRoute('/app/services/data', <DataPage />);

    await screen.findByRole('option', { name: 'Promotional plan — price unavailable' });
    await user.selectOptions(await screen.findByLabelText('Data plan'), 'free');
    await user.type(screen.getByLabelText('Phone number'), '08034561234');
    expect(screen.getByRole('button', { name: 'Review data purchase' })).toBeDisabled();
    expect(fetchMock).toHaveBeenCalledTimes(3);

    await user.selectOptions(screen.getByLabelText('Data plan'), 'mtn-2gb');
    await user.click(screen.getByRole('button', { name: 'Review data purchase' }));
    expect(await screen.findByRole('dialog', { name: 'Confirm data purchase' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Confirm & pay' }));

    expect(await screen.findByRole('heading', { name: 'Data purchase failed' })).toBeInTheDocument();
    expect(screen.getByText('Failed')).toBeInTheDocument();
    expect(screen.getByText('Reference: DNR-DATA-FAILED')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenLastCalledWith(
      'https://api.danirukexchange.com/api/v1/services/pay',
      expect.objectContaining({
        body: JSON.stringify({
          type: 'data', amountKobo: 120000,
          meta: { network: 'mtn', plan: 'mtn-2gb', phone: '08034561234' },
        }),
      }),
    );
  });

  it('fetches plans for the newly selected network and clears the old plan', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.endsWith('/services')) return response([{ id: 'data', name: 'Data' }]);
      if (url.endsWith('/services/networks')) return response([{ id: 'mtn', name: 'MTN' }, { id: 'glo', name: 'Glo' }]);
      if (url.endsWith('/services/networks/mtn/data-plans')) {
        return response([{ id: 'mtn-2gb', name: 'MTN 2GB', priceKobo: 120000 }]);
      }
      if (url.endsWith('/services/networks/glo/data-plans')) {
        return response([{ id: 'glo-5gb', name: 'Glo 5GB', priceKobo: 200000 }]);
      }
      return response({ error: { message: 'Unexpected request' } }, 500);
    });
    renderRoute('/app/services/data', <DataPage />);

    await screen.findByRole('option', { name: 'MTN 2GB — ₦1,200.00' });
    await user.selectOptions(await screen.findByLabelText('Data plan'), 'mtn-2gb');
    await user.selectOptions(screen.getByLabelText('Network'), 'glo');

    expect(await screen.findByRole('option', { name: 'Glo 5GB — ₦2,000.00' })).toBeInTheDocument();
    expect(screen.getByLabelText('Data plan')).toHaveValue('');
    expect(screen.queryByRole('option', { name: /MTN 2GB/ })).not.toBeInTheDocument();
    expect(fetchMock).toHaveBeenLastCalledWith(
      'https://api.danirukexchange.com/api/v1/services/networks/glo/data-plans',
      expect.anything(),
    );
  });

  it('verifies an electricity meter before review and applies payment limits', async () => {
    const user = userEvent.setup();
    const successful = {
      id: 'txn_power', type: 'electricity', title: 'Ikeja Electric', amountKobo: -50000,
      currency: 'NGN', status: 'successful', reference: 'DNR-POWER-OK', createdAt: '2026-12-07T12:00:00Z',
    };
    let verificationAttempts = 0;
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.endsWith('/services')) return response([{ id: 'electricity', name: 'Electricity' }]);
      if (url.endsWith('/services/discos')) return response([{ id: 'ikedc', name: 'Ikeja Electric' }]);
      if (url.endsWith('/wallet')) return response({ ngn: { balanceKobo: 1000000 }, crypto: [] });
      if (url.endsWith('/services/electricity/verify-meter')) {
        verificationAttempts += 1;
        return verificationAttempts === 1
          ? response({ error: { message: 'Meter not found' } }, 422)
          : response({ customerName: 'Adebayo Okafor' });
      }
      if (url.endsWith('/services/pay')) return response(successful);
      return response({ error: { message: 'Unexpected request' } }, 500);
    });
    renderRoute('/app/services/electricity', <ElectricityPage />);

    const meter = await screen.findByLabelText('Meter number');
    await user.type(meter, '12345');
    expect(screen.getByText('Meter number must be 6 to 13 digits.')).toBeInTheDocument();
    const amount = screen.getByLabelText('Electricity amount (NGN)');
    await user.type(amount, '499');
    expect(screen.getByText('Minimum electricity payment is ₦500.')).toBeInTheDocument();
    await user.clear(amount);
    await user.type(amount, '10000.01');
    expect(screen.getByText('Amount exceeds your wallet balance.')).toBeInTheDocument();

    await user.clear(meter);
    await user.type(meter, '123456');
    await user.type(screen.getByLabelText('Recipient phone number'), '08034561234');
    await user.clear(amount);
    await user.type(amount, '500');
    await user.click(screen.getByRole('button', { name: 'Verify meter & review' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Meter not found');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(fetchMock.mock.calls.some(([url]) => String(url).endsWith('/services/pay'))).toBe(false);

    await user.click(screen.getByRole('button', { name: 'Verify meter & review' }));
    expect(await screen.findByRole('dialog', { name: 'Confirm electricity payment' })).toBeInTheDocument();
    expect(screen.getByText('Adebayo Okafor')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Confirm & pay' }));

    expect(await screen.findByRole('heading', { name: 'Electricity payment successful' })).toBeInTheDocument();
    expect(screen.getByText('Reference: DNR-POWER-OK')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenLastCalledWith(
      'https://api.danirukexchange.com/api/v1/services/pay',
      expect.objectContaining({
        body: JSON.stringify({
          type: 'electricity', amountKobo: 50000,
          meta: {
            disco: 'ikedc', meterNumber: '123456', meterType: 'prepaid',
            customerName: 'Adebayo Okafor', phone: '08034561234',
          },
        }),
      }),
    );
  });
});
