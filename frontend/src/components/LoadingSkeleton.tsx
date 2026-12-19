import React from 'react';

export const PageLoader: React.FC<{ message?: string }> = ({ message = 'Loading workspace...' }) => (
  <div className="flex min-h-[320px] flex-col items-center justify-center gap-3 py-12">
    <div className="h-9 w-9 animate-spin rounded-full border-3 border-indigo-100 border-t-indigo-600" style={{ borderWidth: '3px' }} />
    <p className="text-sm font-medium text-slate-500">{message}</p>
  </div>
);

export const CardSkeletonGrid: React.FC<{ count?: number }> = ({ count = 6 }) => (
  <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
    {Array.from({ length: count }).map((_, i) => (
      <div key={i} className="card-surface p-5 animate-pulse space-y-4">
        <div className="flex items-center gap-3">
          <div className="h-11 w-11 rounded-xl bg-slate-200" />
          <div className="space-y-2 flex-1">
            <div className="h-4 w-3/4 rounded bg-slate-200" />
            <div className="h-3 w-1/2 rounded bg-slate-100" />
          </div>
        </div>
        <div className="h-3 w-full rounded bg-slate-100" />
        <div className="flex gap-2">
          <div className="h-6 w-16 rounded-full bg-slate-100" />
          <div className="h-6 w-16 rounded-full bg-slate-100" />
        </div>
      </div>
    ))}
  </div>
);
