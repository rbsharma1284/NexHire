import React from 'react';
import type { MonthlyTrendPoint } from '../types';

export const BarTrendChart: React.FC<{ data: MonthlyTrendPoint[] }> = ({ data }) => {
  const maxVal = Math.max(1, ...data.flatMap((d) => [d.users, d.jobs, d.applications]));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-slate-600">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-slate-900" /> New Users
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-indigo-600" /> Jobs Posted
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" /> Applications
        </span>
      </div>
      <div className="grid grid-cols-6 gap-3 items-end h-48 pt-4 border-b border-slate-200">
        {data.map((pt) => (
          <div key={pt.label} className="flex flex-col items-center gap-2 h-full justify-end">
            <div className="flex items-end gap-1.5 h-36 w-full justify-center">
              <div
                title={`${pt.users} Users`}
                style={{ height: `${Math.max(8, (pt.users / maxVal) * 100)}%` }}
                className="w-3 rounded-t-md bg-slate-900 transition-all"
              />
              <div
                title={`${pt.jobs} Jobs`}
                style={{ height: `${Math.max(8, (pt.jobs / maxVal) * 100)}%` }}
                className="w-3 rounded-t-md bg-indigo-600 transition-all"
              />
              <div
                title={`${pt.applications} Applications`}
                style={{ height: `${Math.max(8, (pt.applications / maxVal) * 100)}%` }}
                className="w-3 rounded-t-md bg-emerald-500 transition-all"
              />
            </div>
            <span className="text-xs font-semibold text-slate-500 pb-1">{pt.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export const HorizontalBreakdown: React.FC<{
  data: Record<string, number>;
  colors?: string[];
}> = ({ data, colors = ['bg-indigo-600', 'bg-slate-800', 'bg-emerald-500', 'bg-amber-500', 'bg-sky-500', 'bg-rose-500'] }) => {
  const entries = Object.entries(data);
  const total = Math.max(1, entries.reduce((acc, [, v]) => acc + v, 0));

  return (
    <div className="space-y-3">
      {entries.map(([key, value], idx) => {
        const pct = Math.round((value / total) * 100);
        return (
          <div key={key} className="space-y-1">
            <div className="flex items-center justify-between text-xs font-medium">
              <span className="text-slate-700">{key.replace(/_/g, ' ')}</span>
              <span className="text-slate-500 font-semibold">
                {value} ({pct}%)
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className={`h-full rounded-full ${colors[idx % colors.length]} transition-all duration-500`}
                style={{ width: `${Math.max(value > 0 ? 4 : 0, pct)}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
};
