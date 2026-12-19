import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark } from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { CardSkeletonGrid } from '../../components/LoadingSkeleton';
import { JobCard } from '../../components/JobCard';
import { EmptyState } from '../../components/EmptyState';
import { studentApi } from '../../api/services';
import type { Job } from '../../types';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage } from '../../api/client';

export const StudentSavedJobsPage: React.FC = () => {
  const { showToast } = useToast();
  const [savedJobs, setSavedJobs] = useState<Job[]>([]);
  const [recentJobs, setRecentJobs] = useState<Job[]>([]);
  const [tab, setTab] = useState<'saved' | 'recent'>('saved');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([studentApi.savedJobs(0, 50), studentApi.recentlyViewed()])
      .then(([savedRes, recentRes]) => {
        setSavedJobs(savedRes.content);
        setRecentJobs(recentRes);
      })
      .catch((err) => showToast(extractErrorMessage(err), 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  const handleToggleSave = async (jobId: number) => {
    try {
      const res = await studentApi.toggleSaveJob(jobId);
      if (!res.saved) {
        setSavedJobs((prev) => prev.filter((j) => j.id !== jobId));
      }
      setRecentJobs((prev) => prev.map((j) => (j.id === jobId ? { ...j, saved: res.saved } : j)));
      showToast(res.saved ? 'Saved job.' : 'Removed from saved jobs.', 'info');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const activeList = tab === 'saved' ? savedJobs : recentJobs;

  return (
    <DashboardLayout title="Saved & Recently Viewed Jobs" subtitle="Revisit bookmarked roles and recently viewed listings.">
      <div className="mb-6 inline-flex rounded-xl bg-slate-200/70 p-1">
        <button
          onClick={() => setTab('saved')}
          className={`rounded-lg px-4 py-2 text-xs font-semibold transition-all ${
            tab === 'saved' ? 'bg-white text-indigo-600 shadow-xs' : 'text-slate-600'
          }`}
        >
          Saved Jobs ({savedJobs.length})
        </button>
        <button
          onClick={() => setTab('recent')}
          className={`rounded-lg px-4 py-2 text-xs font-semibold transition-all ${
            tab === 'recent' ? 'bg-white text-indigo-600 shadow-xs' : 'text-slate-600'
          }`}
        >
          Recently Viewed ({recentJobs.length})
        </button>
      </div>

      {loading ? (
        <CardSkeletonGrid count={4} />
      ) : activeList.length === 0 ? (
        <EmptyState
          icon={Bookmark}
          title={tab === 'saved' ? 'No saved jobs yet' : 'No recently viewed jobs'}
          description="Explore open positions and bookmark ones you want to apply to later."
          action={
            <Link to="/jobs" className="btn-primary">
              Browse Jobs
            </Link>
          }
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {activeList.map((job) => (
            <JobCard key={job.id} job={job} onToggleSave={handleToggleSave} />
          ))}
        </div>
      )}
    </DashboardLayout>
  );
};
