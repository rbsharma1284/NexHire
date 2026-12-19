import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpenCheck,
  Bookmark,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  FileSearch,
  Flag,
  Globe,
  IndianRupee,
  MapPin,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { PageLoader } from '../components/LoadingSkeleton';
import { InterviewPrepModal } from '../components/InterviewPrepModal';
import { MatchBadge } from '../components/StatusBadge';
import { jobsApi, reportsApi, studentApi } from '../api/services';
import type { Job, StudentProfile } from '../types';
import { formatEnumLabel, formatRelativeDate, formatSalaryRange } from '../utils/formatters';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { buildApiUrl, extractErrorMessage } from '../api/client';

export const JobDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [job, setJob] = useState<Job | null>(null);
  const [loading, setLoading] = useState(true);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [reportDetails, setReportDetails] = useState('');
  const [reporting, setReporting] = useState(false);
  const [markingExternal, setMarkingExternal] = useState(false);
  const [externalModalOpen, setExternalModalOpen] = useState(false);
  const [prepOpen, setPrepOpen] = useState(false);
  const [studentProfile, setStudentProfile] = useState<StudentProfile | null>(null);

  const handleMarkExternalApplied = async () => {
    if (!job) return;
    setMarkingExternal(true);
    try {
      const defResume = studentProfile?.resumes?.find((r) => r.isDefault) ?? studentProfile?.resumes?.[0];
      await studentApi.apply({
        jobId: job.id,
        resumeId: defResume?.id ?? null,
        coverLetter: `Applied on official external career portal (${job.externalApplyUrl})`,
      });
      setJob({ ...job, applied: true, applicantsCount: job.applicantsCount + 1 });
      setExternalModalOpen(false);
      showToast('Recorded in My Applications! Track all internal + MNC applications in one place.', 'success');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setMarkingExternal(false);
    }
  };

  const handleOpenExternalPortal = () => {
    if (!job?.externalApplyUrl) return;
    window.open(job.externalApplyUrl, '_blank', 'noopener,noreferrer');
    setExternalModalOpen(true);
  };

  const handleCopyPitch = async () => {
    if (!job) return;
    const skillsText = job.matchedSkills.length > 0 ? job.matchedSkills.join(', ') : (studentProfile?.skills?.slice(0, 6).join(', ') || 'Java, Spring Boot, React, SQL');
    const pitch = `Hello ${job.company.name} Hiring Team,\n\nI am ${studentProfile?.fullName || user?.fullName || 'an aspiring Software Engineer'}${studentProfile?.degree ? ` (${studentProfile.degree}${studentProfile.university ? `, ${studentProfile.university}` : ''})` : ''}. I am excited to apply for ${job.title} with hands-on experience in ${skillsText}.\n\nBest regards,\n${studentProfile?.fullName || user?.fullName || ''}`;
    try {
      await navigator.clipboard.writeText(pitch);
      showToast('Tailored application pitch copied to clipboard!', 'success');
    } catch {
      showToast('Could not copy automatically. Please copy from your profile.', 'info');
    }
  };

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    jobsApi
      .getById(id)
      .then(setJob)
      .catch((err) => {
        showToast(extractErrorMessage(err, 'Job not found'), 'error');
        navigate('/jobs');
      })
      .finally(() => setLoading(false));
  }, [id, navigate, showToast]);

  useEffect(() => {
    if (user?.role === 'STUDENT') {
      studentApi.getProfile().then(setStudentProfile).catch(() => {});
    }
  }, [user]);

  const handleToggleSave = async () => {
    if (!job) return;
    if (!user || user.role !== 'STUDENT') {
      navigate('/student/login');
      return;
    }
    try {
      const res = await studentApi.toggleSaveJob(job.id);
      setJob({ ...job, saved: res.saved });
      showToast(res.saved ? 'Job saved.' : 'Removed from saved jobs.', 'success');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!job || !reportReason.trim()) return;
    setReporting(true);
    try {
      await reportsApi.submit({
        targetType: 'JOB',
        targetId: job.id,
        reason: reportReason,
        details: reportDetails,
      });
      showToast('Report submitted to NexHire trust & safety team.', 'success');
      setReportOpen(false);
      setReportReason('');
      setReportDetails('');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setReporting(false);
    }
  };

  if (loading || !job) {
    return (
      <div className="min-h-screen bg-slate-50">
        <Navbar />
        <PageLoader message="Loading job details..." />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-16">
      <Navbar />

      <div className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 lg:px-8">
        <Link to="/jobs" className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-indigo-600">
          <ArrowLeft className="h-4 w-4" /> Back to Jobs
        </Link>

        <div className="mt-5 grid gap-6 lg:grid-cols-[1fr_340px]">
          {/* Main Column */}
          <div className="space-y-6">
            <div className="card-surface p-6 sm:p-8">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-start gap-4">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-slate-900 to-indigo-700 font-display text-lg font-bold text-white">
                    {job.company?.name?.slice(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <div className="flex items-center gap-2 text-sm font-semibold text-indigo-600">
                      <span>{job.company?.name}</span>
                      {job.company?.verified && <CheckCircle2 className="h-4 w-4" />}
                    </div>
                    <h1 className="mt-1 font-display text-2xl font-extrabold text-slate-900 sm:text-3xl">
                      {job.title}
                    </h1>
                    <div className="mt-3 flex flex-wrap items-center gap-2.5 text-xs text-slate-600">
                      <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 font-medium">
                        <MapPin className="h-3.5 w-3.5" /> {job.location}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1 font-semibold text-indigo-700">
                        <Briefcase className="h-3.5 w-3.5" /> {formatEnumLabel(job.employmentType)}
                      </span>
                      <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-medium">
                        {formatEnumLabel(job.workMode)}
                      </span>
                      <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-medium">
                        {formatEnumLabel(job.experienceLevel)} ({job.minExperienceYears}-{job.maxExperienceYears} yrs)
                      </span>
                    </div>
                  </div>
                </div>

                <MatchBadge score={job.matchPercentage} />
              </div>

              <div className="mt-6 grid grid-cols-2 gap-4 rounded-2xl border border-slate-100 bg-slate-50/80 p-4 sm:grid-cols-4">
                <div>
                  <p className="text-[11px] font-semibold uppercase text-slate-400">Compensation</p>
                  <p className="mt-1 text-sm font-bold text-slate-900 flex items-center gap-1">
                    <IndianRupee className="h-3.5 w-3.5 text-indigo-600" />
                    {formatSalaryRange(job.salaryMin, job.salaryMax, job.currency).replace('₹', '')}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase text-slate-400">Openings</p>
                  <p className="mt-1 text-sm font-bold text-slate-900">{job.openings} positions</p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase text-slate-400">Applicants</p>
                  <p className="mt-1 text-sm font-bold text-slate-900">{job.applicantsCount} applied</p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase text-slate-400">Deadline</p>
                  <p className="mt-1 text-sm font-bold text-slate-900 flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5 text-slate-400" />
                    {job.deadline || 'Open until filled'}
                  </p>
                </div>
              </div>

              {job.eligibilityReason && (
                <div
                  className={`mt-4 rounded-xl border px-4 py-2.5 text-xs font-semibold flex items-center gap-2 ${
                    job.eligible === false
                      ? 'border-amber-200 bg-amber-50 text-amber-800'
                      : 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  }`}
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>Campus Eligibility: {job.eligibilityReason}</span>
                </div>
              )}

              {/* Action Buttons */}
              <div className="mt-6 flex flex-wrap items-center gap-3">
                {job.externalApplyUrl ? (
                  <>
                    <button
                      type="button"
                      onClick={handleOpenExternalPortal}
                      className="btn-primary px-6 py-3"
                    >
                      Apply on Official Job Recruitment <ExternalLink className="h-4 w-4" />
                    </button>
                    {user?.role === 'STUDENT' && (
                      job.applied ? (
                        <Link to="/student/applications" className="btn-secondary border-emerald-200 bg-emerald-50 text-emerald-700">
                          <CheckCircle2 className="h-4 w-4" /> Tracked in My Applications
                        </Link>
                      ) : (
                        <button
                          type="button"
                          disabled={markingExternal}
                          onClick={handleMarkExternalApplied}
                          className="btn-secondary"
                        >
                          <CheckCircle2 className="h-4 w-4 text-indigo-600" />
                          {markingExternal ? 'Saving...' : 'Mark as Applied (Track)'}
                        </button>
                      )
                    )}
                  </>
                ) : user?.role === 'STUDENT' ? (
                  job.applied ? (
                    <Link to="/student/applications" className="btn-secondary border-emerald-200 bg-emerald-50 text-emerald-700">
                      <CheckCircle2 className="h-4 w-4" /> Already Applied — Track Status
                    </Link>
                  ) : (
                    <Link to={`/jobs/${job.id}/apply`} className="btn-primary px-6 py-3">
                      One-Click Apply Now
                    </Link>
                  )
                ) : !user ? (
                  <Link to={`/jobs/${job.id}/apply`} className="btn-primary px-6 py-3">
                    Sign In as Student to Apply
                  </Link>
                ) : null}

                {user?.role === 'STUDENT' && (
                  <button type="button" onClick={handleToggleSave} className="btn-secondary">
                    <Bookmark className={`h-4 w-4 ${job.saved ? 'fill-indigo-600 text-indigo-600' : ''}`} />
                    {job.saved ? 'Saved' : 'Save Job'}
                  </button>
                )}

                <button type="button" onClick={() => setPrepOpen(true)} className="btn-secondary">
                  <BookOpenCheck className="h-4 w-4 text-indigo-600" />
                  Interview Prep
                </button>

                {user?.role === 'STUDENT' && (
                  <Link to="/student/ats-scanner" className="btn-secondary">
                    <FileSearch className="h-4 w-4 text-indigo-600" />
                    ATS Check
                  </Link>
                )}

                {user && (
                  <button
                    type="button"
                    onClick={() => setReportOpen(true)}
                    className="ml-auto inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-rose-600"
                  >
                    <Flag className="h-3.5 w-3.5" /> Report Listing
                  </button>
                )}
              </div>
              {job.externalApplyUrl && (
                <p className="mt-3 text-xs text-slate-500">
                  Note: Clicking <strong>Apply on Official Job Recruitment</strong> opens {job.company.name}&apos;s direct job recruitment listings (<span className="font-mono text-[11px]">{job.externalApplyUrl}</span>) in a new tab and launches NexHire&apos;s Application Assistant.
                </p>
              )}
            </div>

            {/* Skill Match Breakdown for Students */}
            {user?.role === 'STUDENT' && job.matchPercentage !== null && job.matchPercentage !== undefined && (
              <div className="card-surface p-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-5 w-5 text-indigo-600" />
                    <h2 className="font-display text-lg font-bold text-slate-900">
                      {job.externalApplyUrl ? 'Pre-Apply Skill Readiness Check' : 'Skill Match Breakdown'}
                    </h2>
                  </div>
                  <span className="font-display text-xl font-extrabold text-indigo-600">{job.matchPercentage}%</span>
                </div>
                <p className="mt-1.5 text-xs text-slate-500">
                  {job.matchPercentage >= 75
                    ? 'Strong readiness — your skills cover the core stack for this role.'
                    : job.missingSkills.length > 0
                    ? `Readiness tip: review ${job.missingSkills.slice(0, 3).join(', ')} before applying on ${job.company.name}.`
                    : 'Update your profile skills for a complete readiness score.'}
                </p>
                <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-emerald-500 transition-all"
                    style={{ width: `${job.matchPercentage}%` }}
                  />
                </div>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                      Matched Skills ({job.matchedSkills.length})
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {job.matchedSkills.length > 0 ? (
                        job.matchedSkills.map((s) => (
                          <span key={s} className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                            {s}
                          </span>
                        ))
                      ) : (
                        <span className="text-xs text-slate-400">Add skills in your profile to match.</span>
                      )}
                    </div>
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-amber-700">
                      Skills to Strengthen ({job.missingSkills.length})
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {job.missingSkills.length > 0 ? (
                        job.missingSkills.map((s) => (
                          <span key={s} className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700">
                            {s}
                          </span>
                        ))
                      ) : (
                        <span className="text-xs text-emerald-600 font-medium">You match all required skills!</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Description */}
            <div className="card-surface p-6 sm:p-8 space-y-6">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">About the Role</h2>
                <p className="mt-2 whitespace-pre-line text-sm text-slate-600 leading-relaxed">{job.description}</p>
              </div>

              {job.responsibilities && (
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900">Key Responsibilities</h2>
                  <p className="mt-2 whitespace-pre-line text-sm text-slate-600 leading-relaxed">{job.responsibilities}</p>
                </div>
              )}

              {job.requirements && (
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900">Requirements &amp; Qualifications</h2>
                  <p className="mt-2 whitespace-pre-line text-sm text-slate-600 leading-relaxed">{job.requirements}</p>
                </div>
              )}

              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">Required Skills</h2>
                <div className="mt-3 flex flex-wrap gap-2">
                  {job.skills.map((s) => (
                    <span
                      key={s.name}
                      className={`rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                        s.required
                          ? 'border-indigo-200 bg-indigo-50 text-indigo-700'
                          : 'border-slate-200 bg-slate-50 text-slate-700'
                      }`}
                    >
                      {s.name} {s.required ? '• Core' : '• Nice to have'}
                    </span>
                  ))}
                </div>
              </div>
              {job.externalApplyUrl && (
                <p className="mt-3 text-xs text-slate-500">
                  Note: Clicking <strong>Apply on Official Job Recruitment</strong> opens {job.company.name}&apos;s direct job recruitment listings (<span className="font-mono text-[11px]">{job.externalApplyUrl}</span>) in a new tab and launches NexHire&apos;s Application Assistant.
                </p>
              )}
            </div>
          </div>

          {/* Company Sidebar */}
          <aside className="space-y-6">
            <div className="card-surface p-6 space-y-4">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-900 text-white font-display font-bold">
                  <Building2 className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-display text-base font-bold text-slate-900">{job.company?.name}</h3>
                  <p className="text-xs text-slate-500">{job.company?.industry || 'Technology'}</p>
                </div>
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">
                {job.company?.description || 'Verified hiring organization on NexHire.'}
              </p>
              <div className="space-y-2 border-t border-slate-100 pt-3 text-xs text-slate-600">
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-slate-400" />
                  <span>{job.company?.headquarters || job.location}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-slate-400" />
                  <span>Company size: {job.company?.companySize || '50-500'} employees</span>
                </div>
                {job.company?.website && (
                  <a
                    href={job.company.website}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 font-semibold text-indigo-600 hover:text-indigo-700"
                  >
                    <Globe className="h-4 w-4" /> Visit Website <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
              <p className="text-[11px] text-slate-400 pt-2">
                Posted {formatRelativeDate(job.createdAt)} • {job.viewsCount} views
              </p>
            </div>
          </aside>
        </div>
      </div>

      {/* External Career Site Application Assistant Modal */}
      {externalModalOpen && job.externalApplyUrl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
          <div className="card-surface w-full max-w-lg p-6 space-y-5 animate-slide-up">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700">
                  <Sparkles className="h-3 w-3" /> NexHire External Apply Assistant
                </span>
                <h3 className="mt-2 font-display text-lg font-bold text-slate-900">
                  Applying at {job.company.name}
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  External MNC applications are submitted directly on {job.company.name}&apos;s official career website (opened in a new tab). Use the quick helpers below and save it to your tracker once done.
                </p>
              </div>
              <button onClick={() => setExternalModalOpen(false)} className="text-slate-400 hover:text-slate-700">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-700">Quick Tools for External Form</span>
                {job.matchPercentage !== null && job.matchPercentage !== undefined && (
                  <MatchBadge score={job.matchPercentage} />
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={handleCopyPitch} className="btn-secondary text-xs">
                  <Copy className="h-3.5 w-3.5" /> Copy Tailored Intro Pitch
                </button>
                {studentProfile?.resumes && studentProfile.resumes.length > 0 && (
                  <a
                    href={buildApiUrl(`/resumes/${(studentProfile.resumes.find((r) => r.isDefault) ?? studentProfile.resumes[0]).id}/download`)}
                    className="btn-secondary text-xs"
                  >
                    <Download className="h-3.5 w-3.5" /> Download My Resume
                  </a>
                )}
                <a
                  href={job.externalApplyUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-secondary text-xs"
                >
                  Open Direct Job Portal <ExternalLink className="h-3.5 w-3.5" />
                </a>
                <a
                  href={`https://www.linkedin.com/jobs/search/?keywords=${encodeURIComponent(`${job.title} ${job.company.name}`)}&location=India`}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-secondary text-xs"
                >
                  Find Exact Req on LinkedIn <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-4">
              <button type="button" onClick={() => setExternalModalOpen(false)} className="btn-secondary">
                Close
              </button>
              {user?.role === 'STUDENT' ? (
                job.applied ? (
                  <Link to="/student/applications" className="btn-primary">
                    <CheckCircle2 className="h-4 w-4" /> View in My Applications
                  </Link>
                ) : (
                  <button
                    type="button"
                    disabled={markingExternal}
                    onClick={handleMarkExternalApplied}
                    className="btn-primary"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    {markingExternal ? 'Saving...' : 'Yes, I Applied — Track in NexHire'}
                  </button>
                )
              ) : !user ? (
                <Link to="/student/login" className="btn-primary">
                  Sign In as Student to Track
                </Link>
              ) : null}
            </div>
          </div>
        </div>
      )}

      {prepOpen && <InterviewPrepModal jobId={job.id} onClose={() => setPrepOpen(false)} />}

      {/* Report Modal */}
      {reportOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
          <div className="card-surface w-full max-w-md p-6 animate-slide-up">
            <h3 className="font-display text-lg font-bold text-slate-900">Report Job Listing</h3>
            <p className="mt-1 text-xs text-slate-500">Flag misleading compensation, spam, or policy violations.</p>
            <form onSubmit={handleReportSubmit} className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Reason</label>
                <input
                  type="text"
                  required
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  placeholder="e.g. Inaccurate salary or broken link"
                  className="input-field"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Details</label>
                <textarea
                  rows={3}
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  placeholder="Provide additional context..."
                  className="input-field"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setReportOpen(false)} className="btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={reporting} className="btn-primary">
                  {reporting ? 'Submitting...' : 'Submit Report'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
