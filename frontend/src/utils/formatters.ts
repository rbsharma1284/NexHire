import type { ApplicationStatus, EmploymentType, ExperienceLevel, InterviewStatus, JobStatus, WorkMode } from '../types';

export const formatSalaryRange = (min?: number, max?: number, currency = 'INR') => {
  if (!min && !max) return 'Competitive Compensation';
  const sym = currency === 'USD' ? '$' : '₹';
  const fmt = (val: number) => {
    if (currency === 'INR') {
      if (val >= 100000) return `${(val / 100000).toFixed(1)}L`;
      if (val >= 1000) return `${Math.round(val / 1000)}K`;
      return `${val}`;
    }
    if (val >= 1000) return `${Math.round(val / 1000)}k`;
    return `${val}`;
  };
  if (min && max) return `${sym}${fmt(min)} - ${sym}${fmt(max)} / yr`;
  if (min) return `From ${sym}${fmt(min)} / yr`;
  return `Up to ${sym}${fmt(max!)} / yr`;
};

export const formatRelativeDate = (iso?: string) => {
  if (!iso) return '';
  const date = new Date(iso);
  const diffMs = Date.now() - date.getTime();
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  if (diffHours < 1) return 'Just now';
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};

export const formatEnumLabel = (val: string) =>
  val
    .toLowerCase()
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');

export const applicationStatusMeta: Record<
  ApplicationStatus,
  { label: string; badgeClass: string; stepIndex: number }
> = {
  APPLIED: { label: 'Applied', badgeClass: 'bg-slate-100 text-slate-700 border-slate-200', stepIndex: 0 },
  UNDER_REVIEW: { label: 'Under Review', badgeClass: 'bg-blue-50 text-blue-700 border-blue-200', stepIndex: 1 },
  SHORTLISTED: { label: 'Shortlisted', badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200', stepIndex: 2 },
  INTERVIEW_SCHEDULED: { label: 'Interview Scheduled', badgeClass: 'bg-amber-50 text-amber-800 border-amber-200', stepIndex: 3 },
  SELECTED: { label: 'Selected', badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200', stepIndex: 4 },
  REJECTED: { label: 'Rejected', badgeClass: 'bg-rose-50 text-rose-700 border-rose-200', stepIndex: -1 },
};

export const interviewStatusMeta: Record<InterviewStatus, { label: string; badgeClass: string }> = {
  SCHEDULED: { label: 'Scheduled', badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  RESCHEDULED: { label: 'Rescheduled', badgeClass: 'bg-amber-50 text-amber-700 border-amber-200' },
  COMPLETED: { label: 'Completed', badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  CANCELLED: { label: 'Cancelled', badgeClass: 'bg-rose-50 text-rose-700 border-rose-200' },
};

export const jobStatusMeta: Record<JobStatus, { label: string; badgeClass: string }> = {
  ACTIVE: { label: 'Active', badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  PAUSED: { label: 'Paused', badgeClass: 'bg-amber-50 text-amber-700 border-amber-200' },
  CLOSED: { label: 'Closed', badgeClass: 'bg-slate-100 text-slate-600 border-slate-200' },
};

export const WORK_MODE_OPTIONS: { value: WorkMode; label: string }[] = [
  { value: 'REMOTE', label: 'Remote' },
  { value: 'HYBRID', label: 'Hybrid' },
  { value: 'ONSITE', label: 'On-site' },
];

export const EMPLOYMENT_TYPE_OPTIONS: { value: EmploymentType; label: string }[] = [
  { value: 'FULL_TIME', label: 'Full Time' },
  { value: 'INTERNSHIP', label: 'Internship' },
  { value: 'PART_TIME', label: 'Part Time' },
  { value: 'CONTRACT', label: 'Contract' },
];

export const EXPERIENCE_LEVEL_OPTIONS: { value: ExperienceLevel; label: string }[] = [
  { value: 'FRESHER', label: 'Fresher (0-1 yr)' },
  { value: 'JUNIOR', label: 'Junior (1-3 yrs)' },
  { value: 'MID', label: 'Mid-Level (3-6 yrs)' },
  { value: 'SENIOR', label: 'Senior (6+ yrs)' },
];
