import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, FileCheck2, MessageSquare } from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { PageLoader } from '../../components/LoadingSkeleton';
import { EmptyState } from '../../components/EmptyState';
import { ApplicationChatModal } from '../../components/ApplicationChatModal';
import { ApplicationStatusBadge, MatchBadge } from '../../components/StatusBadge';
import { studentApi } from '../../api/services';
import type { Application } from '../../types';
import { applicationStatusMeta, formatRelativeDate } from '../../utils/formatters';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage } from '../../api/client';

const STEPS = ['Applied', 'Under Review', 'Shortlisted', 'Interview', 'Selected'];

export const StudentApplicationsPage: React.FC = () => {
  const { showToast } = useToast();
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [chatApp, setChatApp] = useState<Application | null>(null);

  useEffect(() => {
    studentApi
      .applications(0, 50)
      .then((res) => setApplications(res.content))
      .catch((err) => showToast(extractErrorMessage(err), 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  return (
    <DashboardLayout
      title="My Applications"
      subtitle="Track real-time hiring decisions and stage progression across every application."
      actions={
        <Link to="/jobs" className="btn-primary">
          Find More Jobs
        </Link>
      }
    >
      {loading ? (
        <PageLoader />
      ) : applications.length === 0 ? (
        <EmptyState
          icon={FileCheck2}
          title="No applications submitted yet"
          description="Browse open roles and apply in one click with your parsed NexHire resume."
          action={
            <Link to="/jobs" className="btn-primary">
              Browse Openings
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {applications.map((app) => {
            const stepIdx = applicationStatusMeta[app.status].stepIndex;
            return (
              <div key={app.id} className="card-surface p-6 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <Link to={`/jobs/${app.jobId}`} className="font-display text-lg font-bold text-slate-900 hover:text-indigo-600 inline-flex items-center gap-1.5">
                        {app.jobTitle}
                        <ExternalLink className="h-4 w-4 text-slate-400" />
                      </Link>
                      <MatchBadge score={app.matchScore} />
                    </div>
                    <p className="mt-1 text-sm text-slate-600">
                      {app.companyName} • {app.jobLocation} • Applied {formatRelativeDate(app.appliedAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setChatApp(app)}
                      className="btn-secondary px-3 py-1.5 text-xs"
                    >
                      <MessageSquare className="h-3.5 w-3.5 text-indigo-600" /> Message Recruiter
                    </button>
                    <ApplicationStatusBadge status={app.status} />
                  </div>
                </div>

                {/* Progress Stepper */}
                {stepIdx >= 0 ? (
                  <div className="grid grid-cols-5 gap-2 pt-1">
                    {STEPS.map((label, idx) => {
                      const active = idx <= stepIdx;
                      return (
                        <div key={label} className="space-y-1.5">
                          <div className={`h-1.5 w-full rounded-full ${active ? 'bg-indigo-600' : 'bg-slate-200'}`} />
                          <p className={`text-[11px] font-semibold ${active ? 'text-indigo-700' : 'text-slate-400'}`}>
                            {label}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-700">
                    Application was not moved forward for this round. Keep applying to your top skill matches!
                  </div>
                )}

                {app.recruiterNotes && (
                  <div className="rounded-xl bg-slate-50 border border-slate-200/70 px-4 py-3 text-xs text-slate-600">
                    <span className="font-bold text-slate-800">Recruiter Feedback: </span>
                    {app.recruiterNotes}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {chatApp && (
        <ApplicationChatModal
          applicationId={chatApp.id}
          title={`${chatApp.jobTitle}`}
          subtitle={`Chat with ${chatApp.companyName} hiring team`}
          onClose={() => setChatApp(null)}
        />
      )}
    </DashboardLayout>
  );
};
