import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '@/features/auth/AuthProvider';
import { OtpPage } from '@/features/auth/OtpPage';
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

function renderOtp(entry = '/otp?email=adebayo%40daniruk.app&next=%2Fapp%2Fservices%2Fairtime') {
  return render(
    <MemoryRouter initialEntries={[entry]}>
      <AuthProvider>
        <Routes>
          <Route path="/otp" element={<OtpPage />} />
          <Route path="/app/services/airtime" element={<h1>Airtime</h1>} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  setAuthToken(null);
});

describe('OtpPage', () => {
  it('auto-verifies six digits, stores the session, and returns to the intended route', async () => {
    const browser = userEvent.setup();
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ user, token: 'verified-token' }), { status: 200 }),
    );
    renderOtp();

    expect(screen.getByRole('heading', { name: 'Check your email' })).toBeInTheDocument();
    expect(screen.getByText(/adebayo@daniruk\.app/)).toBeInTheDocument();
    await browser.type(screen.getByLabelText('6-digit code'), '123456');

    expect(await screen.findByRole('heading', { name: 'Airtime' })).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.danirukexchange.com/api/v1/auth/verify-otp',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ email: 'adebayo@daniruk.app', code: '123456' }),
      }),
    );
    expect(getAuthToken()).toBe('verified-token');
  });

  it('resends the code and confirms when a new code has been sent', async () => {
    const browser = userEvent.setup();
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(null, { status: 204 }),
    );
    renderOtp();

    await browser.click(screen.getByRole('button', { name: 'Resend code' }));

    expect(await screen.findByRole('status')).toHaveTextContent('A new code has been sent');
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.danirukexchange.com/api/v1/auth/resend-otp',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ email: 'adebayo@daniruk.app' }),
      }),
    );
  });
});
