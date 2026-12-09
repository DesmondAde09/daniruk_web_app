import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { apiFetch } from '@/lib/api';
import type { AppNotification } from '@/data/types';
import { NotificationsPage } from '@/features/notifications';

vi.mock('@/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api')>();
  return { ...actual, apiFetch: vi.fn() };
});

const mockedApiFetch = vi.mocked(apiFetch);
const notifications: AppNotification[] = [
  { id: 'n1', title: 'Trade update', body: 'Your trade is being reviewed.', read: false, createdAt: '2026-12-07T10:00:00.000Z' },
  { id: 'n2', title: 'Welcome', body: 'Your account is ready.', read: true, createdAt: '2026-12-06T10:00:00.000Z' },
];

describe('notifications', () => {
  beforeEach(() => mockedApiFetch.mockReset());

  it('marks a notification read optimistically and rolls back with an error when the request fails', async () => {
    const user = userEvent.setup();
    let rejectRequest: (error: Error) => void = () => undefined;
    const request = new Promise<never>((_, reject) => { rejectRequest = reject; });
    mockedApiFetch.mockResolvedValueOnce(notifications).mockImplementationOnce(() => request);
    render(<NotificationsPage />);

    const item = await screen.findByRole('article', { name: 'Trade update' });
    expect(within(item).getByText('Unread')).toBeInTheDocument();
    await user.click(within(item).getByRole('button', { name: 'Mark "Trade update" as read' }));

    expect(within(item).queryByText('Unread')).not.toBeInTheDocument();
    expect(within(item).queryByRole('button', { name: 'Mark "Trade update" as read' })).not.toBeInTheDocument();

    await act(async () => { rejectRequest(new Error('Connection lost')); });
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not mark the notification as read');
    expect(within(item).getByText('Unread')).toBeInTheDocument();
    expect(mockedApiFetch).toHaveBeenNthCalledWith(2, '/notifications/n1/read', { method: 'POST' });
  });

  it('marks every notification as read through the read-all endpoint', async () => {
    const user = userEvent.setup();
    mockedApiFetch.mockResolvedValueOnce(notifications).mockResolvedValueOnce(null);
    render(<NotificationsPage />);

    await user.click(await screen.findByRole('button', { name: 'Mark all as read' }));

    expect(await screen.findByRole('status')).toHaveTextContent('All notifications marked as read');
    expect(screen.queryByText('Unread')).not.toBeInTheDocument();
    expect(mockedApiFetch).toHaveBeenNthCalledWith(2, '/notifications/read-all', { method: 'POST' });
  });
});
