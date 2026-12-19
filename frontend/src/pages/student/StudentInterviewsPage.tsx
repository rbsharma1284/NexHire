import React, { useEffect, useState } from 'react';
import { BookOpenCheck, CalendarClock, Clock, MapPin, User, Video } from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { PageLoader } from '../../components/LoadingSkeleton';
import { EmptyState } from '../../components/EmptyState';
import { InterviewPrepModal } from '../../components/InterviewPrepModal';
import { InterviewStatusBadge } from '../../components/StatusBadge';
import { studentApi } from '../../api/services';
import type { Interview } from '../../types';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage } from '../../api/client';

export const StudentInterviewsPage: React.FC = () => {
  const { showToast } = useToast();
  const [interviews, setInterviews] = useState<Interview[]>([]);
  const [loading, setLoading] = useState(true);
  const [prepJobId, setPrepJobId] = useState<number | null>(null);

  useEffect(() => {
    studentApi
      .interviews(0, 50)
      .then((res) => setInterviews(res.content))
      .catch((err) => showToast(extractErrorMessage(err), 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  return (
    <DashboardLayout title="Interview Schedule" subtitle="Join online meeting links and view round instructions from recruiters.">
      {loading ? (
        <PageLoader />
      ) : interviews.length === 0 ? (
        <EmptyState
          icon={CalendarClock}
          title="No interviews scheduled yet"
          description="Once a recruiter schedules an interview for your shortlisted application, it will appear here."
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {interviews.map((iv) => (
            <div key={iv.id} className="card-surface p-6 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-indigo-600">{iv.companyName}</p>
                  <h3 className="font-display text-lg font-bold text-slate-900">{iv.jobTitle}</h3>
                </div>
                <InterviewStatusBadge status={iv.status} />
              </div>

              <div className="space-y-2 rounded-xl bg-slate-50 p-4 text-xs text-slate-600">
                <p className="flex items-center gap-2 font-semibold text-slate-800">
                  <Clock className="h-4 w-4 text-indigo-600" />
                  {iv.scheduledDate} at {iv.startTime?.slice(0, 5)} ({iv.durationMinutes} mins)
                </p>
                <p className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-slate-400" />
                  Mode: {iv.mode} {iv.locationAddress ? `• ${iv.locationAddress}` : ''}
                </p>
                {iv.interviewerName && (
                  <p className="flex items-center gap-2">
                    <User className="h-4 w-4 text-slate-400" />
                    Interviewer: {iv.interviewerName}
                  </p>
                )}
              </div>

              {iv.notes && <p className="text-xs text-slate-600 leading-relaxed">{iv.notes}</p>}

              <div className="flex flex-wrap gap-2 pt-1">
                {iv.meetingLink && (
                  <a
                    href={iv.meetingLink}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-primary flex-1"
                  >
                    <Video className="h-4 w-4" /> Join Interview Room
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => setPrepJobId(iv.jobId)}
                  className="btn-secondary flex-1"
                >
                  <BookOpenCheck className="h-4 w-4 text-indigo-600" /> Prep Questions
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {prepJobId && <InterviewPrepModal jobId={prepJobId} onClose={() => setPrepJobId(null)} />}
    </DashboardLayout>
  );
};
