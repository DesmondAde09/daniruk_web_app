import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '@/features/auth/AuthProvider';
import { LoginPage } from '@/features/auth/LoginPage';
import { getAuthToken, setAuthToken } from '@/lib/session';
import type { User } from '@/data/types';

const user: User = {
  id: 'user_001',
  fullName: 'Adebayo Okafor',
  email: 'adebayo@daniruk.app',
  avatarInitials: 'AO',
  referralCode: 'ADEBAYO2026',
  role: 'user',
};

function renderLogin(entry = '/login?next=%2Fapp%2Fservices%2Fairtime') {
  return render(
    <MemoryRouter initialEntries={[entry]}>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/app/services/airtime" element={<h1>Airtime</h1>} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  setAuthToken(null);
});

describe('LoginPage', () => {
  it('shows and hides the password, signs in, and returns to the intended route', async () => {
    const browser = userEvent.setup();
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ user, token: 'session-token' }), { status: 200 }),
    );
    renderLogin();

    const password = screen.getByLabelText('Password');
    await browser.type(screen.getByLabelText('Email address'), ' ADEBAYO@DANIRUK.APP ');
    await browser.type(password, 'password123');
    expect(password).toHaveAttribute('type', 'password');
    await browser.click(screen.getByRole('button', { name: 'Show password' }));
    expect(password).toHaveAttribute('type', 'text');
    await browser.click(screen.getByRole('button', { name: 'Hide password' }));
    expect(password).toHaveAttribute('type', 'password');
    await browser.click(screen.getByRole('button', { name: 'Log in securely' }));

    expect(await screen.findByRole('heading', { name: 'Airtime' })).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.danirukexchange.com/api/v1/auth/login',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ email: 'adebayo@daniruk.app', password: 'password123' }),
      }),
    );
    expect(getAuthToken()).toBe('session-token');
  });

  it('validates fields and shows a server rejection without navigating', async () => {
    const browser = userEvent.setup();
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ error: { message: 'Invalid email or password' } }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    renderLogin('/login?next=%2F%2Fevil.example');

    expect(screen.getByRole('form', { name: 'Log in' })).toHaveAttribute(
      'data-destination',
      '/app',
    );
    await browser.click(screen.getByRole('button', { name: 'Log in securely' }));
    expect(screen.getByText('Enter a valid email address')).toBeInTheDocument();
    expect(screen.getByText('Password is required')).toBeInTheDocument();

    await browser.type(screen.getByLabelText('Email address'), 'adebayo@daniruk.app');
    await browser.type(screen.getByLabelText('Password'), 'wrong-password');
    await browser.click(screen.getByRole('button', { name: 'Log in securely' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');
    expect(screen.getByRole('heading', { name: 'Good to see you again' })).toBeInTheDocument();
  });
});
