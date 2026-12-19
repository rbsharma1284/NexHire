import React from 'react';
import { Sparkles } from 'lucide-react';
import type { ApplicationStatus, InterviewStatus, JobStatus } from '../types';
import { applicationStatusMeta, interviewStatusMeta, jobStatusMeta } from '../utils/formatters';

export const ApplicationStatusBadge: React.FC<{ status: ApplicationStatus }> = ({ status }) => {
  const meta = applicationStatusMeta[status] ?? {
    label: status,
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
  };
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.badgeClass}`}>
      {meta.label}
    </span>
  );
};

export const InterviewStatusBadge: React.FC<{ status: InterviewStatus }> = ({ status }) => {
  const meta = interviewStatusMeta[status];
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.badgeClass}`}>
      {meta.label}
    </span>
  );
};

export const JobStatusBadge: React.FC<{ status: JobStatus }> = ({ status }) => {
  const meta = jobStatusMeta[status];
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.badgeClass}`}>
      {meta.label}
    </span>
  );
};

export const MatchBadge: React.FC<{ score?: number | null }> = ({ score }) => {
  if (score === null || score === undefined) return null;
  const tone =
    score >= 75
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
      : score >= 45
      ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
      : 'bg-slate-100 text-slate-600 border-slate-200';
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${tone}`}>
      <Sparkles className="h-3 w-3" />
      {score}% Match
    </span>
  );
};
