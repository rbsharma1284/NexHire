import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Plus, Save, X } from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { PageLoader } from '../../components/LoadingSkeleton';
import { jobsApi, recruiterApi } from '../../api/services';
import type { EmploymentType, ExperienceLevel, JobSkill, JobStatus, WorkMode } from '../../types';
import {
  EMPLOYMENT_TYPE_OPTIONS,
  EXPERIENCE_LEVEL_OPTIONS,
  WORK_MODE_OPTIONS,
} from '../../utils/formatters';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage } from '../../api/client';

export const RecruiterJobFormPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [responsibilities, setResponsibilities] = useState('');
  const [requirements, setRequirements] = useState('');
  const [location, setLocation] = useState('');
  const [workMode, setWorkMode] = useState<WorkMode>('HYBRID');
  const [employmentType, setEmploymentType] = useState<EmploymentType>('FULL_TIME');
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel>('FRESHER');
  const [minExperienceYears, setMinExperienceYears] = useState('0');
  const [maxExperienceYears, setMaxExperienceYears] = useState('2');
  const [salaryMin, setSalaryMin] = useState('');
  const [salaryMax, setSalaryMax] = useState('');
  const [openings, setOpenings] = useState('1');
  const [minCgpa, setMinCgpa] = useState('');
  const [eligibleGradYear, setEligibleGradYear] = useState('');
  const [deadline, setDeadline] = useState('');
  const [status, setStatus] = useState<JobStatus>('ACTIVE');
  const [externalApplyUrl, setExternalApplyUrl] = useState('');
  const [skills, setSkills] = useState<JobSkill[]>([]);
  const [skillInput, setSkillInput] = useState('');
  const [skillRequired, setSkillRequired] = useState(true);

  useEffect(() => {
    if (!id) return;
    jobsApi
      .getById(id)
      .then((job) => {
        setTitle(job.title);
        setDescription(job.description);
        setResponsibilities(job.responsibilities || '');
        setRequirements(job.requirements || '');
        setLocation(job.location);
        setWorkMode(job.workMode);
        setEmploymentType(job.employmentType);
        setExperienceLevel(job.experienceLevel);
        setMinExperienceYears(String(job.minExperienceYears));
        setMaxExperienceYears(String(job.maxExperienceYears));
        setSalaryMin(job.salaryMin ? String(job.salaryMin) : '');
        setSalaryMax(job.salaryMax ? String(job.salaryMax) : '');
        setOpenings(String(job.openings));
        setMinCgpa(job.minCgpa !== undefined && job.minCgpa !== null ? String(job.minCgpa) : '');
        setEligibleGradYear(job.eligibleGradYear ? String(job.eligibleGradYear) : '');
        setDeadline(job.deadline || '');
        setStatus(job.status);
        setExternalApplyUrl(job.externalApplyUrl || '');
        setSkills(job.skills || []);
      })
      .catch((err) => {
        showToast(extractErrorMessage(err), 'error');
        navigate('/recruiter/jobs');
      })
      .finally(() => setLoading(false));
  }, [id, navigate, showToast]);

  const addSkill = () => {
    const clean = skillInput.trim();
    if (!clean) return;
    if (!skills.some((s) => s.name.toLowerCase() === clean.toLowerCase())) {
      setSkills([...skills, { name: clean, required: skillRequired }]);
    }
    setSkillInput('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const payload = {
      title,
      description,
      responsibilities,
      requirements,
      location,
      workMode,
      employmentType,
      experienceLevel,
      minExperienceYears: Number(minExperienceYears) || 0,
      maxExperienceYears: Number(maxExperienceYears) || 0,
      salaryMin: salaryMin ? Number(salaryMin) : null,
      salaryMax: salaryMax ? Number(salaryMax) : null,
      currency: 'INR',
      openings: Number(openings) || 1,
      minCgpa: minCgpa ? Number(minCgpa) : null,
      eligibleGradYear: eligibleGradYear ? Number(eligibleGradYear) : null,
      deadline: deadline || null,
      status,
      externalApplyUrl: externalApplyUrl.trim() || null,
      skills,
    };

    try {
      if (isEdit && id) {
        await recruiterApi.updateJob(Number(id), payload);
        showToast('Job listing updated!', 'success');
      } else {
        await recruiterApi.createJob(payload);
        showToast('Job listing published!', 'success');
      }
      navigate('/recruiter/jobs');
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to save job listing'), 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout title={isEdit ? 'Edit Job' : 'Post a New Job'}>
        <PageLoader />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout
      title={isEdit ? 'Edit Job Listing' : 'Post a New Job or Internship'}
      subtitle="Specify required skills accurately so NexHire can match top candidates."
      actions={
        <Link to="/recruiter/jobs" className="btn-secondary">
          <ArrowLeft className="h-4 w-4" /> Back to Jobs
        </Link>
      }
    >
      <form onSubmit={handleSubmit} className="mx-auto max-w-4xl card-surface p-6 sm:p-8 space-y-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-slate-700">Job Title *</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Junior Java Spring Boot Developer"
              className="input-field"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Location *</label>
            <input
              type="text"
              required
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Bengaluru, India or Remote"
              className="input-field"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Work Mode *</label>
            <select value={workMode} onChange={(e) => setWorkMode(e.target.value as WorkMode)} className="input-field">
              {WORK_MODE_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Employment Type *</label>
            <select value={employmentType} onChange={(e) => setEmploymentType(e.target.value as EmploymentType)} className="input-field">
              {EMPLOYMENT_TYPE_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Experience Level *</label>
            <select value={experienceLevel} onChange={(e) => setExperienceLevel(e.target.value as ExperienceLevel)} className="input-field">
              {EXPERIENCE_LEVEL_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Min Exp (Yrs)</label>
              <input type="number" min="0" value={minExperienceYears} onChange={(e) => setMinExperienceYears(e.target.value)} className="input-field" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Max Exp (Yrs)</label>
              <input type="number" min="0" value={maxExperienceYears} onChange={(e) => setMaxExperienceYears(e.target.value)} className="input-field" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Min Salary (INR/yr)</label>
              <input type="number" min="0" value={salaryMin} onChange={(e) => setSalaryMin(e.target.value)} placeholder="600000" className="input-field" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Max Salary (INR/yr)</label>
              <input type="number" min="0" value={salaryMax} onChange={(e) => setSalaryMax(e.target.value)} placeholder="1200000" className="input-field" />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Openings</label>
            <input type="number" min="1" value={openings} onChange={(e) => setOpenings(e.target.value)} className="input-field" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Min CGPA (Campus Filter)</label>
              <input type="number" step="0.1" min="0" max="10" value={minCgpa} onChange={(e) => setMinCgpa(e.target.value)} placeholder="e.g. 7.0" className="input-field" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Eligible Grad Year</label>
              <input type="number" min="2020" max="2032" value={eligibleGradYear} onChange={(e) => setEligibleGradYear(e.target.value)} placeholder="e.g. 2026" className="input-field" />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Application Deadline</label>
            <input type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} className="input-field" />
          </div>

          {isEdit && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Listing Status</label>
              <select value={status} onChange={(e) => setStatus(e.target.value as JobStatus)} className="input-field">
                <option value="ACTIVE">Active (Accepting Applications)</option>
                <option value="PAUSED">Paused</option>
                <option value="CLOSED">Closed</option>
              </select>
            </div>
          )}

          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              External Career Portal URL (Optional — leave blank to accept applications directly on NexHire)
            </label>
            <input
              type="url"
              value={externalApplyUrl}
              onChange={(e) => setExternalApplyUrl(e.target.value)}
              placeholder="https://careers.company.com/job/123"
              className="input-field"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">Role Description *</label>
          <textarea rows={4} required value={description} onChange={(e) => setDescription(e.target.value)} className="input-field" />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Responsibilities</label>
            <textarea rows={3} value={responsibilities} onChange={(e) => setResponsibilities(e.target.value)} className="input-field" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Requirements</label>
            <textarea rows={3} value={requirements} onChange={(e) => setRequirements(e.target.value)} className="input-field" />
          </div>
        </div>

        {/* Skills Builder */}
        <div className="space-y-3 border-t border-slate-100 pt-4">
          <label className="block text-xs font-semibold text-slate-700">Required &amp; Preferred Skills</label>
          <div className="flex flex-wrap gap-2">
            <input
              type="text"
              value={skillInput}
              onChange={(e) => setSkillInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addSkill();
                }
              }}
              placeholder="Add skill (e.g. Java, Spring Boot, React)..."
              className="input-field flex-1 min-w-[200px]"
            />
            <select
              value={skillRequired ? 'required' : 'optional'}
              onChange={(e) => setSkillRequired(e.target.value === 'required')}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
            >
              <option value="required">Core Required</option>
              <option value="optional">Nice to Have</option>
            </select>
            <button type="button" onClick={addSkill} className="btn-secondary">
              <Plus className="h-4 w-4" /> Add
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {skills.map((sk) => (
              <span
                key={sk.name}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                  sk.required ? 'border-indigo-200 bg-indigo-50 text-indigo-700' : 'border-slate-200 bg-slate-50 text-slate-700'
                }`}
              >
                {sk.name} ({sk.required ? 'Core' : 'Optional'})
                <button
                  type="button"
                  onClick={() => setSkills(skills.filter((s) => s.name !== sk.name))}
                  className="text-slate-400 hover:text-slate-700"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </span>
            ))}
          </div>
        </div>

        <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
          <Link to="/recruiter/jobs" className="btn-secondary">
            Cancel
          </Link>
          <button type="submit" disabled={saving} className="btn-primary px-7">
            <Save className="h-4 w-4" />
            {saving ? 'Saving...' : isEdit ? 'Update Listing' : 'Publish Job'}
          </button>
        </div>
      </form>
    </DashboardLayout>
  );
};
