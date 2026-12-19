import React from 'react';
import { Link } from 'react-router-dom';

export const NexHireLogoMark: React.FC<{ className?: string }> = ({ className = 'h-9 w-9' }) => (
  <svg
    viewBox="0 0 40 40"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="nexhireBrandGrad" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#0F172A" />
        <stop offset="55%" stopColor="#312E81" />
        <stop offset="100%" stopColor="#4F46E5" />
      </linearGradient>
    </defs>
    <rect width="40" height="40" rx="11" fill="url(#nexhireBrandGrad)" />
    <path
      d="M11.5 29V12L21.5 25V12"
      stroke="#FFFFFF"
      strokeWidth="2.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M21.5 14.5L29 11M29 11L27.5 17.5M29 11L22.5 11.5"
      stroke="#A5B4FC"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="11.5" cy="29" r="2.1" fill="#A5B4FC" />
    <circle cx="29" cy="11" r="2.3" fill="#34D399" />
  </svg>
);

export const BrandLogo: React.FC<{ to?: string; light?: boolean }> = ({ to = '/', light = false }) => (
  <Link to={to} className="inline-flex items-center gap-2.5 group">
    <div className="shrink-0 transition-transform duration-200 group-hover:scale-105 shadow-sm rounded-xl">
      <NexHireLogoMark className="h-9 w-9" />
    </div>
    <div className="flex flex-col leading-none">
      <span className={`font-display text-lg font-extrabold tracking-tight ${light ? 'text-white' : 'text-slate-900'}`}>
        Nex<span className="text-indigo-500">Hire</span>
      </span>
      <span className={`text-[10px] font-medium tracking-wider uppercase ${light ? 'text-slate-400' : 'text-slate-500'}`}>
        Next-gen talent intelligence
      </span>
    </div>
  </Link>
);
