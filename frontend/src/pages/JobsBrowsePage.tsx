import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Briefcase, Filter, MapPin, RotateCcw, Search } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { JobCard } from '../components/JobCard';
import { CardSkeletonGrid } from '../components/LoadingSkeleton';
import { EmptyState } from '../components/EmptyState';
import { jobsApi, studentApi } from '../api/services';
import type { EmploymentType, ExperienceLevel, Job, PageResponse, WorkMode } from '../types';
import {
  EMPLOYMENT_TYPE_OPTIONS,
  EXPERIENCE_LEVEL_OPTIONS,
  WORK_MODE_OPTIONS,
} from '../utils/formatters';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { extractErrorMessage } from '../api/client';

export const JobsBrowsePage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [keyword, setKeyword] = useState(searchParams.get('keyword') ?? '');
  const [location, setLocation] = useState(searchParams.get('location') ?? '');
  const [skill, setSkill] = useState(searchParams.get('skill') ?? '');
  const [workMode, setWorkMode] = useState<WorkMode | ''>((searchParams.get('workMode') as WorkMode) ?? '');
  const [employmentType, setEmploymentType] = useState<EmploymentType | ''>(
    (searchParams.get('employmentType') as EmploymentType) ?? ''
  );
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel | ''>(
    (searchParams.get('experienceLevel') as ExperienceLevel) ?? ''
  );
  const [minSalary, setMinSalary] = useState<string>(searchParams.get('minSalary') ?? '');
  const [sortBy, setSortBy] = useState<string>(searchParams.get('sortBy') ?? 'latest');
  const [page, setPage] = useState(0);

  const [result, setResult] = useState<PageResponse<Job> | null>(null);
  const [loading, setLoading] = useState(true);

  const loadJobs = useCallback(async (pageNum: number) => {
    setLoading(true);
    try {
      const data = await jobsApi.search({
        keyword: keyword || undefined,
        location: location || undefined,
        skill: skill || undefined,
        workMode,
        employmentType,
        experienceLevel,
        minSalary: minSalary ? Number(minSalary) : undefined,
        sortBy,
        page: pageNum,
        size: 9,
      });
      setResult(data);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to load jobs'), 'error');
    } finally {
      setLoading(false);
    }
  }, [keyword, location, skill, workMode, employmentType, experienceLevel, minSalary, sortBy, showToast]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadJobs(page);
    }, 300);
    return () => clearTimeout(timer);
  }, [loadJobs, page]);

  const applyFilters = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(0);
    const next = new URLSearchParams();
    if (keyword) next.set('keyword', keyword);
    if (location) next.set('location', location);
    if (skill) next.set('skill', skill);
    if (workMode) next.set('workMode', workMode);
    if (employmentType) next.set('employmentType', employmentType);
    if (experienceLevel) next.set('experienceLevel', experienceLevel);
    if (minSalary) next.set('minSalary', minSalary);
    if (sortBy !== 'latest') next.set('sortBy', sortBy);
    setSearchParams(next);
  };

  const resetFilters = () => {
    setKeyword('');
    setLocation('');
    setSkill('');
    setWorkMode('');
    setEmploymentType('');
    setExperienceLevel('');
    setMinSalary('');
    setSortBy('latest');
    setPage(0);
    setSearchParams({});
  };

  const handleToggleSave = async (jobId: number) => {
    try {
      const res = await studentApi.toggleSaveJob(jobId);
      setResult((prev) =>
        prev
          ? {
              ...prev,
              content: prev.content.map((j) => (j.id === jobId ? { ...j, saved: res.saved } : j)),
            }
          : prev
      );
      showToast(res.saved ? 'Saved job to your list.' : 'Removed from saved jobs.', 'success');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <div className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <h1 className="font-display text-2xl font-extrabold text-slate-900 sm:text-3xl">
            Explore Jobs &amp; Internships
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Filter verified openings by skills, location, work mode, experience level, and compensation.
          </p>

          <form onSubmit={applyFilters} className="mt-6 grid gap-3 md:grid-cols-4">
            <div className="relative md:col-span-2">
              <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="Role title, company, or keyword..."
                className="input-field pl-10"
              />
            </div>
            <div className="relative">
              <MapPin className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="City or Remote"
                className="input-field pl-10"
              />
            </div>
            <button type="submit" className="btn-primary">
              <Filter className="h-4 w-4" />
              Search &amp; Filter
            </button>
          </form>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
          {/* Filter Sidebar */}
          <aside className="card-surface h-fit p-5 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-bold uppercase tracking-wider text-slate-900">Filters</h2>
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Reset
              </button>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">Required Skill</label>
              <input
                type="text"
                value={skill}
                onChange={(e) => {
                  setSkill(e.target.value);
                  setPage(0);
                }}
                placeholder="e.g. Java, React, AWS"
                className="input-field"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">Work Mode</label>
              <select
                value={workMode}
                onChange={(e) => {
                  setWorkMode(e.target.value as WorkMode | '');
                  setPage(0);
                }}
                className="input-field"
              >
                <option value="">All Work Modes</option>
                {WORK_MODE_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">Employment Type</label>
              <select
                value={employmentType}
                onChange={(e) => {
                  setEmploymentType(e.target.value as EmploymentType | '');
                  setPage(0);
                }}
                className="input-field"
              >
                <option value="">All Types</option>
                {EMPLOYMENT_TYPE_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">Experience Level</label>
              <select
                value={experienceLevel}
                onChange={(e) => {
                  setExperienceLevel(e.target.value as ExperienceLevel | '');
                  setPage(0);
                }}
                className="input-field"
              >
                <option value="">Any Level</option>
                {EXPERIENCE_LEVEL_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">Minimum Annual Salary (INR)</label>
              <select
                value={minSalary}
                onChange={(e) => {
                  setMinSalary(e.target.value);
                  setPage(0);
                }}
                className="input-field"
              >
                <option value="">Any Package</option>
                <option value="300000">₹3.0L+ / yr</option>
                <option value="600000">₹6.0L+ / yr</option>
                <option value="1000000">₹10.0L+ / yr</option>
                <option value="1500000">₹15.0L+ / yr</option>
              </select>
            </div>
          </aside>

          {/* Results Grid */}
          <div>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm font-medium text-slate-600">
                {result ? `Showing ${result.totalElements} matching opportunities` : 'Searching...'}
              </p>
              <select
                value={sortBy}
                onChange={(e) => {
                  setSortBy(e.target.value);
                  setPage(0);
                }}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 focus:outline-none"
              >
                <option value="latest">Sort: Most Recent</option>
                <option value="salary">Sort: Highest Salary</option>
              </select>
            </div>

            {loading ? (
              <CardSkeletonGrid count={6} />
            ) : !result || result.content.length === 0 ? (
              <EmptyState
                icon={Briefcase}
                title="No jobs matched your filters"
                description="Try clearing a filter or searching with broader keywords like Java, React, or Remote."
                action={
                  <button onClick={resetFilters} className="btn-secondary">
                    Reset All Filters
                  </button>
                }
              />
            ) : (
              <>
                <div className="grid gap-5 md:grid-cols-2">
                  {result.content.map((job) => (
                    <JobCard
                      key={job.id}
                      job={job}
                      onToggleSave={user?.role === 'STUDENT' ? handleToggleSave : undefined}
                    />
                  ))}
                </div>

                {result.totalPages > 1 && (
                  <div className="mt-8 flex items-center justify-center gap-2">
                    <button
                      disabled={page === 0}
                      onClick={() => setPage((p) => p - 1)}
                      className="btn-secondary px-3 py-2 text-xs"
                    >
                      Previous
                    </button>
                    <span className="px-3 text-xs font-semibold text-slate-600">
                      Page {page + 1} of {result.totalPages}
                    </span>
                    <button
                      disabled={result.last}
                      onClick={() => setPage((p) => p + 1)}
                      className="btn-secondary px-3 py-2 text-xs"
                    >
                      Next
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
