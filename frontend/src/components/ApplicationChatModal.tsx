import React, { useEffect, useState } from 'react';
import { MessageSquare, Send, X } from 'lucide-react';
import { messagesApi } from '../api/services';
import type { ApplicationMessage } from '../types';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { extractErrorMessage } from '../api/client';
import { formatRelativeDate } from '../utils/formatters';

interface ApplicationChatModalProps {
  applicationId: number;
  title: string;
  subtitle: string;
  onClose: () => void;
}

export const ApplicationChatModal: React.FC<ApplicationChatModalProps> = ({
  applicationId,
  title,
  subtitle,
  onClose,
}) => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [messages, setMessages] = useState<ApplicationMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    setLoading(true);
    messagesApi
      .list(applicationId)
      .then(setMessages)
      .catch((err) => showToast(extractErrorMessage(err), 'error'))
      .finally(() => setLoading(false));
  }, [applicationId, showToast]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = draft.trim();
    if (!clean) return;
    setSending(true);
    try {
      const created = await messagesApi.send(applicationId, clean);
      setMessages((prev) => [...prev, created]);
      setDraft('');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
      <div className="card-surface flex w-full max-w-lg flex-col overflow-hidden animate-slide-up max-h-[85vh]">
        <div className="flex items-start justify-between border-b border-slate-100 bg-slate-900 px-5 py-4 text-white">
          <div className="flex items-center gap-2.5 min-w-0">
            <MessageSquare className="h-5 w-5 text-indigo-400 shrink-0" />
            <div className="min-w-0">
              <h3 className="truncate font-display text-base font-bold text-white">{title}</h3>
              <p className="truncate text-xs text-slate-300">{subtitle}</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-3 bg-slate-50/70 min-h-[260px]">
          {loading ? (
            <p className="text-center text-xs text-slate-400 py-10">Loading conversation...</p>
          ) : messages.length === 0 ? (
            <div className="text-center py-10 space-y-1">
              <p className="text-sm font-semibold text-slate-600">No messages yet</p>
              <p className="text-xs text-slate-400">
                Start a direct thread regarding interview slots, role details, or next steps.
              </p>
            </div>
          ) : (
            messages.map((m) => {
              const mine = m.senderUserId === user?.id;
              return (
                <div key={m.id} className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
                  <div
                    className={`max-w-[82%] rounded-2xl px-4 py-2.5 text-sm shadow-xs ${
                      mine
                        ? 'bg-indigo-600 text-white rounded-br-sm'
                        : 'bg-white border border-slate-200 text-slate-800 rounded-bl-sm'
                    }`}
                  >
                    <p className="whitespace-pre-wrap leading-relaxed">{m.content}</p>
                  </div>
                  <span className="mt-1 text-[10px] text-slate-400">
                    {mine ? 'You' : `${m.senderName} (${m.senderRole})`} • {formatRelativeDate(m.createdAt)}
                  </span>
                </div>
              );
            })
          )}
        </div>

        <form onSubmit={handleSend} className="flex items-center gap-2 border-t border-slate-200 bg-white p-3.5">
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Write a message..."
            className="input-field flex-1"
            maxLength={2000}
          />
          <button type="submit" disabled={sending || !draft.trim()} className="btn-primary px-4">
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
