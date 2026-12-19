import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  Briefcase,
  Building2,
  CheckCircle2,
  FileSearch,
  MapPin,
  Quote,
  Search,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { JobCard } from '../components/JobCard';
import { CardSkeletonGrid } from '../components/LoadingSkeleton';
import { BrandLogo } from '../components/BrandLogo';
import { jobsApi, publicApi, studentApi } from '../api/services';
import type { Company, Job, PublicStats } from '../types';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { extractErrorMessage } from '../api/client';

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [keyword, setKeyword] = useState('');
  const [location, setLocation] = useState('');
  const [stats, setStats] = useState<PublicStats | null>(null);
  const [featuredJobs, setFeaturedJobs] = useState<Job[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([publicApi.stats(), jobsApi.featured(), publicApi.topCompanies()])
      .then(([s, j, c]) => {
        if (!active) return;
        setStats(s);
        setFeaturedJobs(j);
        setCompanies(c);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (keyword.trim()) params.set('keyword', keyword.trim());
    if (location.trim()) params.set('location', location.trim());
    navigate(`/jobs?${params.toString()}`);
  };

  const handleToggleSave = async (jobId: number) => {
    if (!user || user.role !== 'STUDENT') {
      showToast('Sign in as a student to save jobs.', 'info');
      navigate('/student/login');
      return;
    }
    try {
      const res = await studentApi.toggleSaveJob(jobId);
      setFeaturedJobs((prev) => prev.map((j) => (j.id === jobId ? { ...j, saved: res.saved } : j)));
      showToast(res.saved ? 'Job saved to your shortlist.' : 'Removed from saved jobs.', 'success');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <Navbar />

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200/70 bg-gradient-to-b from-slate-50 via-indigo-50/40 to-white pt-14 pb-20 lg:pt-20 lg:pb-24">
        <div className="pointer-events-none absolute -top-24 right-0 h-96 w-96 rounded-full bg-indigo-200/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-0 h-80 w-80 rounded-full bg-sky-200/30 blur-3xl" />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-indigo-700 shadow-xs">
              <Sparkles className="h-3.5 w-3.5" />
              Skill-Matched Talent Intelligence &amp; Career Platform
            </span>
            <h1 className="mt-6 font-display text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl leading-[1.1]">
              Hire smarter. Land roles{' '}
              <span className="bg-gradient-to-r from-indigo-600 to-slate-900 bg-clip-text text-transparent">
                built for your skills.
              </span>
            </h1>
            <p className="mt-5 text-base text-slate-600 sm:text-lg leading-relaxed">
              NexHire connects ambitious students and graduates with verified tech companies using automated resume
              parsing, ATS readiness checks, transparent skill-match scoring, and streamlined interview scheduling.
            </p>
          </div>

          {/* Search Bar */}
          <form
            onSubmit={handleSearch}
            className="mx-auto mt-10 max-w-4xl rounded-2xl border border-slate-200/90 bg-white p-2.5 shadow-card"
          >
            <div className="grid gap-2.5 md:grid-cols-[1.3fr_1fr_auto]">
              <div className="flex items-center gap-2.5 rounded-xl bg-slate-50 px-3.5 py-2.5">
                <Search className="h-4.5 w-4.5 text-slate-400 shrink-0" />
                <input
                  type="text"
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  placeholder="Job title, skill (e.g. Spring Boot, React), or company"
                  className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                />
              </div>
              <div className="flex items-center gap-2.5 rounded-xl bg-slate-50 px-3.5 py-2.5">
                <MapPin className="h-4.5 w-4.5 text-slate-400 shrink-0" />
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="City or Remote"
                  className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                />
              </div>
              <button type="submit" className="btn-primary px-6 py-3">
                Search Jobs
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </form>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3 text-xs font-medium text-slate-500">
            <span>Popular searches:</span>
            {['Java', 'React', 'Spring Boot', 'Internship', 'Remote'].map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => navigate(`/jobs?keyword=${encodeURIComponent(tag)}`)}
                className="rounded-full border border-slate-200 bg-white px-3 py-1 text-slate-700 transition-colors hover:border-indigo-300 hover:text-indigo-600"
              >
                {tag}
              </button>
            ))}
          </div>

          {/* Live Platform Statistics */}
          <div className="mt-14 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {[
              { label: 'Active Openings', value: stats ? `${stats.totalJobs}+` : '—', icon: Briefcase },
              { label: 'Hiring Companies', value: stats ? `${stats.totalCompanies}+` : '—', icon: Building2 },
              { label: 'Registered Talent', value: stats ? `${stats.totalStudents}+` : '—', icon: Users },
              { label: 'Applications Processed', value: stats ? `${stats.totalApplications}+` : '—', icon: TrendingUp },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.label} className="card-surface p-5 flex items-center gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="font-display text-2xl font-extrabold text-slate-900">{item.value}</p>
                    <p className="text-xs font-medium text-slate-500">{item.label}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Featured Jobs */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">Curated Opportunities</span>
            <h2 className="mt-1 font-display text-2xl font-extrabold text-slate-900 sm:text-3xl">
              Featured Jobs &amp; Internships
            </h2>
          </div>
          <Link to="/jobs" className="btn-secondary">
            Explore All Jobs
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loading ? (
          <CardSkeletonGrid count={6} />
        ) : (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {featuredJobs.map((job) => (
              <JobCard
                key={job.id}
                job={job}
                onToggleSave={user?.role === 'STUDENT' ? handleToggleSave : undefined}
              />
            ))}
          </div>
        )}
      </section>

      {/* Top Companies */}
      <section id="companies" className="border-y border-slate-200/80 bg-slate-50/70 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">Verified Employers</span>
            <h2 className="mt-1 font-display text-2xl font-extrabold text-slate-900 sm:text-3xl">
              Top Companies Hiring on NexHire
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Explore engineering-first organizations offering internships, graduate roles, and full-time positions.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {companies.map((c) => (
              <div
                key={c.id}
                onClick={() => navigate(`/jobs?keyword=${encodeURIComponent(c.name)}`)}
                className="card-surface cursor-pointer p-5 transition-all hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-card"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-900 font-display text-sm font-bold text-white">
                    {c.name.slice(0, 2).toUpperCase()}
                  </div>
                  {c.verified && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
                      <CheckCircle2 className="h-3 w-3" /> Verified
                    </span>
                  )}
                </div>
                <h3 className="mt-4 font-display text-base font-bold text-slate-900">{c.name}</h3>
                <p className="text-xs font-medium text-slate-500">{c.industry || 'Technology'}</p>
                <p className="mt-2 line-clamp-2 text-xs text-slate-600">{c.description}</p>
                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
                  <span className="text-slate-500">{c.headquarters || 'India'}</span>
                  <span className="font-semibold text-indigo-600">{c.activeJobsCount} open roles</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">Seamless Workflow</span>
          <h2 className="mt-1 font-display text-2xl font-extrabold text-slate-900 sm:text-3xl">
            How NexHire Works
          </h2>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {[
            {
              step: '01',
              title: 'Upload & Parse Resume',
              desc: 'Upload your PDF or DOCX resume. NexHire extracts your technical skills and education automatically for one-click review.',
              icon: FileSearch,
            },
            {
              step: '02',
              title: 'Transparent Skill Matching',
              desc: 'Every job displays a live skill-match percentage showing exactly which required skills you match and where to upskill.',
              icon: Sparkles,
            },
            {
              step: '03',
              title: 'Track & Interview',
              desc: 'Follow real-time application stages from Shortlisted to Interview Scheduled with calendar details and meeting links.',
              icon: ShieldCheck,
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.step} className="card-surface p-6 relative overflow-hidden">
                <span className="absolute right-5 top-4 font-display text-4xl font-extrabold text-slate-100">
                  {item.step}
                </span>
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-sm">
                  <Icon className="h-6 w-6" />
                </div>
                <h3 className="mt-5 font-display text-lg font-bold text-slate-900">{item.title}</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Testimonials */}
      <section className="border-t border-slate-200/80 bg-slate-900 py-16 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-300">
              <Award className="h-3.5 w-3.5" /> Proven Outcomes
            </span>
            <h2 className="mt-1 font-display text-2xl font-extrabold text-white sm:text-3xl">
              Trusted by Graduates &amp; Hiring Teams
            </h2>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {[
              {
                quote:
                  'Uploading my resume populated my Java and React skills in seconds. The match score helped me prioritize roles where I got shortlisted within 48 hours.',
                name: 'Riya Deshmukh',
                role: 'SDE-1, NovaTech Systems',
              },
              {
                quote:
                  'As a recruiter, filtering applicants by skill match and scheduling Google Meet rounds directly inside NexHire cut our screening time in half.',
                name: 'Vikram Malhotra',
                role: 'Lead Technical Recruiter',
              },
              {
                quote:
                  'The real-time application timeline removed all guesswork. I knew the exact day my status moved from Under Review to Interview Scheduled.',
                name: 'Karthik Iyer',
                role: 'MCA Graduate & Cloud Intern',
              },
            ].map((t) => (
              <div key={t.name} className="rounded-2xl border border-slate-800 bg-slate-800/60 p-6">
                <Quote className="h-6 w-6 text-indigo-400 mb-3" />
                <p className="text-sm text-slate-200 leading-relaxed">"{t.quote}"</p>
                <div className="mt-5 border-t border-slate-700/70 pt-4">
                  <p className="text-sm font-bold text-white">{t.name}</p>
                  <p className="text-xs text-indigo-300">{t.role}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 md:grid-cols-4">
            <div>
              <BrandLogo />
              <p className="mt-3 text-xs text-slate-500 leading-relaxed">
                NexHire — Next-gen talent intelligence connecting students, recruiters, and verified companies.
              </p>
            </div>
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900">For Candidates</h4>
              <ul className="mt-3 space-y-2 text-sm text-slate-600">
                <li><Link to="/jobs" className="hover:text-indigo-600">Browse Jobs</Link></li>
                <li><Link to="/student/register" className="hover:text-indigo-600">Student Sign Up</Link></li>
                <li><Link to="/student/login" className="hover:text-indigo-600">Student Login</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900">For Recruiters</h4>
              <ul className="mt-3 space-y-2 text-sm text-slate-600">
                <li><Link to="/recruiter/register" className="hover:text-indigo-600">Hire Talent</Link></li>
                <li><Link to="/recruiter/login" className="hover:text-indigo-600">Recruiter Login</Link></li>
                <li><Link to="/recruiter/jobs/new" className="hover:text-indigo-600">Post a Job</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900">Platform</h4>
              <ul className="mt-3 space-y-2 text-sm text-slate-600">
                <li><Link to="/admin/login" className="hover:text-indigo-600">Admin Console</Link></li>
                <li><a href="/#how-it-works" className="hover:text-indigo-600">How It Works</a></li>
                <li><a href="/#companies" className="hover:text-indigo-600">Top Companies</a></li>
              </ul>
            </div>
          </div>
          <div className="mt-10 border-t border-slate-100 pt-6 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
            <p>&copy; {new Date().getFullYear()} NexHire. Next-gen talent intelligence. All rights reserved.</p>
            <p>Built with Java 21, Spring Boot, MySQL &amp; React</p>
          </div>
        </div>
      </footer>
    </div>
  );
};
