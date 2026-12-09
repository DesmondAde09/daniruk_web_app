import { apiFetch } from '@/lib/api';
import { setAuthToken } from '@/lib/session';

describe('API client', () => {
  it('sends JSON with the stored bearer token to the configured v1 API', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ balance: 120000 }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    setAuthToken('session-token');

    await expect(
      apiFetch<{ balance: number }>('/wallet/withdraw', {
        method: 'POST',
        body: { amountKobo: 120000 },
      }),
    ).resolves.toEqual({ balance: 120000 });

    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.danirukexchange.com/api/v1/wallet/withdraw',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ amountKobo: 120000 }),
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          Authorization: 'Bearer session-token',
        },
      }),
    );
  });

  it('clears an authenticated session even when a 401 body is not valid JSON', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('not-json', { status: 401 }));
    setAuthToken('expired-token');

    await expect(apiFetch('/wallet')).rejects.toThrow('The server returned an invalid response.');
    expect(localStorage.getItem('daniruk.session')).toBeNull();
  });

  it('does not let a late 401 from an old request clear a newer session', async () => {
    let respond!: (response: Response) => void;
    vi.spyOn(globalThis, 'fetch').mockReturnValue(new Promise<Response>((resolve) => { respond = resolve; }));
    setAuthToken('old-token');
    const request = apiFetch('/wallet');
    setAuthToken('new-token');
    respond(new Response(JSON.stringify({ error: { message: 'Expired' } }), { status: 401 }));

    await expect(request).rejects.toThrow('Expired');
    expect(localStorage.getItem('daniruk.session')).toBe('new-token');
  });

  it('uses backend error messages and preserves the HTTP status', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(
      JSON.stringify({ error: { message: 'Enter a valid account number.' } }),
      { status: 422 },
    ));

    await expect(apiFetch('/banks/resolve', { method: 'POST' })).rejects.toMatchObject({
      name: 'ApiError',
      status: 422,
      message: 'Enter a valid account number.',
    });
  });

  it('lets the browser set multipart boundaries and omits auth on public endpoints', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(null, { status: 204 }));
    const body = new FormData();
    body.set('kind', 'kyc-selfie');
    setAuthToken('private-token');

    await apiFetch('/files', { method: 'POST', body });
    const [, multipartRequest] = fetchMock.mock.calls[0];
    expect(multipartRequest?.headers).toEqual({
      Accept: 'application/json',
      Authorization: 'Bearer private-token',
    });
    expect(multipartRequest?.body).toBe(body);

    await apiFetch('/auth/login', { method: 'POST', auth: false, body: {} });
    const [, publicRequest] = fetchMock.mock.calls[1];
    expect(publicRequest?.headers).toEqual({
      Accept: 'application/json',
      'Content-Type': 'application/json',
    });
  });
});
