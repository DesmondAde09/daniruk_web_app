import { useState } from 'react';
import { Bell, BellRing, Check, CheckCheck } from 'lucide-react';
import { Button, EmptyState, ErrorState, Loading, PageHeader } from '@/components/ui';
import { formatRelativeDate } from '@/lib/format';
import { getNotifications, markAllRead, markRead } from '@/data/notifications';
import type { AppNotification } from '@/data/types';
import { useAsync } from '@/hooks/useAsync';
import './notifications.css';

export function NotificationsPage() {
  const { data, error, loading, reload, setData } = useAsync(() => getNotifications());
  const [pendingIds, setPendingIds] = useState<Set<string>>(new Set());
  const [markingAll, setMarkingAll] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const unread = data?.filter((notification) => !notification.read).length ?? 0;

  async function updateOne(notification: AppNotification) {
    setPendingIds((current) => new Set(current).add(notification.id));
    setActionError(null);
    setSuccess(null);
    setData((current) => current?.map((item) => item.id === notification.id ? { ...item, read: true } : item) ?? current);
    try {
      await markRead(notification.id);
    } catch {
      setData((current) => current?.map((item) => item.id === notification.id ? { ...item, read: false } : item) ?? current);
      setActionError('Could not mark the notification as read. Your list has been restored; please try again.');
    } finally {
      setPendingIds((current) => {
        const next = new Set(current);
        next.delete(notification.id);
        return next;
      });
    }
  }

  async function updateAll() {
    if (!data) return;
    const snapshot = data;
    setMarkingAll(true);
    setActionError(null);
    setSuccess(null);
    setData(data.map((notification) => ({ ...notification, read: true })));
    try {
      await markAllRead();
      setSuccess('All notifications marked as read.');
    } catch {
      setData(snapshot);
      setActionError('Could not mark all notifications as read. Your list has been restored; please try again.');
    } finally {
      setMarkingAll(false);
    }
  }

  return (
    <div className="notifications-page">
      <PageHeader
        eyebrow={unread ? `${unread} unread ${unread === 1 ? 'update' : 'updates'}` : 'You’re up to date'}
        title="Notifications"
        description="Trade updates, account activity, and important news from Daniruk."
        action={unread > 0 ? (
          <Button variant="secondary" onClick={() => void updateAll()} loading={markingAll} disabled={pendingIds.size > 0}>
            <CheckCheck size={17} aria-hidden="true" /> Mark all as read
          </Button>
        ) : undefined}
      />
      {actionError && <div className="notification-action-message notification-action-message--error" role="alert">{actionError}</div>}
      {success && <div className="notification-action-message" role="status"><Check size={17} aria-hidden="true" />{success}</div>}
      <section className="notification-list" aria-label="Notifications list">
        {loading ? (
          <Loading label="Loading notifications…" />
        ) : error ? (
          <ErrorState message={error} onRetry={() => void reload()} />
        ) : data?.length ? (
          data.map((notification) => (
            <article
              key={notification.id}
              className={`notification-item ${notification.read ? '' : 'notification-item--unread'}`}
              aria-label={notification.title}
            >
              <span className="notification-item__icon">{notification.read ? <Bell size={21} aria-hidden="true" /> : <BellRing size={21} aria-hidden="true" />}</span>
              <div className="notification-item__content">
                <div className="notification-item__heading">
                  <h2>{notification.title}</h2>
                  {!notification.read && <span>Unread</span>}
                </div>
                <p>{notification.body}</p>
                <time dateTime={notification.createdAt}>{formatRelativeDate(notification.createdAt)}</time>
              </div>
              {!notification.read && (
                <button
                  type="button"
                  className="notification-item__mark"
                  onClick={() => void updateOne(notification)}
                  disabled={markingAll || pendingIds.has(notification.id)}
                  aria-label={`Mark "${notification.title}" as read`}
                >
                  <Check size={18} aria-hidden="true" />
                </button>
              )}
            </article>
          ))
        ) : (
          <EmptyState title="No notifications yet" message="Important account and transaction updates will appear here." />
        )}
      </section>
    </div>
  );
}
