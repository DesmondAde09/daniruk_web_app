import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { apiFetch } from '@/lib/api';
import { ReferralsPage } from '@/features/referrals';

vi.mock('@/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api')>();
  return { ...actual, apiFetch: vi.fn() };
});

const mockedApiFetch = vi.mocked(apiFetch);
const writeText = vi.fn();

describe('referrals', () => {
  beforeEach(() => {
    mockedApiFetch.mockReset().mockResolvedValue({ code: 'AMARA24', invitedCount: 4, earnedKobo: 250000 });
    writeText.mockReset().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    Object.defineProperty(navigator, 'share', { configurable: true, value: undefined });
  });

  it('shows the live summary and falls back to copying the invite when native share is unavailable', async () => {
    const user = userEvent.setup();
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    Object.defineProperty(navigator, 'share', { configurable: true, value: undefined });
    render(<ReferralsPage />);

    expect(await screen.findByText('AMARA24')).toBeInTheDocument();
    expect(screen.getByText('4')).toBeInTheDocument();
    expect(screen.getByText('₦2,500.00')).toBeInTheDocument();
    expect(mockedApiFetch).toHaveBeenCalledWith('/referrals/summary');

    await user.click(screen.getByRole('button', { name: 'Share invite' }));
    expect(writeText).toHaveBeenCalledWith(expect.stringContaining('/signup?ref=AMARA24'));
    expect(await screen.findByRole('status')).toHaveTextContent('Invite link copied');

    await user.click(screen.getByRole('button', { name: 'Copy code' }));
    expect(writeText).toHaveBeenCalledWith('AMARA24');
    expect(screen.getByRole('status')).toHaveTextContent('Referral code copied');
  });

  it('uses native sharing when the browser provides it', async () => {
    const user = userEvent.setup();
    const share = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'share', { configurable: true, value: share });
    render(<ReferralsPage />);

    await user.click(await screen.findByRole('button', { name: 'Share invite' }));

    expect(share).toHaveBeenCalledWith(expect.objectContaining({
      title: 'Join me on Daniruk',
      url: expect.stringContaining('/signup?ref=AMARA24'),
    }));
    expect(writeText).not.toHaveBeenCalled();
    expect(screen.getByRole('status')).toHaveTextContent('Invite shared');
  });

  it('reports clipboard failures instead of claiming the invite was shared', async () => {
    const user = userEvent.setup();
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    Object.defineProperty(navigator, 'share', { configurable: true, value: undefined });
    writeText.mockRejectedValue(new Error('Permission denied'));
    render(<ReferralsPage />);

    await user.click(await screen.findByRole('button', { name: 'Share invite' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Could not share the invite');
  });
});
