import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useSearchParams } from 'react-router-dom';
import { ForgotPasswordPage } from '@/features/auth/ForgotPasswordPage';

function LoginProbe() {
  const [searchParams] = useSearchParams();
  return (
    <div>
      <h1>Good to see you again</h1>
      <span data-testid="login-next">{searchParams.get('next')}</span>
    </div>
  );
}

function renderForgotPassword() {
  return render(
    <MemoryRouter initialEntries={['/forgot-password?next=%2Fapp%2Fservices%2Fairtime']}>
      <Routes>
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/login" element={<LoginProbe />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('ForgotPasswordPage', () => {
  it('validates and completes all three recovery stages before returning to login', async () => {
    const browser = userEvent.setup();
    const fetchMock = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));
    renderForgotPassword();

    await browser.type(screen.getByLabelText('Email address'), 'not-an-email');
    await browser.click(screen.getByRole('button', { name: 'Send reset code' }));
    expect(screen.getByText('Enter a valid email address')).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();

    await browser.clear(screen.getByLabelText('Email address'));
    await browser.type(screen.getByLabelText('Email address'), ' ADEBAYO@DANIRUK.APP ');
    await browser.click(screen.getByRole('button', { name: 'Send reset code' }));
    expect(await screen.findByRole('heading', { name: 'Choose a new password' })).toBeInTheDocument();
    expect(screen.getByText(/adebayo@daniruk\.app/)).toBeInTheDocument();

    await browser.type(screen.getByLabelText('6-digit code'), '123');
    await browser.type(screen.getByLabelText('New password'), 'short');
    await browser.click(screen.getByRole('button', { name: 'Reset password' }));
    expect(screen.getByText('Enter the 6-digit code')).toBeInTheDocument();
    expect(screen.getByText('Password must be at least 8 characters')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledOnce();

    await browser.clear(screen.getByLabelText('6-digit code'));
    await browser.type(screen.getByLabelText('6-digit code'), '123456');
    await browser.clear(screen.getByLabelText('New password'));
    await browser.type(screen.getByLabelText('New password'), 'newpassword123');
    await browser.click(screen.getByRole('button', { name: 'Reset password' }));

    expect(await screen.findByRole('heading', { name: 'Password reset' })).toBeInTheDocument();
    expect(screen.getByText(/Your password has been reset/)).toBeInTheDocument();
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      'https://api.danirukexchange.com/api/v1/auth/reset-password',
      expect.objectContaining({
        body: JSON.stringify({
          email: 'adebayo@daniruk.app',
          code: '123456',
          password: 'newpassword123',
        }),
      }),
    );

    await browser.click(screen.getByRole('button', { name: 'Back to log in' }));
    expect(await screen.findByRole('heading', { name: 'Good to see you again' })).toBeInTheDocument();
    expect(screen.getByTestId('login-next')).toHaveTextContent('/app/services/airtime');
  });
});
