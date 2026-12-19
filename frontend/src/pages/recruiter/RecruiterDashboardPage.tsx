import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Briefcase,
  CalendarClock,
  CheckCircle2,
  Eye,
  PlusCircle,
  Users,
} from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { PageLoader } from '../../components/LoadingSkeleton';
import { ApplicationStatusBadge, JobStatusBadge, MatchBadge } from '../../components/StatusBadge';
import { recruiterApi } from '../../api/services';
import type { RecruiterDashboard } from '../../types';
import { formatRelativeDate } from '../../utils/formatters';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage } from '../../api/client';

export const RecruiterDashboardPage: React.FC = () => {
  const { showToast } = useToast();
  const [data, setData] = useState<RecruiterDashboard | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    recruiterApi
      .dashboard()
      .then(setData)
      .catch((err) => showToast(extractErrorMessage(err), 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  if (loading || !data) {
    return (
      <DashboardLayout title="Recruiter Dashboard">
        <PageLoader />
      </DashboardLayout>
    );
  }

  const maxApplicants = Math.max(1, ...data.jobPerformance.map((j) => j.applicantsCount));

  return (
    <DashboardLayout
      title={`Recruiter Suite — ${data.profile.company?.name || 'Complete Company Setup'}`}
      subtitle={`Welcome, ${data.profile.fullName} (${data.profile.designation || 'Recruiter'})`}
      actions={
        <Link to="/recruiter/jobs/new" className="btn-primary">
          <PlusCircle className="h-4 w-4" /> Post New Job
        </Link>
      }
    >
      {!data.profile.company && (
        <div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 p-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm font-semibold text-amber-900">
            Set up your Company Profile before publishing your first job listing.
          </p>
          <Link to="/recruiter/company" className="btn-primary text-xs">
            Configure Company
          </Link>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: 'Active Jobs', value: data.activeJobsCount, icon: Briefcase, to: '/recruiter/jobs' },
          { label: 'Total Applicants', value: data.totalApplicants, icon: Users, to: '/recruiter/applicants' },
          { label: 'Shortlisted / Selected', value: data.shortlistedCount, icon: CheckCircle2, to: '/recruiter/applicants' },
          { label: 'Scheduled Interviews', value: data.scheduledInterviewsCount, icon: CalendarClock, to: '/recruiter/interviews' },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Link
              key={kpi.label}
              to={kpi.to}
              className="card-surface p-5 transition-all hover:-translate-y-0.5 hover:border-indigo-200"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <Icon className="h-5 w-5" />
              </div>
              <p className="mt-4 font-display text-2xl font-extrabold text-slate-900">{kpi.value}</p>
              <p className="text-xs font-medium text-slate-500">{kpi.label}</p>
            </Link>
          );
        })}
      </div>

      {/* Job Performance & Recent Applicants */}
      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section className="card-surface p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-base font-bold text-slate-900">Job Listing Performance</h2>
            <Link to="/recruiter/jobs" className="text-xs font-semibold text-indigo-600">
              Manage Jobs &rarr;
            </Link>
          </div>
          {data.jobPerformance.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">No jobs posted yet.</p>
          ) : (
            <div className="space-y-4">
              {data.jobPerformance.map((jp) => (
                <div key={jp.jobId} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <Link to={`/recruiter/applicants?jobId=${jp.jobId}`} className="font-bold text-slate-800 hover:text-indigo-600 truncate">
                      {jp.title}
                    </Link>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="inline-flex items-center gap-1 text-slate-500">
                        <Eye className="h-3.5 w-3.5" /> {jp.viewsCount}
                      </span>
                      <span className="font-bold text-indigo-600">{jp.applicantsCount} applicants</span>
                      <JobStatusBadge status={jp.status} />
                    </div>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-indigo-600 transition-all"
                      style={{ width: `${Math.max(jp.applicantsCount > 0 ? 8 : 2, (jp.applicantsCount / maxApplicants) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="card-surface p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-base font-bold text-slate-900">Recent Applications</h2>
            <Link to="/recruiter/applicants" className="text-xs font-semibold text-indigo-600">
              Review All <ArrowRight className="inline h-3.5 w-3.5" />
            </Link>
          </div>
          {data.recentApplications.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">No candidate applications received yet.</p>
          ) : (
            <div className="space-y-3">
              {data.recentApplications.map((app) => (
                <div key={app.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/60 p-3.5">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-bold text-slate-900">{app.candidate.fullName}</p>
                      <MatchBadge score={app.matchScore} />
                    </div>
                    <p className="text-xs text-slate-500">
                      {app.jobTitle} • {formatRelativeDate(app.appliedAt)}
                    </p>
                  </div>
                  <ApplicationStatusBadge status={app.status} />
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </DashboardLayout>
  );
};
