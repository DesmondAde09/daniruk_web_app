import {
  getDataPlans,
  getDiscos,
  getNetworks,
  getServices,
  payBill,
  verifyElectricityMeter,
  withUpcomingFlights,
} from '@/data/services';

function response(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

describe('services API adapter', () => {
  it('loads the server catalogue and keeps one upcoming flights entry', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(response([
      { id: 'electricity', name: 'Electricity' },
      { id: 'airtime', name: 'Airtime' },
    ]));

    await expect(getServices()).resolves.toEqual([
      { id: 'electricity', name: 'Electricity', tagline: 'Prepaid & postpaid' },
      { id: 'airtime', name: 'Airtime', tagline: 'Top up your phone' },
    ]);
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.danirukexchange.com/api/v1/services',
      expect.objectContaining({ method: 'GET' }),
    );

    const airtime = { id: 'airtime' as const, name: 'Airtime', tagline: 'Top up your phone' };
    const flights = { id: 'flights' as const, name: 'Flights', tagline: 'Coming in a new update' };
    expect(withUpcomingFlights([airtime])).toEqual([flights, airtime]);
    expect(withUpcomingFlights([flights, airtime])).toEqual([flights, airtime]);
  });

  it('loads live networks, encoded data plans, discos, and meter verification', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(response([{ id: 'mtn', name: 'MTN' }]))
      .mockResolvedValueOnce(response([{ id: 'mtn-2gb', name: '2GB', priceKobo: 120000 }]))
      .mockResolvedValueOnce(response([{ id: 'ikedc', name: 'Ikeja Electric' }]))
      .mockResolvedValueOnce(response({ customerName: 'Adebayo Okafor' }));

    await getNetworks();
    await getDataPlans('mtn primary');
    await getDiscos();
    await expect(verifyElectricityMeter({
      discoId: 'ikedc', meterNumber: '01098765432', meterType: 'postpaid',
    })).resolves.toBe('Adebayo Okafor');

    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      'https://api.danirukexchange.com/api/v1/services/networks',
      'https://api.danirukexchange.com/api/v1/services/networks/mtn%20primary/data-plans',
      'https://api.danirukexchange.com/api/v1/services/discos',
      'https://api.danirukexchange.com/api/v1/services/electricity/verify-meter',
    ]);
    expect(fetchMock.mock.calls[3][1]).toEqual(expect.objectContaining({
      method: 'POST',
      body: JSON.stringify({ discoId: 'ikedc', meterNumber: '01098765432', meterType: 'postpaid' }),
    }));
  });

  it('posts integer kobo bill payments with provider metadata', async () => {
    const transaction = {
      id: 'txn_bill', type: 'airtime', title: 'MTN Airtime', amountKobo: -20000,
      currency: 'NGN', status: 'pending', reference: 'DNR-300002', createdAt: '2026-12-07T12:00:00Z',
    };
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(response(transaction, 201));

    await expect(payBill({
      type: 'airtime', amountKobo: 20000, meta: { network: 'mtn', phone: '08034561234' },
    })).resolves.toEqual(transaction);

    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.danirukexchange.com/api/v1/services/pay',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({
          type: 'airtime', amountKobo: 20000, meta: { network: 'mtn', phone: '08034561234' },
        }),
      }),
    );
  });
});
