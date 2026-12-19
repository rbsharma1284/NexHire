import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  CalendarPlus,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  Mail,
  MessageSquare,
  Search,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { PageLoader } from '../../components/LoadingSkeleton';
import { EmptyState } from '../../components/EmptyState';
import { ApplicationChatModal } from '../../components/ApplicationChatModal';
import { ApplicationStatusBadge, MatchBadge } from '../../components/StatusBadge';
import { recruiterApi } from '../../api/services';
import type { Application, ApplicationStatus, InterviewMode, Job } from '../../types';
import { formatRelativeDate } from '../../utils/formatters';
import { useToast } from '../../context/ToastContext';
import { buildApiUrl, extractErrorMessage } from '../../api/client';

const STATUS_OPTIONS: ApplicationStatus[] = [
  'APPLIED',
  'UNDER_REVIEW',
  'SHORTLISTED',
  'INTERVIEW_SCHEDULED',
  'SELECTED',
  'REJECTED',
];

export const RecruiterApplicantsPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const { showToast } = useToast();

  const [jobs, setJobs] = useState<Job[]>([]);
  const [applicants, setApplicants] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);

  const [jobId, setJobId] = useState<string>(searchParams.get('jobId') ?? '');
  const [statusFilter, setStatusFilter] = useState<ApplicationStatus | ''>('');
  const [search, setSearch] = useState('');

  // Selected candidate modal
  const [selectedApp, setSelectedApp] = useState<Application | null>(null);
  const [blindMode, setBlindMode] = useState(false);
  const [chatApp, setChatApp] = useState<Application | null>(null);
  const [notesDraft, setNotesDraft] = useState('');
  const [statusDraft, setStatusDraft] = useState<ApplicationStatus>('UNDER_REVIEW');

  // Schedule interview modal
  const [interviewApp, setInterviewApp] = useState<Application | null>(null);
  const [scheduledDate, setScheduledDate] = useState('');
  const [startTime, setStartTime] = useState('11:00');
  const [durationMinutes, setDurationMinutes] = useState('45');
  const [mode, setMode] = useState<InterviewMode>('ONLINE');
  const [meetingLink, setMeetingLink] = useState('https://meet.google.com/smarthire-interview');
  const [locationAddress, setLocationAddress] = useState('');
  const [interviewerName, setInterviewerName] = useState('');
  const [interviewNotes, setInterviewNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [jobsRes, appsRes] = await Promise.all([
        recruiterApi.myJobs(0, 50),
        recruiterApi.applicants({
          jobId: jobId ? Number(jobId) : '',
          status: statusFilter,
          search: search.trim() || undefined,
          page: 0,
          size: 50,
        }),
      ]);
      setJobs(jobsRes.content);
      setApplicants(appsRes.content);
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [jobId, statusFilter, search, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleQuickStatus = async (appId: number, status: ApplicationStatus, notes?: string) => {
    try {
      const updated = await recruiterApi.updateApplicantStatus(appId, { status, recruiterNotes: notes });
      setApplicants((prev) => prev.map((a) => (a.id === appId ? updated : a)));
      if (selectedApp?.id === appId) setSelectedApp(updated);
      showToast(`Candidate status updated to ${status.replace(/_/g, ' ')}.`, 'success');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleScheduleInterview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!interviewApp || !scheduledDate || !startTime) return;
    setSubmitting(true);
    try {
      await recruiterApi.scheduleInterview({
        applicationId: interviewApp.id,
        scheduledDate,
        startTime,
        durationMinutes: Number(durationMinutes) || 45,
        mode,
        meetingLink: mode === 'ONLINE' ? meetingLink : undefined,
        locationAddress: mode === 'ONSITE' ? locationAddress : undefined,
        interviewerName,
        notes: interviewNotes,
      });
      showToast(`Interview scheduled with ${interviewApp.candidate.fullName}!`, 'success');
      setInterviewApp(null);
      loadData();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout
      title="Applicants & Candidate Pipeline"
      subtitle="Screen candidates by skill match, inspect resumes, message applicants, and schedule interviews."
      actions={
        <button
          type="button"
          onClick={() => setBlindMode((prev) => !prev)}
          className={blindMode ? 'btn-primary text-xs' : 'btn-secondary text-xs'}
          title="Mask personal identity fields for merit-only screening"
        >
          {blindMode ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          {blindMode ? 'Blind Screening: ON' : 'Blind Screening: OFF'}
        </button>
      }
    >
      {/* Filter Bar */}
      <div className="card-surface p-4 mb-6 grid gap-3 md:grid-cols-4">
        <div className="relative md:col-span-2">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search candidate name, email, or job title..."
            className="input-field pl-10"
          />
        </div>
        <select value={jobId} onChange={(e) => setJobId(e.target.value)} className="input-field">
          <option value="">All My Job Listings</option>
          {jobs.map((j) => (
            <option key={j.id} value={j.id}>
              {j.title}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as ApplicationStatus | '')}
          className="input-field"
        >
          <option value="">All Statuses</option>
          {STATUS_OPTIONS.map((st) => (
            <option key={st} value={st}>
              {st.replace(/_/g, ' ')}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <PageLoader />
      ) : applicants.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No applicants found"
          description="Try clearing filters or wait for candidates to apply to your active job listings."
        />
      ) : (
        <div className="space-y-4">
          {applicants.map((app) => (
            <div key={app.id} className="card-surface p-5 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1.5 min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h3 className="font-display text-base font-bold text-slate-900">
                    {blindMode ? `Candidate #APP-${app.id}` : app.candidate.fullName}
                  </h3>
                  <MatchBadge score={app.matchScore} />
                  <ApplicationStatusBadge status={app.status} />
                </div>
                <p className="text-xs text-slate-500">
                  Applied for <strong className="text-slate-700">{app.jobTitle}</strong> •{' '}
                  {blindMode
                    ? `${app.candidate.experienceYears} yrs exp • Identity masked`
                    : `${app.candidate.degree || 'Graduate'} ${app.candidate.university ? `@ ${app.candidate.university}` : ''}`}{' '}
                  • {formatRelativeDate(app.appliedAt)}
                </p>
                {app.candidate.skills.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {app.candidate.skills.slice(0, 6).map((s) => (
                      <span key={s} className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                        {s}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {app.resumeId && !blindMode && (
                  <a
                    href={buildApiUrl(`/resumes/${app.resumeId}/download`)}
                    className="btn-secondary px-3 py-1.5 text-xs"
                  >
                    <Download className="h-3.5 w-3.5" /> Resume
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => setChatApp(app)}
                  className="btn-secondary px-3 py-1.5 text-xs"
                >
                  <MessageSquare className="h-3.5 w-3.5 text-indigo-600" /> Message
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedApp(app);
                    setStatusDraft(app.status);
                    setNotesDraft(app.recruiterNotes || '');
                  }}
                  className="btn-secondary px-3 py-1.5 text-xs"
                >
                  <UserCheck className="h-3.5 w-3.5" /> Review
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickStatus(app.id, 'SHORTLISTED')}
                  className="rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                >
                  Shortlist
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setInterviewApp(app);
                    setScheduledDate(new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0]);
                  }}
                  className="btn-primary px-3 py-1.5 text-xs"
                >
                  <CalendarPlus className="h-3.5 w-3.5" /> Schedule Interview
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Candidate Detail & Status Review Modal */}
      {selectedApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
          <div className="card-surface w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 space-y-5 animate-slide-up">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-display text-xl font-bold text-slate-900">
                  {blindMode ? `Candidate #APP-${selectedApp.id} (Blind Mode)` : selectedApp.candidate.fullName}
                </h3>
                <p className="text-xs text-slate-500 flex items-center gap-2 mt-0.5">
                  <Mail className="h-3.5 w-3.5" /> {blindMode ? 'Email hidden in Blind Screening Mode' : selectedApp.candidate.email}
                  {!blindMode && selectedApp.candidate.phone && ` • ${selectedApp.candidate.phone}`}
                </p>
              </div>
              <button onClick={() => setSelectedApp(null)} className="text-slate-400 hover:text-slate-700">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="rounded-xl bg-slate-50 p-4 text-xs space-y-1.5 text-slate-600">
              <p><strong>Headline:</strong> {selectedApp.candidate.headline || '—'}</p>
              <p><strong>Education:</strong> {blindMode ? 'Institution masked in Blind Screening Mode' : `${selectedApp.candidate.degree || '—'} • ${selectedApp.candidate.university || '—'}`} {selectedApp.candidate.cgpa ? `(CGPA: ${selectedApp.candidate.cgpa})` : ''}</p>
              <p><strong>Location &amp; Exp:</strong> {blindMode ? `${selectedApp.candidate.experienceYears} yrs` : `${selectedApp.candidate.location || '—'} • ${selectedApp.candidate.experienceYears} yrs`}</p>
              {!blindMode && (
                <div className="flex flex-wrap gap-3 pt-1">
                  {selectedApp.candidate.githubUrl && (
                    <a href={selectedApp.candidate.githubUrl} target="_blank" rel="noreferrer" className="text-indigo-600 font-semibold inline-flex items-center gap-1">
                      GitHub <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                  {selectedApp.candidate.linkedinUrl && (
                    <a href={selectedApp.candidate.linkedinUrl} target="_blank" rel="noreferrer" className="text-indigo-600 font-semibold inline-flex items-center gap-1">
                      LinkedIn <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              )}
            </div>

            {selectedApp.coverLetter && (
              <div>
                <p className="text-xs font-bold uppercase text-slate-500 mb-1">Cover Letter</p>
                <p className="rounded-xl border border-slate-200 p-3.5 text-sm text-slate-700 whitespace-pre-line">
                  {selectedApp.coverLetter}
                </p>
              </div>
            )}

            <div className="border-t border-slate-100 pt-4 space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Application Status</label>
                  <select
                    value={statusDraft}
                    onChange={(e) => setStatusDraft(e.target.value as ApplicationStatus)}
                    className="input-field"
                  >
                    {STATUS_OPTIONS.map((st) => (
                      <option key={st} value={st}>
                        {st.replace(/_/g, ' ')}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Recruiter Notes (Visible to Candidate)</label>
                <textarea
                  rows={2}
                  value={notesDraft}
                  onChange={(e) => setNotesDraft(e.target.value)}
                  className="input-field"
                  placeholder="Share evaluation feedback or next steps..."
                />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setSelectedApp(null)} className="btn-secondary">
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickStatus(selectedApp.id, statusDraft, notesDraft)}
                  className="btn-primary"
                >
                  Save Decision
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Schedule Interview Modal */}
      {interviewApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
          <div className="card-surface w-full max-w-lg p-6 space-y-4 animate-slide-up">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-display text-lg font-bold text-slate-900">Schedule Interview</h3>
                <p className="text-xs text-slate-500">
                  {interviewApp.candidate.fullName} • {interviewApp.jobTitle}
                </p>
              </div>
              <button onClick={() => setInterviewApp(null)} className="text-slate-400 hover:text-slate-700">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleScheduleInterview} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Date *</label>
                  <input type="date" required value={scheduledDate} onChange={(e) => setScheduledDate(e.target.value)} className="input-field" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Start Time *</label>
                  <input type="time" required value={startTime} onChange={(e) => setStartTime(e.target.value)} className="input-field" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Mode</label>
                  <select value={mode} onChange={(e) => setMode(e.target.value as InterviewMode)} className="input-field">
                    <option value="ONLINE">Online (Video)</option>
                    <option value="ONSITE">On-site</option>
                    <option value="PHONE">Phone</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Duration (mins)</label>
                  <input type="number" value={durationMinutes} onChange={(e) => setDurationMinutes(e.target.value)} className="input-field" />
                </div>
              </div>
              {mode === 'ONLINE' ? (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Meeting Link</label>
                  <input type="url" value={meetingLink} onChange={(e) => setMeetingLink(e.target.value)} className="input-field" />
                </div>
              ) : (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Office Address / Phone</label>
                  <input type="text" value={locationAddress} onChange={(e) => setLocationAddress(e.target.value)} className="input-field" />
                </div>
              )}
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Interviewer Name(s)</label>
                <input type="text" value={interviewerName} onChange={(e) => setInterviewerName(e.target.value)} placeholder="e.g. Vikram Malhotra" className="input-field" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Round Notes</label>
                <textarea rows={2} value={interviewNotes} onChange={(e) => setInterviewNotes(e.target.value)} placeholder="Topics to prepare..." className="input-field" />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setInterviewApp(null)} className="btn-secondary">Cancel</button>
                <button type="submit" disabled={submitting} className="btn-primary">
                  {submitting ? 'Scheduling...' : 'Confirm & Notify Candidate'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {chatApp && (
        <ApplicationChatModal
          applicationId={chatApp.id}
          title={blindMode ? `Candidate #APP-${chatApp.id}` : chatApp.candidate.fullName}
          subtitle={`${chatApp.jobTitle} • Direct Message`}
          onClose={() => setChatApp(null)}
        />
      )}
    </DashboardLayout>
  );
};
