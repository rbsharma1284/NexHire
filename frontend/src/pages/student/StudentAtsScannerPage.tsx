import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, FileSearch, Sparkles, AlertTriangle, ArrowRight } from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { PageLoader } from '../../components/LoadingSkeleton';
import { jobsApi, studentApi } from '../../api/services';
import type { AtsAnalysis, Job, Resume } from '../../types';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage } from '../../api/client';

export const StudentAtsScannerPage: React.FC = () => {
  const { showToast } = useToast();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [selectedJobId, setSelectedJobId] = useState<number | ''>('');
  const [selectedResumeId, setSelectedResumeId] = useState<number | ''>('');
  const [customText, setCustomText] = useState('');
  const [analysis, setAnalysis] = useState<AtsAnalysis | null>(null);
  const [loading, setLoading] = useState(true);
  const [scanning, setScanning] = useState(false);

  useEffect(() => {
    Promise.all([jobsApi.search({ page: 0, size: 30 }), studentApi.getProfile()])
      .then(([jobsPage, prof]) => {
        setJobs(jobsPage.content);
        if (jobsPage.content.length > 0) setSelectedJobId(jobsPage.content[0].id);
        setResumes(prof.resumes);
        const def = prof.resumes.find((r) => r.isDefault) ?? prof.resumes[0];
        if (def) setSelectedResumeId(def.id);
      })
      .catch((err) => showToast(extractErrorMessage(err), 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedJobId) return;
    setScanning(true);
    try {
      const res = await studentApi.analyzeAts({
        jobId: Number(selectedJobId),
        resumeId: selectedResumeId ? Number(selectedResumeId) : null,
        customResumeText: customText.trim() || undefined,
      });
      setAnalysis(res);
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setScanning(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout title="ATS Resume Score & Keyword Analyzer">
        <PageLoader />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout
      title="ATS Resume Score & Keyword Analyzer"
      subtitle="Scan your PDF/DOCX resume against any job description before applying."
    >
      <div className="grid gap-6 lg:grid-cols-[420px_1fr]">
        <form onSubmit={handleAnalyze} className="card-surface p-6 space-y-4 h-fit">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <FileSearch className="h-5 w-5 text-indigo-600" />
            <h2 className="font-display text-base font-bold text-slate-900">Configure Scan</h2>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Target Job *</label>
            <select
              required
              value={selectedJobId}
              onChange={(e) => setSelectedJobId(Number(e.target.value))}
              className="input-field"
            >
              {jobs.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.title} — {j.company.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Resume Source</label>
            <select
              value={selectedResumeId}
              onChange={(e) => setSelectedResumeId(e.target.value ? Number(e.target.value) : '')}
              className="input-field"
            >
              <option value="">NexHire Profile Summary</option>
              {resumes.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.fileName} ({r.fileType})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Or Paste Updated Resume Text (Optional Simulator)
            </label>
            <textarea
              rows={5}
              value={customText}
              onChange={(e) => setCustomText(e.target.value)}
              placeholder="Paste revised bullets or resume text here to test how your ATS score improves..."
              className="input-field text-xs"
            />
          </div>

          <button type="submit" disabled={scanning || !selectedJobId} className="btn-primary w-full">
            <Sparkles className="h-4 w-4" />
            {scanning ? 'Scanning Resume...' : 'Run ATS Scan'}
          </button>
        </form>

        <div>
          {!analysis ? (
            <div className="card-surface p-12 text-center space-y-3">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
                <FileSearch className="h-6 w-6" />
              </div>
              <h3 className="font-display text-lg font-bold text-slate-900">Check Your ATS Compatibility</h3>
              <p className="mx-auto max-w-md text-sm text-slate-500">
                Select a target job and click <strong>Run ATS Scan</strong> to see your ATS score, missing JD keywords, impact metric checks, and actionable improvements.
              </p>
            </div>
          ) : (
            <div className="card-surface p-6 sm:p-8 space-y-6 animate-fade-in">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-5">
                <div>
                  <p className="text-xs font-semibold text-indigo-600">{analysis.companyName}</p>
                  <h3 className="font-display text-xl font-extrabold text-slate-900">{analysis.jobTitle}</h3>
                  <p className="text-xs text-slate-500 mt-0.5">Scanned: {analysis.resumeName} ({analysis.wordCount} words)</p>
                </div>
                <div className="text-right">
                  <div className="font-display text-4xl font-extrabold text-indigo-600">{analysis.atsScore}/100</div>
                  <p className="text-xs font-semibold text-slate-500">ATS Readiness Score</p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="rounded-xl bg-slate-50 p-3 border border-slate-100">
                  <p className="font-display text-lg font-bold text-slate-900">{analysis.keywordMatchRate}%</p>
                  <p className="text-[11px] text-slate-500">Keyword Match</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3 border border-slate-100">
                  <p className={`font-display text-lg font-bold ${analysis.hasQuantifiedImpact ? 'text-emerald-600' : 'text-amber-600'}`}>
                    {analysis.hasQuantifiedImpact ? 'Yes ✓' : 'Missing'}
                  </p>
                  <p className="text-[11px] text-slate-500">Quantified Metrics</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3 border border-slate-100">
                  <p className={`font-display text-lg font-bold ${analysis.hasActionVerbs ? 'text-emerald-600' : 'text-amber-600'}`}>
                    {analysis.hasActionVerbs ? 'Strong ✓' : 'Weak'}
                  </p>
                  <p className="text-[11px] text-slate-500">Action Verbs</p>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 mb-2">
                    Matched JD Keywords ({analysis.matchedKeywords.length})
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {analysis.matchedKeywords.map((k) => (
                      <span key={k} className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                        {k}
                      </span>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-amber-700 mb-2">
                    Missing Keywords ({analysis.missingKeywords.length})
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {analysis.missingKeywords.length > 0 ? (
                      analysis.missingKeywords.map((k) => (
                        <span key={k} className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700">
                          {k}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-emerald-600 font-medium">All target keywords covered!</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-indigo-100 bg-indigo-50/60 p-4 space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-800">Actionable Recommendations</h4>
                {analysis.suggestions.map((s, idx) => (
                  <p key={idx} className="flex items-start gap-2 text-xs text-slate-700">
                    {analysis.atsScore >= 75 ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                    ) : (
                      <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
                    )}
                    <span>{s}</span>
                  </p>
                ))}
              </div>

              <div className="flex justify-end">
                <Link to={`/jobs/${analysis.jobId}`} className="btn-primary">
                  Open Job &amp; Apply <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};
