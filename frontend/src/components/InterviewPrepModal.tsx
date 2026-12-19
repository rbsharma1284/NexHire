import React, { useEffect, useState } from 'react';
import { BookOpenCheck, CheckCircle2, Lightbulb, Sparkles, X } from 'lucide-react';
import { jobsApi } from '../api/services';
import type { InterviewPrep } from '../types';
import { useToast } from '../context/ToastContext';
import { extractErrorMessage } from '../api/client';

export const InterviewPrepModal: React.FC<{
  jobId: number;
  onClose: () => void;
}> = ({ jobId, onClose }) => {
  const { showToast } = useToast();
  const [prep, setPrep] = useState<InterviewPrep | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    jobsApi
      .interviewPrep(jobId)
      .then(setPrep)
      .catch((err) => {
        showToast(extractErrorMessage(err), 'error');
        onClose();
      })
      .finally(() => setLoading(false));
  }, [jobId, onClose, showToast]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
      <div className="card-surface w-full max-w-2xl max-h-[88vh] overflow-y-auto p-6 space-y-5 animate-slide-up">
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700">
              <Sparkles className="h-3 w-3" /> Role-Specific Interview Prep
            </span>
            <h3 className="mt-2 font-display text-lg font-bold text-slate-900">
              {prep ? `${prep.jobTitle} — ${prep.companyName}` : 'Preparing question bank...'}
            </h3>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700">
            <X className="h-5 w-5" />
          </button>
        </div>

        {loading || !prep ? (
          <p className="py-10 text-center text-sm text-slate-500">Generating questions for this role&apos;s stack...</p>
        ) : (
          <>
            <div className="space-y-3">
              <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                <BookOpenCheck className="h-4 w-4 text-indigo-600" /> Curated Practice Questions
              </h4>
              {prep.questions.map((q, idx) => (
                <div key={idx} className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 space-y-2">
                  <div className="flex items-center gap-2 text-[11px] font-bold">
                    <span className="rounded-md bg-indigo-600 px-2 py-0.5 text-white">{q.category}</span>
                    <span className="text-indigo-700">{q.topic}</span>
                  </div>
                  <p className="text-sm font-semibold text-slate-900">{q.question}</p>
                  <p className="flex items-start gap-1.5 text-xs text-slate-600 bg-white rounded-lg p-2.5 border border-slate-100">
                    <Lightbulb className="h-3.5 w-3.5 text-amber-500 shrink-0 mt-0.5" />
                    <span><strong>How to answer:</strong> {q.hint}</span>
                  </p>
                </div>
              ))}
            </div>

            <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-800">Pre-Interview Checklist</h4>
              <ul className="space-y-1.5">
                {prep.checklist.map((item, i) => (
                  <li key={i} className="flex items-start gap-2 text-xs text-slate-700">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
