import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { apiFetch } from '@/lib/api';
import type { User } from '@/data/types';
import { ProfilePage } from '@/features/profile';

vi.mock('@/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api')>();
  return { ...actual, apiFetch: vi.fn() };
});

const logout = vi.fn();
let sessionUser: User;
vi.mock('@/features/auth/AuthProvider', () => ({
  useAuth: () => ({ user: sessionUser, status: 'signedIn', logout }),
}));

const mockedApiFetch = vi.mocked(apiFetch);

describe('profile', () => {
  beforeEach(() => {
    sessionUser = {
      id: 'u1',
      fullName: 'Amara Okafor',
      email: 'amara@example.com',
      avatarInitials: 'AO',
      referralCode: 'AMARA24',
      role: 'user',
    };
    logout.mockReset().mockResolvedValue(undefined);
    mockedApiFetch.mockReset().mockResolvedValue({ status: 'verified' });
  });

  it('shows session identity and live KYC, hides admin for customers, and confirms logout', async () => {
    const user = userEvent.setup();
    render(<MemoryRouter><ProfilePage /></MemoryRouter>);

    expect(screen.getByRole('heading', { name: 'Amara Okafor' })).toBeInTheDocument();
    expect(screen.getByText('amara@example.com')).toBeInTheDocument();
    expect(screen.getByText('AO')).toBeInTheDocument();
    expect(await screen.findByText('Verified')).toBeInTheDocument();
    expect(mockedApiFetch).toHaveBeenCalledWith('/kyc/status');
    expect(screen.getByRole('link', { name: /Identity verification/ })).toHaveAttribute('href', '/app/kyc');
    expect(screen.queryByRole('link', { name: /Operations admin/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Edit profile/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /^Security/ })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Contact support/ })).toHaveAttribute('href', expect.stringMatching(/^mailto:support@danirukexchange\.com/));
    expect(screen.getByRole('link', { name: /Delete account/ })).toHaveAttribute('href', '/support#account-deletion');

    await user.click(screen.getByRole('button', { name: 'Log out' }));
    expect(screen.getByRole('dialog', { name: 'Log out of Daniruk?' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Stay signed in' }));
    expect(logout).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Log out' }));
    await user.click(screen.getByRole('button', { name: 'Confirm logout' }));
    expect(logout).toHaveBeenCalledTimes(1);
  });

  it('shows the operations entry only when the session user is an admin', async () => {
    sessionUser = { ...sessionUser, role: 'admin' };
    render(<MemoryRouter><ProfilePage /></MemoryRouter>);

    expect(screen.getByRole('link', { name: /Operations admin/ })).toHaveAttribute('href', '/app/admin');
  });
});
