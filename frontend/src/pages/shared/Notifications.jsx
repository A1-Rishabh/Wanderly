import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import DashboardLayout from '../../components/layout/DashboardLayout.jsx';
import Button from '../../components/ui/Button.jsx';
import { EmptyState } from '../../components/ui/Feedback.jsx';
import { Skeleton } from '../../components/ui/Feedback.jsx';
import { BellIcon } from '../../components/ui/Icons.jsx';
import { useToast } from '../../components/ui/Toast.jsx';
import { formatDate } from '../../utils/format.js';
import {
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../../services/api.js';

const Notifications = () => {
  const [filter, setFilter] = useState('all');
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  useEffect(() => {
    setLoading(true);
    listNotifications({ limit: 30 })
      .then((res) => {
        setNotifications(res.data.notifications || []);
        setUnreadCount(res.meta?.unreadCount || 0);
      })
      .catch((err) => showToast(err.message || 'Failed to load notifications', 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  const handleMarkRead = async (id) => {
    try {
      await markNotificationRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, readAt: new Date().toISOString() } : n))
      );
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch (err) {
      showToast(err.message || 'Failed to mark read', 'error');
    }
  };

  const handleMarkAll = async () => {
    try {
      await markAllNotificationsRead();
      setNotifications((prev) =>
        prev.map((n) => ({ ...n, readAt: n.readAt || new Date().toISOString() }))
      );
      setUnreadCount(0);
      showToast('All notifications marked as read', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to mark all read', 'error');
    }
  };

  const visible =
    filter === 'unread' ? notifications.filter((n) => !n.readAt) : notifications;

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-ink">
              Notifications ({unreadCount} unread)
            </h1>
            <p className="text-sm text-muted">
              Real-time in-app alerts for bookings, approvals, and reviews.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {['all', 'unread'].map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold capitalize ${
                  filter === tab
                    ? 'bg-primary text-white'
                    : 'border border-subtle-border bg-surface text-muted hover:text-ink'
                }`}
              >
                {tab}
              </button>
            ))}
            {unreadCount > 0 && (
              <Button variant="outline" size="sm" onClick={handleMarkAll}>
                Mark all read
              </Button>
            )}
          </div>
        </div>

        {loading ? (
          <Skeleton className="h-48 w-full" />
        ) : visible.length === 0 ? (
          <EmptyState title="No notifications" description="You're all caught up!" />
        ) : (
          <div className="space-y-3">
            {visible.map((n) => (
              <div
                key={n._id}
                className={`card flex flex-wrap items-center justify-between gap-3 p-4 ${
                  !n.readAt ? 'border-l-4 border-primary' : 'opacity-75'
                }`}
              >
                <div className="flex items-start gap-3">
                  <span
                    className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                      !n.readAt ? 'bg-primary/10 text-primary' : 'bg-canvas text-muted'
                    }`}
                  >
                    <BellIcon />
                  </span>
                  <div className="space-y-1">
                    <p className="text-sm font-medium text-ink">{n.message}</p>
                    <p className="text-xs text-muted">
                      {formatDate(n.createdAt)} • {n.readAt ? 'Read' : 'Unread'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {n.link && (
                    <Link to={n.link}>
                      <Button size="sm" variant="outline">Open</Button>
                    </Link>
                  )}
                  {!n.readAt && (
                    <Button size="sm" onClick={() => handleMarkRead(n._id)}>
                      Mark Read
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default Notifications;
