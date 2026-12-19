import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { CardSkeletonGrid } from '../../components/LoadingSkeleton';
import { JobCard } from '../../components/JobCard';
import { EmptyState } from '../../components/EmptyState';
import { studentApi } from '../../api/services';
import type { Job } from '../../types';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage } from '../../api/client';

export const StudentRecommendedPage: React.FC = () => {
  const { showToast } = useToast();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    studentApi
      .recommendedJobs()
      .then(setJobs)
      .catch((err) => showToast(extractErrorMessage(err), 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  const handleToggleSave = async (jobId: number) => {
    try {
      const res = await studentApi.toggleSaveJob(jobId);
      setJobs((prev) => prev.map((j) => (j.id === jobId ? { ...j, saved: res.saved } : j)));
      showToast(res.saved ? 'Job saved.' : 'Removed from saved jobs.', 'success');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  return (
    <DashboardLayout
      title="Recommended Jobs"
      subtitle="Ranked transparently by matching your profile skills against each job's core requirements."
      actions={
        <Link to="/student/profile" className="btn-secondary">
          Update My Skills
        </Link>
      }
    >
      {loading ? (
        <CardSkeletonGrid count={6} />
      ) : jobs.length === 0 ? (
        <EmptyState
          icon={Sparkles}
          title="No recommendations available yet"
          description="Add your skills or upload a resume in your profile to calculate personalized match percentages."
          action={
            <Link to="/student/profile" className="btn-primary">
              Add Skills Now
            </Link>
          }
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {jobs.map((job) => (
            <div key={job.id} className="space-y-2">
              <JobCard job={job} onToggleSave={handleToggleSave} />
              {(job.matchedSkills.length > 0 || job.missingSkills.length > 0) && (
                <div className="rounded-xl border border-slate-200/80 bg-white px-4 py-2.5 text-[11px] flex flex-wrap gap-x-4 gap-y-1">
                  {job.matchedSkills.length > 0 && (
                    <span className="text-emerald-700 font-medium">
                      <strong>Matched:</strong> {job.matchedSkills.join(', ')}
                    </span>
                  )}
                  {job.missingSkills.length > 0 && (
                    <span className="text-amber-700 font-medium">
                      <strong>To learn:</strong> {job.missingSkills.join(', ')}
                    </span>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
};
