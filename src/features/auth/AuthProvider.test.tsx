import { render, screen, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AuthProvider, useAuth } from '@/features/auth/AuthProvider';
import { setAuthToken } from '@/lib/session';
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

function AuthState() {
  const { status, user: currentUser, login, logout } = useAuth();
  return (
    <div>
      <span>{status}</span>
      <span>{currentUser?.fullName ?? 'No user'}</span>
      <button onClick={() => void login('adebayo@daniruk.app', 'password123')}>Log in</button>
      <button onClick={() => void logout().catch(() => undefined)}>Log out</button>
    </div>
  );
}

beforeEach(() => {
  setAuthToken(null);
});

describe('AuthProvider', () => {
  it('restores a signed-in user from an existing bearer token', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(apiResponse({ user }));
    setAuthToken('session-token');

    render(<AuthProvider><AuthState /></AuthProvider>);

    expect(screen.getByText('loading')).toBeInTheDocument();
    expect(await screen.findByText('signedIn')).toBeInTheDocument();
    expect(screen.getByText('Adebayo Okafor')).toBeInTheDocument();
  });

  it('signs out locally when the API announces an unauthorized session', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(apiResponse({ user }));
    setAuthToken('session-token');
    render(<AuthProvider><AuthState /></AuthProvider>);
    expect(await screen.findByText('signedIn')).toBeInTheDocument();

    act(() => {
      window.dispatchEvent(new Event('daniruk:unauthorized'));
    });

    expect(screen.getByText('signedOut')).toBeInTheDocument();
    expect(screen.getByText('No user')).toBeInTheDocument();
  });

  it('updates auth state after login and cleans up locally after a failed logout', async () => {
    const browser = userEvent.setup();
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(apiResponse({ user, token: 'session-token' }))
      .mockResolvedValueOnce(apiResponse({ error: { message: 'Server unavailable' } }, 500));
    render(<AuthProvider><AuthState /></AuthProvider>);
    expect(await screen.findByText('signedOut')).toBeInTheDocument();

    await browser.click(screen.getByRole('button', { name: 'Log in' }));
    expect(await screen.findByText('signedIn')).toBeInTheDocument();
    expect(screen.getByText('Adebayo Okafor')).toBeInTheDocument();

    await browser.click(screen.getByRole('button', { name: 'Log out' }));
    expect(await screen.findByText('signedOut')).toBeInTheDocument();
    expect(screen.getByText('No user')).toBeInTheDocument();
    expect(localStorage.getItem('daniruk.session')).toBeNull();
  });
});
