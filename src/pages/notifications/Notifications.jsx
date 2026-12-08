import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, Check } from 'lucide-react';
import { useNotifications } from '../../hooks/useNotifications';
import { useAuth } from '../../hooks/useAuth';
import { NOTIFICATION_TYPES } from '../../utils/constants';
import { formatRelativeTime } from '../../utils/dateUtils';
import PageHeader from '../../components/layout/PageHeader';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import EmptyState from '../../components/common/EmptyState';
import LoadingSpinner from '../../components/common/LoadingSpinner';

export function Notifications() {
  const { isDemo } = useAuth();
  const { notifications, unreadCount, loading, markAsRead, markAllAsRead } = useNotifications();
  const navigate = useNavigate();

  const [readFilter, setReadFilter] = useState('ALL'); // ALL | UNREAD | READ
  const [typeFilter, setTypeFilter] = useState('ALL');

  const filtered = useMemo(() => {
    return notifications.filter((n) => {
      const matchesRead =
        readFilter === 'ALL' ||
        (readFilter === 'UNREAD' && !n.isRead) ||
        (readFilter === 'READ' && n.isRead);
      const matchesType = typeFilter === 'ALL' || n.type === typeFilter;
      return matchesRead && matchesType;
    });
  }, [notifications, readFilter, typeFilter]);

  if (loading) return <LoadingSpinner label="Loading notifications..." />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notifications Center"
        description={
          isDemo
            ? 'In-app prototype notifications (Firestore real-time listeners activate in Firebase Mode).'
            : 'Real-time operational notifications synced via Cloud Firestore.'
        }
        actions={
          unreadCount > 0 && (
            <Button variant="secondary" size="sm" icon={CheckCheck} onClick={markAllAsRead}>
              Mark All Read ({unreadCount})
            </Button>
          )
        }
      />

      <div className="flex flex-wrap gap-3">
        <select
          value={readFilter}
          onChange={(e) => setReadFilter(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
        >
          <option value="ALL">All Notifications</option>
          <option value="UNREAD">Unread Only ({unreadCount})</option>
          <option value="READ">Read</option>
        </select>

        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
        >
          <option value="ALL">All Types</option>
          {NOTIFICATION_TYPES.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No notifications match your filter"
          description="Operational alerts for tasks, approvals, and maintenance will appear here."
        />
      ) : (
        <div className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
          {filtered.map((n) => (
            <div
              key={n.id}
              className={`flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between transition-colors ${
                !n.isRead ? 'bg-blue-50/40 dark:bg-blue-950/20' : ''
              }`}
            >
              <div
                onClick={async () => {
                  if (!n.isRead) await markAsRead(n.id);
                  if (n.relatedPath) navigate(n.relatedPath);
                }}
                className="cursor-pointer space-y-1 min-w-0"
              >
                <div className="flex flex-wrap items-center gap-2">
                  {!n.isRead && <span className="h-2 w-2 rounded-full bg-blue-600" />}
                  <span className="text-sm font-semibold text-slate-900 dark:text-white">
                    {n.title}
                  </span>
                  <Badge tone={n.type.includes('overdue') || n.type.includes('rejected') ? 'danger' : 'info'}>
                    {n.type}
                  </Badge>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400">{n.message}</p>
                <p className="text-[11px] text-slate-400">{formatRelativeTime(n.createdAt)}</p>
              </div>

              {!n.isRead && (
                <Button
                  variant="ghost"
                  size="xs"
                  icon={Check}
                  onClick={() => markAsRead(n.id)}
                  className="shrink-0"
                >
                  Mark read
                </Button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default Notifications;
