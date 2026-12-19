import React from 'react';
import { Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';

export const BrandLogo: React.FC<{ to?: string; light?: boolean }> = ({ to = '/', light = false }) => (
  <Link to={to} className="inline-flex items-center gap-2.5 group">
    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-slate-900 via-indigo-900 to-indigo-600 text-white shadow-sm transition-transform group-hover:scale-105">
      <Sparkles className="h-4.5 w-4.5" />
    </div>
    <div className="flex flex-col leading-none">
      <span className={`font-display text-lg font-extrabold tracking-tight ${light ? 'text-white' : 'text-slate-900'}`}>
        Smart<span className="text-indigo-500">Hire</span>
      </span>
      <span className={`text-[10px] font-medium tracking-wider uppercase ${light ? 'text-slate-400' : 'text-slate-500'}`}>
        Talent Intelligence
      </span>
    </div>
  </Link>
);
