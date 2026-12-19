import React from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Bookmark,
  Briefcase,
  Building2,
  CheckCircle2,
  Clock,
  ExternalLink,
  IndianRupee,
  MapPin,
} from 'lucide-react';
import type { Job } from '../types';
import { formatEnumLabel, formatRelativeDate, formatSalaryRange } from '../utils/formatters';
import { MatchBadge } from './StatusBadge';

interface JobCardProps {
  job: Job;
  onToggleSave?: (jobId: number) => void;
  saving?: boolean;
}

export const JobCard: React.FC<JobCardProps> = ({ job, onToggleSave, saving }) => {
  const initials = job.company?.name
    ? job.company.name
        .split(' ')
        .slice(0, 2)
        .map((s) => s[0])
        .join('')
        .toUpperCase()
    : 'SH';

  return (
    <div className="card-surface group relative flex flex-col justify-between p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-card">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-slate-900 to-indigo-700 font-display text-sm font-bold text-white shadow-sm">
              {job.company?.logoUrl ? (
                <img src={job.company.logoUrl} alt={job.company.name} className="h-12 w-12 rounded-xl object-cover" />
              ) : (
                initials
              )}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                <Building2 className="h-3.5 w-3.5 text-indigo-500 shrink-0" />
                <span className="truncate">{job.company?.name}</span>
                {job.company?.verified && <CheckCircle2 className="h-3.5 w-3.5 text-indigo-600 shrink-0" />}
              </div>
              <Link
                to={`/jobs/${job.id}`}
                className="mt-0.5 block truncate font-display text-base font-bold text-slate-900 transition-colors group-hover:text-indigo-600"
              >
                {job.title}
              </Link>
            </div>
          </div>

          {onToggleSave && (
            <button
              type="button"
              disabled={saving}
              onClick={() => onToggleSave(job.id)}
              aria-label={job.saved ? 'Remove from saved jobs' : 'Save job'}
              className={`rounded-xl border p-2 transition-colors ${
                job.saved
                  ? 'border-indigo-200 bg-indigo-50 text-indigo-600'
                  : 'border-slate-200 bg-white text-slate-400 hover:border-slate-300 hover:text-slate-700'
              }`}
            >
              <Bookmark className={`h-4 w-4 ${job.saved ? 'fill-indigo-600' : ''}`} />
            </button>
          )}
        </div>

        <div className="mt-3.5 flex flex-wrap items-center gap-2 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 font-medium">
            <MapPin className="h-3.5 w-3.5 text-slate-500" />
            {job.location}
          </span>
          <span className="inline-flex items-center gap-1 rounded-lg bg-indigo-50/70 px-2.5 py-1 font-medium text-indigo-700">
            <Briefcase className="h-3.5 w-3.5" />
            {formatEnumLabel(job.employmentType)}
          </span>
          <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-medium">
            {formatEnumLabel(job.workMode)}
          </span>
          {job.externalApplyUrl && (
            <span className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 font-semibold text-sky-700">
              <ExternalLink className="h-3 w-3" />
              {job.sourceType === 'LIVE_FEED' ? 'Live Tech Feed' : 'Official Career Site'}
            </span>
          )}
          <MatchBadge score={job.matchPercentage} />
          {job.eligibilityReason && (
            <span
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 font-semibold ${
                job.eligible === false
                  ? 'border-amber-200 bg-amber-50 text-amber-800'
                  : 'border-emerald-200 bg-emerald-50 text-emerald-700'
              }`}
            >
              {job.eligible === false ? <AlertTriangle className="h-3 w-3" /> : <CheckCircle2 className="h-3 w-3" />}
              {job.eligibilityReason}
            </span>
          )}
        </div>

        <p className="mt-3 line-clamp-2 text-sm text-slate-600 leading-relaxed">{job.description}</p>

        {job.skills && job.skills.length > 0 && (
          <div className="mt-3.5 flex flex-wrap gap-1.5">
            {job.skills.slice(0, 4).map((s) => (
              <span
                key={s.name}
                className="rounded-md border border-slate-200/80 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-700"
              >
                {s.name}
              </span>
            ))}
            {job.skills.length > 4 && (
              <span className="rounded-md bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-500">
                +{job.skills.length - 4} more
              </span>
            )}
          </div>
        )}
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3.5">
        <div>
          <p className="inline-flex items-center gap-1 text-sm font-bold text-slate-900">
            <IndianRupee className="h-3.5 w-3.5 text-slate-500" />
            {formatSalaryRange(job.salaryMin, job.salaryMax, job.currency).replace('₹', '')}
          </p>
          <p className="flex items-center gap-1 text-[11px] text-slate-400 mt-0.5">
            <Clock className="h-3 w-3" />
            Posted {formatRelativeDate(job.createdAt)}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {job.applied ? (
            <Link
              to="/student/applications"
              className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700"
            >
              Applied
            </Link>
          ) : (
            <Link to={`/jobs/${job.id}`} className="btn-primary px-3.5 py-1.5 text-xs">
              {job.externalApplyUrl ? 'Match & Apply ↗' : 'View & Apply'}
            </Link>
          )}
        </div>
      </div>
    </div>
  );
};
