import React, { useEffect, useState } from 'react';
import { CalendarClock, Clock, User, Video } from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { PageLoader } from '../../components/LoadingSkeleton';
import { EmptyState } from '../../components/EmptyState';
import { InterviewStatusBadge } from '../../components/StatusBadge';
import { recruiterApi } from '../../api/services';
import type { Interview, InterviewStatus } from '../../types';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage } from '../../api/client';

export const RecruiterInterviewsPage: React.FC = () => {
  const { showToast } = useToast();
  const [interviews, setInterviews] = useState<Interview[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    recruiterApi
      .interviews(0, 50)
      .then((res) => setInterviews(res.content))
      .catch((err) => showToast(extractErrorMessage(err), 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  const handleStatusChange = async (id: number, status: InterviewStatus) => {
    try {
      const updated = await recruiterApi.updateInterview(id, { status });
      setInterviews((prev) => prev.map((iv) => (iv.id === id ? updated : iv)));
      showToast(`Interview marked as ${status}.`, 'success');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  return (
    <DashboardLayout title="Interview Management" subtitle="Coordinate scheduled candidate rounds and update interview outcomes.">
      {loading ? (
        <PageLoader />
      ) : interviews.length === 0 ? (
        <EmptyState
          icon={CalendarClock}
          title="No interviews scheduled yet"
          description="Go to the Applicants page to schedule an interview with any candidate."
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {interviews.map((iv) => (
            <div key={iv.id} className="card-surface p-6 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-display text-lg font-bold text-slate-900">{iv.candidateName}</h3>
                  <p className="text-xs font-medium text-indigo-600">{iv.jobTitle}</p>
                  <p className="text-xs text-slate-500">{iv.candidateEmail}</p>
                </div>
                <InterviewStatusBadge status={iv.status} />
              </div>

              <div className="rounded-xl bg-slate-50 p-3.5 text-xs text-slate-600 space-y-1.5">
                <p className="flex items-center gap-2 font-semibold text-slate-800">
                  <Clock className="h-4 w-4 text-indigo-600" />
                  {iv.scheduledDate} at {iv.startTime?.slice(0, 5)} ({iv.durationMinutes} mins • {iv.mode})
                </p>
                {iv.interviewerName && (
                  <p className="flex items-center gap-2">
                    <User className="h-4 w-4 text-slate-400" /> Panel: {iv.interviewerName}
                  </p>
                )}
              </div>

              {iv.notes && <p className="text-xs text-slate-600">{iv.notes}</p>}

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                {iv.meetingLink ? (
                  <a href={iv.meetingLink} target="_blank" rel="noreferrer" className="btn-secondary px-3 py-1.5 text-xs">
                    <Video className="h-3.5 w-3.5" /> Open Link
                  </a>
                ) : (
                  <span />
                )}

                <select
                  value={iv.status}
                  onChange={(e) => handleStatusChange(iv.id, e.target.value as InterviewStatus)}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700"
                >
                  <option value="SCHEDULED">Scheduled</option>
                  <option value="RESCHEDULED">Rescheduled</option>
                  <option value="COMPLETED">Completed</option>
                  <option value="CANCELLED">Cancelled</option>
                </select>
              </div>
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
};
