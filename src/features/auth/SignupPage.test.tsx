import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useSearchParams } from 'react-router-dom';
import { SignupPage } from '@/features/auth/SignupPage';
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

function OtpProbe() {
  const [searchParams] = useSearchParams();
  return (
    <div>
      <h1>Check your email</h1>
      <p>{searchParams.get('email')}</p>
      <span data-testid="otp-next">{searchParams.get('next')}</span>
    </div>
  );
}

beforeEach(() => {
  setAuthToken(null);
});

function renderSignup(entry = '/signup') {
  return render(
    <MemoryRouter initialEntries={[entry]}>
      <Routes>
        <Route path="/signup" element={<SignupPage />} />
        <Route path="/otp" element={<OtpProbe />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('SignupPage', () => {
  it('uses a safe destination and validates that full name contains first and last name', async () => {
    const browser = userEvent.setup();
    const fetchMock = vi.spyOn(globalThis, 'fetch');
    renderSignup('/signup?next=https%3A%2F%2Fevil.example');

    expect(screen.getByRole('heading', { name: 'Create your account' })).toBeInTheDocument();
    expect(screen.getByRole('form', { name: 'Sign up' })).toHaveAttribute(
      'data-destination',
      '/app',
    );

    await browser.type(screen.getByLabelText('Full name'), 'Adebayo');
    await browser.type(screen.getByLabelText('Email address'), 'adebayo@daniruk.app');
    await browser.type(screen.getByLabelText('Password'), 'password123');
    await browser.click(screen.getByRole('button', { name: 'Create account' }));

    expect(screen.getByText('Enter your first and last name')).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('prefills a referral code carried by a shared invite link', () => {
    renderSignup('/signup?ref=FRIEND2026');
    expect(screen.getByLabelText('Referral code (optional)')).toHaveValue('FRIEND2026');
  });

  it('signs up with an optional referral and routes to OTP with email and intended destination', async () => {
    const browser = userEvent.setup();
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ user }), { status: 200 }),
    );
    renderSignup('/signup?next=%2Fapp%2Fservices%2Fairtime');

    await browser.type(screen.getByLabelText('Full name'), '  Adebayo Okafor  ');
    await browser.type(screen.getByLabelText('Email address'), ' ADEBAYO@DANIRUK.APP ');
    await browser.type(screen.getByLabelText('Password'), 'password123');
    await browser.type(screen.getByLabelText('Referral code (optional)'), ' FRIEND2026 ');
    await browser.click(screen.getByRole('button', { name: 'Create account' }));

    expect(await screen.findByRole('heading', { name: 'Check your email' })).toBeInTheDocument();
    expect(screen.getByText('adebayo@daniruk.app')).toBeInTheDocument();
    expect(screen.getByTestId('otp-next')).toHaveTextContent('/app/services/airtime');
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.danirukexchange.com/api/v1/auth/signup',
      expect.objectContaining({
        body: JSON.stringify({
          fullName: 'Adebayo Okafor',
          email: 'adebayo@daniruk.app',
          password: 'password123',
          referralCode: 'FRIEND2026',
        }),
      }),
    );
  });
});
