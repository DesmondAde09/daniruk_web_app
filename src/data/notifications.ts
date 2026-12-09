import { apiFetch } from '@/lib/api';
import type { AppNotification, ID } from '@/data/types';

export function getNotifications(): Promise<AppNotification[]> {
  return apiFetch<AppNotification[]>('/notifications');
}

export async function getUnreadCount(): Promise<number> {
  const data = await apiFetch<{ count: number }>('/notifications/unread-count');
  return data.count;
}

export async function markRead(id: ID): Promise<void> {
  await apiFetch<null>(`/notifications/${encodeURIComponent(id)}/read`, { method: 'POST' });
}

export async function markAllRead(): Promise<void> {
  await apiFetch<null>('/notifications/read-all', { method: 'POST' });
}
