import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bookmark,
  Briefcase,
  CalendarClock,
  CheckCircle2,
  Clock,
  FileCheck2,
  Sparkles,
  UserCircle,
  Video,
} from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { PageLoader } from '../../components/LoadingSkeleton';
import { JobCard } from '../../components/JobCard';
import { ApplicationStatusBadge, InterviewStatusBadge } from '../../components/StatusBadge';
import { studentApi } from '../../api/services';
import type { StudentDashboard } from '../../types';
import { formatRelativeDate } from '../../utils/formatters';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage } from '../../api/client';

export const StudentDashboardPage: React.FC = () => {
  const { showToast } = useToast();
  const [data, setData] = useState<StudentDashboard | null>(null);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    studentApi
      .dashboard()
      .then(setData)
      .catch((err) => showToast(extractErrorMessage(err, 'Failed to load dashboard'), 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const handleToggleSave = async (jobId: number) => {
    try {
      const res = await studentApi.toggleSaveJob(jobId);
      showToast(res.saved ? 'Saved job.' : 'Removed from saved jobs.', 'success');
      load();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  if (loading || !data) {
    return (
      <DashboardLayout title="Student Dashboard">
        <PageLoader />
      </DashboardLayout>
    );
  }

  const { profile } = data;

  return (
    <DashboardLayout
      title={`Welcome back, ${profile.fullName.split(' ')[0]}!`}
      subtitle={profile.headline || 'Complete your profile and discover skill-matched opportunities.'}
      actions={
        <Link to="/jobs" className="btn-primary">
          Browse Jobs
          <ArrowRight className="h-4 w-4" />
        </Link>
      }
    >
      {/* Top Stats & Profile Completion */}
      <div className="grid gap-5 lg:grid-cols-5">
        <div className="card-surface p-5 lg:col-span-2 bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950 text-white border-0">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-indigo-300">Profile Strength</span>
            <span className="font-display text-xl font-extrabold text-white">{profile.profileCompletion}%</span>
          </div>
          <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-indigo-400 to-emerald-400 transition-all duration-500"
              style={{ width: `${profile.profileCompletion}%` }}
            />
          </div>
          <p className="mt-3 text-xs text-slate-300 leading-relaxed">
            {profile.profileCompletion >= 85
              ? 'Your profile is recruiter-ready with strong skills and resume data.'
              : 'Add your skills, education, and PDF/DOCX resume to boost your match score.'}
          </p>
          <Link
            to="/student/profile"
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/20"
          >
            <UserCircle className="h-4 w-4" /> Update Profile &amp; Resume
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-4 lg:col-span-3 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4">
          {[
            { label: 'Applications', value: data.totalApplications, icon: FileCheck2, to: '/student/applications' },
            { label: 'Shortlisted', value: data.shortlistedCount, icon: CheckCircle2, to: '/student/applications' },
            { label: 'Interviews', value: data.interviewCount, icon: CalendarClock, to: '/student/interviews' },
            { label: 'Saved Jobs', value: data.savedJobsCount, icon: Bookmark, to: '/student/saved' },
          ].map((stat) => {
            const Icon = stat.icon;
            return (
              <Link
                key={stat.label}
                to={stat.to}
                className="card-surface p-5 flex flex-col justify-between transition-all hover:-translate-y-0.5 hover:border-indigo-200"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                  <Icon className="h-5 w-5" />
                </div>
                <div className="mt-4">
                  <p className="font-display text-2xl font-extrabold text-slate-900">{stat.value}</p>
                  <p className="text-xs font-medium text-slate-500">{stat.label}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Recommended Jobs */}
      <section className="mt-8">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-indigo-600" />
            <h2 className="font-display text-lg font-bold text-slate-900">Recommended for Your Skills</h2>
          </div>
          <Link to="/student/recommended" className="text-xs font-semibold text-indigo-600 hover:text-indigo-700">
            View All Matches &rarr;
          </Link>
        </div>
        <div className="grid gap-5 md:grid-cols-2">
          {data.recommendedJobs.map((job) => (
            <JobCard key={job.id} job={job} onToggleSave={handleToggleSave} />
          ))}
        </div>
      </section>

      {/* Recent Applications & Upcoming Interviews */}
      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section className="card-surface p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-base font-bold text-slate-900">Recent Applications</h2>
            <Link to="/student/applications" className="text-xs font-semibold text-indigo-600 hover:text-indigo-700">
              Track All &rarr;
            </Link>
          </div>
          {data.recentApplications.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">No applications submitted yet.</p>
          ) : (
            <div className="space-y-3">
              {data.recentApplications.map((app) => (
                <div key={app.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/60 p-3.5">
                  <div className="min-w-0">
                    <Link to={`/jobs/${app.jobId}`} className="truncate block text-sm font-bold text-slate-900 hover:text-indigo-600">
                      {app.jobTitle}
                    </Link>
                    <p className="text-xs text-slate-500">
                      {app.companyName} • Applied {formatRelativeDate(app.appliedAt)}
                    </p>
                  </div>
                  <ApplicationStatusBadge status={app.status} />
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="card-surface p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-base font-bold text-slate-900">Upcoming Interviews</h2>
            <Link to="/student/interviews" className="text-xs font-semibold text-indigo-600 hover:text-indigo-700">
              All Schedules &rarr;
            </Link>
          </div>
          {data.upcomingInterviews.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">No upcoming interviews scheduled right now.</p>
          ) : (
            <div className="space-y-3">
              {data.upcomingInterviews.map((iv) => (
                <div key={iv.id} className="rounded-xl border border-indigo-100 bg-indigo-50/40 p-4 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-slate-900">{iv.jobTitle}</p>
                      <p className="text-xs text-slate-600">{iv.companyName}</p>
                    </div>
                    <InterviewStatusBadge status={iv.status} />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 pt-1">
                    <span className="inline-flex items-center gap-1 font-semibold">
                      <Clock className="h-3.5 w-3.5 text-indigo-600" />
                      {iv.scheduledDate} at {iv.startTime?.slice(0, 5)} ({iv.durationMinutes} min)
                    </span>
                    {iv.meetingLink && (
                      <a
                        href={iv.meetingLink}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-indigo-700"
                      >
                        <Video className="h-3 w-3" /> Join Meeting
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Saved & Recently Viewed */}
      {(data.savedJobs.length > 0 || data.recentlyViewedJobs.length > 0) && (
        <section className="mt-8 grid gap-6 lg:grid-cols-2">
          <div className="card-surface p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-base font-bold text-slate-900">Saved Jobs</h2>
              <Link to="/student/saved" className="text-xs font-semibold text-indigo-600">
                View All &rarr;
              </Link>
            </div>
            {data.savedJobs.length === 0 ? (
              <p className="text-sm text-slate-500">Bookmark roles you want to revisit later.</p>
            ) : (
              <div className="space-y-2.5">
                {data.savedJobs.map((j) => (
                  <Link
                    key={j.id}
                    to={`/jobs/${j.id}`}
                    className="flex items-center justify-between rounded-xl border border-slate-100 p-3 hover:border-indigo-200 hover:bg-slate-50"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">{j.title}</p>
                      <p className="text-xs text-slate-500">{j.company.name} • {j.location}</p>
                    </div>
                    <Briefcase className="h-4 w-4 text-slate-400 shrink-0" />
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div className="card-surface p-6">
            <h2 className="font-display text-base font-bold text-slate-900 mb-4">Recently Viewed</h2>
            {data.recentlyViewedJobs.length === 0 ? (
              <p className="text-sm text-slate-500">Jobs you inspect will appear here.</p>
            ) : (
              <div className="space-y-2.5">
                {data.recentlyViewedJobs.map((j) => (
                  <Link
                    key={j.id}
                    to={`/jobs/${j.id}`}
                    className="flex items-center justify-between rounded-xl border border-slate-100 p-3 hover:border-indigo-200 hover:bg-slate-50"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">{j.title}</p>
                      <p className="text-xs text-slate-500">{j.company.name} • {j.location}</p>
                    </div>
                    <ArrowRight className="h-4 w-4 text-slate-400 shrink-0" />
                  </Link>
                ))}
              </div>
            )}
          </div>
        </section>
      )}
    </DashboardLayout>
  );
};
