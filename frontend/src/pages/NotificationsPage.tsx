import React, { useEffect, useState } from 'react';
import { Bell, CheckCheck, CircleDot } from 'lucide-react';
import { DashboardLayout } from '../components/DashboardLayout';
import { PageLoader } from '../components/LoadingSkeleton';
import { EmptyState } from '../components/EmptyState';
import { notificationsApi } from '../api/services';
import type { Notification } from '../types';
import { formatRelativeDate } from '../utils/formatters';
import { useToast } from '../context/ToastContext';
import { extractErrorMessage } from '../api/client';

export const NotificationsPage: React.FC = () => {
  const { showToast } = useToast();
  const [items, setItems] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    notificationsApi
      .list(0, 40)
      .then((res) => setItems(res.content))
      .catch((err) => showToast(extractErrorMessage(err), 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const handleMarkRead = async (id: number) => {
    try {
      const updated = await notificationsApi.markRead(id);
      setItems((prev) => prev.map((n) => (n.id === id ? updated : n)));
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleMarkAll = async () => {
    try {
      await notificationsApi.markAllRead();
      setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
      showToast('All notifications marked as read.', 'success');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  return (
    <DashboardLayout
      title="Notifications"
      subtitle="Stay updated on application decisions, interview invitations, and platform alerts."
      actions={
        items.some((n) => !n.isRead) ? (
          <button onClick={handleMarkAll} className="btn-secondary">
            <CheckCheck className="h-4 w-4" /> Mark All Read
          </button>
        ) : undefined
      }
    >
      {loading ? (
        <PageLoader />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="You're all caught up"
          description="Real-time alerts for application updates and interview invitations will appear here."
        />
      ) : (
        <div className="space-y-3">
          {items.map((n) => (
            <div
              key={n.id}
              onClick={() => !n.isRead && handleMarkRead(n.id)}
              className={`card-surface flex items-start justify-between gap-4 p-5 transition-colors ${
                !n.isRead ? 'border-indigo-200 bg-indigo-50/40 cursor-pointer hover:bg-indigo-50/70' : 'bg-white'
              }`}
            >
              <div className="flex items-start gap-3">
                <div className={`mt-1 ${n.isRead ? 'text-slate-300' : 'text-indigo-600'}`}>
                  <CircleDot className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">{n.title}</h3>
                  <p className="mt-1 text-sm text-slate-600">{n.message}</p>
                  <p className="mt-1.5 text-[11px] font-medium text-slate-400">
                    {n.type.replace(/_/g, ' ')} • {formatRelativeDate(n.createdAt)}
                  </p>
                </div>
              </div>
              {!n.isRead && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleMarkRead(n.id);
                  }}
                  className="rounded-lg border border-indigo-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-indigo-600 hover:bg-indigo-50 shrink-0"
                >
                  Mark Read
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
};
