import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Briefcase, Edit3, Eye, PlusCircle, Trash2, Users } from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { PageLoader } from '../../components/LoadingSkeleton';
import { EmptyState } from '../../components/EmptyState';
import { JobStatusBadge } from '../../components/StatusBadge';
import { recruiterApi } from '../../api/services';
import type { Job } from '../../types';
import { formatEnumLabel, formatRelativeDate, formatSalaryRange } from '../../utils/formatters';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage } from '../../api/client';

export const RecruiterJobsPage: React.FC = () => {
  const { showToast } = useToast();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    recruiterApi
      .myJobs(0, 50)
      .then((res) => setJobs(res.content))
      .catch((err) => showToast(extractErrorMessage(err), 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const handleDelete = async (id: number, title: string) => {
    if (!window.confirm(`Delete job "${title}"? All associated applications will also be removed.`)) return;
    try {
      await recruiterApi.deleteJob(id);
      setJobs((prev) => prev.filter((j) => j.id !== id));
      showToast('Job listing deleted.', 'info');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  return (
    <DashboardLayout
      title="Manage Job Listings"
      subtitle="Edit active roles, review applicants, or publish new opportunities."
      actions={
        <Link to="/recruiter/jobs/new" className="btn-primary">
          <PlusCircle className="h-4 w-4" /> Post New Job
        </Link>
      }
    >
      {loading ? (
        <PageLoader />
      ) : jobs.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No jobs posted yet"
          description="Publish your first job or internship listing to start receiving skill-matched applications."
          action={
            <Link to="/recruiter/jobs/new" className="btn-primary">
              Post a Job
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {jobs.map((job) => (
            <div key={job.id} className="card-surface p-5 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <Link to={`/jobs/${job.id}`} className="font-display text-lg font-bold text-slate-900 hover:text-indigo-600">
                    {job.title}
                  </Link>
                  <JobStatusBadge status={job.status} />
                </div>
                <p className="text-xs text-slate-500">
                  {job.location} • {formatEnumLabel(job.workMode)} • {formatEnumLabel(job.employmentType)} •{' '}
                  {formatSalaryRange(job.salaryMin, job.salaryMax, job.currency)} • Posted {formatRelativeDate(job.createdAt)}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-1 rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700">
                  <Eye className="h-3.5 w-3.5" /> {job.viewsCount} views
                </span>
                <Link
                  to={`/recruiter/applicants?jobId=${job.id}`}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                >
                  <Users className="h-3.5 w-3.5" /> {job.applicantsCount} Applicants
                </Link>
                <Link to={`/recruiter/jobs/${job.id}/edit`} className="btn-secondary px-3 py-1.5 text-xs">
                  <Edit3 className="h-3.5 w-3.5" /> Edit
                </Link>
                <button
                  type="button"
                  onClick={() => handleDelete(job.id, job.title)}
                  className="rounded-xl border border-rose-200 bg-white p-2 text-rose-600 hover:bg-rose-50"
                  title="Delete Job"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
};
