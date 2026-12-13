import { getAuthToken, setAuthToken } from '@/lib/session';
import {
  forgotPassword,
  getSession,
  resendOtp,
  resetPassword,
  signIn,
  signOut,
  signUp,
  verifyOtp,
} from '@/data/auth';
import type { User } from '@/data/types';

const user: User = {
  id: 'user_001',
  fullName: 'Adebayo Okafor',
  email: 'adebayo@daniruk.app',
  avatarInitials: 'AO',
  referralCode: 'ADEBAYO2026',
  role: 'user',
};

function apiResponse(body: unknown, status = 200): Response {
  return new Response(body === null ? null : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

beforeEach(() => {
  setAuthToken(null);
});

describe('auth API adapter', () => {
  it('signs in with normalized credentials and stores the returned bearer token', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      apiResponse({ user, token: 'session-token' }),
    );

    await expect(signIn('  ADEBAYO@DANIRUK.APP  ', 'password123')).resolves.toEqual(user);

    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.danirukexchange.com/api/v1/auth/login',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ email: 'adebayo@daniruk.app', password: 'password123' }),
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      }),
    );
    expect(getAuthToken()).toBe('session-token');
  });

  it('signs up with normalized values and an optional referral without storing a token', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(apiResponse({ user }))
      .mockResolvedValueOnce(apiResponse({ user }));
    setAuthToken('existing-token');

    await expect(
      signUp('  Adebayo Okafor  ', ' ADEBAYO@DANIRUK.APP ', 'password123', ' FRIEND2026 '),
    ).resolves.toEqual(user);
    await signUp('Adebayo Okafor', 'adebayo@daniruk.app', 'password123', '   ');

    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      'https://api.danirukexchange.com/api/v1/auth/signup',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({
          fullName: 'Adebayo Okafor',
          email: 'adebayo@daniruk.app',
          password: 'password123',
          referralCode: 'FRIEND2026',
        }),
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      }),
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      'https://api.danirukexchange.com/api/v1/auth/signup',
      expect.objectContaining({
        body: JSON.stringify({
          fullName: 'Adebayo Okafor',
          email: 'adebayo@daniruk.app',
          password: 'password123',
        }),
      }),
    );
    expect(getAuthToken()).toBe('existing-token');
  });

  it('verifies and resends six-digit email codes with normalized values', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(apiResponse({ user, token: 'verified-token' }))
      .mockResolvedValueOnce(apiResponse(null));

    await expect(verifyOtp(' ADEBAYO@DANIRUK.APP ', ' 123456 ')).resolves.toEqual(user);
    await resendOtp(' ADEBAYO@DANIRUK.APP ');

    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      'https://api.danirukexchange.com/api/v1/auth/verify-otp',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ email: 'adebayo@daniruk.app', code: '123456' }),
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      }),
    );
    expect(getAuthToken()).toBe('verified-token');
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      'https://api.danirukexchange.com/api/v1/auth/resend-otp',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ email: 'adebayo@daniruk.app' }),
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      }),
    );
  });

  it('requests and completes a password reset without authenticating either request', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(apiResponse(null))
      .mockResolvedValueOnce(apiResponse(null));

    await forgotPassword(' ADEBAYO@DANIRUK.APP ');
    await resetPassword(' ADEBAYO@DANIRUK.APP ', ' 123456 ', 'newpassword123');

    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      'https://api.danirukexchange.com/api/v1/auth/forgot-password',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ email: 'adebayo@daniruk.app' }),
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      }),
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      'https://api.danirukexchange.com/api/v1/auth/reset-password',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({
          email: 'adebayo@daniruk.app',
          code: '123456',
          password: 'newpassword123',
        }),
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      }),
    );
    expect(getAuthToken()).toBeNull();
  });

  it('posts logout with the bearer token and clears local auth even when the request fails', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      apiResponse({ error: { message: 'Server unavailable' } }, 500),
    );
    setAuthToken('session-token');

    await expect(signOut()).rejects.toThrow('Server unavailable');

    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.danirukexchange.com/api/v1/auth/logout',
      expect.objectContaining({
        method: 'POST',
        headers: {
          Accept: 'application/json',
          Authorization: 'Bearer session-token',
        },
      }),
    );
    expect(getAuthToken()).toBeNull();
  });

  it('restores the current user with GET /auth/me only when a token exists', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(apiResponse({ user }));

    await expect(getSession()).resolves.toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();

    setAuthToken('session-token');
    await expect(getSession()).resolves.toEqual(user);
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.danirukexchange.com/api/v1/auth/me',
      expect.objectContaining({
        method: 'GET',
        headers: { Accept: 'application/json', Authorization: 'Bearer session-token' },
      }),
    );
  });
});
