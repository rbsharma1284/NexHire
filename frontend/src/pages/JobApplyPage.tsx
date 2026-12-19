import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, FileText, Send, Sparkles, Upload } from 'lucide-react';
import { DashboardLayout } from '../components/DashboardLayout';
import { PageLoader } from '../components/LoadingSkeleton';
import { MatchBadge } from '../components/StatusBadge';
import { jobsApi, studentApi } from '../api/services';
import type { Job, Resume } from '../types';
import { useToast } from '../context/ToastContext';
import { extractErrorMessage } from '../api/client';

export const JobApplyPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [job, setJob] = useState<Job | null>(null);
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [selectedResumeId, setSelectedResumeId] = useState<number | null>(null);
  const [coverLetter, setCoverLetter] = useState('');
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!id) return;
    Promise.all([jobsApi.getById(id), studentApi.getProfile()])
      .then(([j, prof]) => {
        setJob(j);
        setResumes(prof.resumes);
        const def = prof.resumes.find((r) => r.isDefault) ?? prof.resumes[0];
        if (def) setSelectedResumeId(def.id);
      })
      .catch((err) => {
        showToast(extractErrorMessage(err, 'Failed to load job application form'), 'error');
        navigate('/jobs');
      })
      .finally(() => setLoading(false));
  }, [id, navigate, showToast]);

  const handleUploadNewResume = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const uploaded = await studentApi.uploadResume(file);
      setResumes((prev) => [uploaded, ...prev]);
      setSelectedResumeId(uploaded.id);
      showToast('Resume uploaded & parsed! Ready to attach.', 'success');
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to upload resume'), 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!job) return;
    setSubmitting(true);
    try {
      await studentApi.apply({
        jobId: job.id,
        resumeId: selectedResumeId,
        coverLetter,
      });
      showToast(`Application submitted to ${job.company.name}!`, 'success');
      navigate('/student/applications');
    } catch (err) {
      showToast(extractErrorMessage(err, 'Could not submit application'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || !job) {
    return (
      <DashboardLayout title="Apply for Position">
        <PageLoader />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout
      title={`Apply: ${job.title}`}
      subtitle={`${job.company.name} • ${job.location}`}
      actions={
        <Link to={`/jobs/${job.id}`} className="btn-secondary">
          <ArrowLeft className="h-4 w-4" /> Back to Listing
        </Link>
      }
    >
      <div className="mx-auto max-w-3xl space-y-6">
        {job.applied && (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-sm font-semibold text-emerald-800">
              <CheckCircle2 className="h-5 w-5 text-emerald-600" />
              You have already applied to this role.
            </div>
            <Link to="/student/applications" className="btn-secondary text-xs">
              View Application
            </Link>
          </div>
        )}

        <div className="card-surface p-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-indigo-600">{job.company.name}</p>
            <h2 className="font-display text-xl font-bold text-slate-900">{job.title}</h2>
            <p className="text-xs text-slate-500 mt-1">
              {job.location} • {job.workMode} • {job.employmentType}
            </p>
          </div>
          <MatchBadge score={job.matchPercentage} />
        </div>

        <form onSubmit={handleSubmit} className="card-surface p-6 sm:p-8 space-y-6">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <label className="text-sm font-bold text-slate-900">Select Resume (PDF / DOCX)</label>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100">
                <Upload className="h-3.5 w-3.5" />
                {uploading ? 'Parsing...' : 'Upload New Resume'}
                <input
                  type="file"
                  accept=".pdf,.docx"
                  onChange={handleUploadNewResume}
                  className="hidden"
                  disabled={uploading}
                />
              </label>
            </div>

            {resumes.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5 text-center text-xs text-slate-500">
                No resume uploaded yet. Upload a PDF or DOCX above, or continue with your SmartHire profile.
              </div>
            ) : (
              <div className="space-y-2.5">
                {resumes.map((r) => (
                  <label
                    key={r.id}
                    className={`flex cursor-pointer items-center justify-between rounded-xl border p-3.5 transition-all ${
                      selectedResumeId === r.id
                        ? 'border-indigo-500 bg-indigo-50/50 ring-2 ring-indigo-500/20'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="resume"
                        checked={selectedResumeId === r.id}
                        onChange={() => setSelectedResumeId(r.id)}
                        className="h-4 w-4 text-indigo-600"
                      />
                      <FileText className="h-5 w-5 text-indigo-600" />
                      <div>
                        <p className="text-sm font-semibold text-slate-900">{r.fileName}</p>
                        <p className="text-xs text-slate-500">
                          {r.fileType} • {(r.fileSize / 1024).toFixed(0)} KB
                          {r.parsedSkills.length > 0 && ` • Detected: ${r.parsedSkills.slice(0, 4).join(', ')}`}
                        </p>
                      </div>
                    </div>
                    {r.isDefault && (
                      <span className="rounded-full bg-slate-900 px-2.5 py-0.5 text-[10px] font-semibold text-white">
                        Default
                      </span>
                    )}
                  </label>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-bold text-slate-900">
              Cover Letter / Pitch to Recruiter
            </label>
            <p className="mb-2 text-xs text-slate-500 flex items-center gap-1">
              <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
              Highlight relevant projects, internships, or why you are a great fit for {job.company.name}.
            </p>
            <textarea
              rows={5}
              value={coverLetter}
              onChange={(e) => setCoverLetter(e.target.value)}
              placeholder="Dear Hiring Team, I am excited to apply for this role because..."
              className="input-field"
            />
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-5">
            <Link to={`/jobs/${job.id}`} className="btn-secondary">
              Cancel
            </Link>
            <button type="submit" disabled={submitting || job.applied} className="btn-primary px-6">
              <Send className="h-4 w-4" />
              {submitting ? 'Submitting...' : 'Submit Application'}
            </button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
};
