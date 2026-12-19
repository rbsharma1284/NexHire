import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bell, LayoutDashboard, LogOut, Menu, X } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { useAuth } from '../context/AuthContext';

export const Navbar: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const dashboardPath =
    user?.role === 'STUDENT'
      ? '/student/dashboard'
      : user?.role === 'RECRUITER'
      ? '/recruiter/dashboard'
      : '/admin/dashboard';

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/85 backdrop-blur-lg">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <BrandLogo />

        <nav className="hidden items-center gap-7 md:flex">
          <Link to="/jobs" className="text-sm font-medium text-slate-600 transition-colors hover:text-indigo-600">
            Browse Jobs
          </Link>
          <a href="/#companies" className="text-sm font-medium text-slate-600 transition-colors hover:text-indigo-600">
            Top Companies
          </a>
          <a href="/#how-it-works" className="text-sm font-medium text-slate-600 transition-colors hover:text-indigo-600">
            How It Works
          </a>
          <Link to="/recruiter/login" className="text-sm font-medium text-slate-600 transition-colors hover:text-indigo-600">
            For Recruiters
          </Link>
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          {user ? (
            <>
              <Link
                to="/notifications"
                className="rounded-xl border border-slate-200 p-2 text-slate-600 transition-colors hover:bg-slate-50 hover:text-indigo-600"
                title="Notifications"
              >
                <Bell className="h-4.5 w-4.5" />
              </Link>
              <Link to={dashboardPath} className="btn-primary">
                <LayoutDashboard className="h-4 w-4" />
                Dashboard
              </Link>
              <button onClick={handleLogout} className="btn-secondary px-3" title="Sign out">
                <LogOut className="h-4 w-4" />
              </button>
            </>
          ) : (
            <>
              <Link to="/student/login" className="btn-secondary">
                Sign In
              </Link>
              <Link to="/student/register" className="btn-primary">
                Get Started
              </Link>
            </>
          )}
        </div>

        <button
          onClick={() => setOpen((p) => !p)}
          className="rounded-xl border border-slate-200 p-2 text-slate-700 md:hidden"
          aria-label="Toggle menu"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 space-y-3 md:hidden">
          <Link to="/jobs" onClick={() => setOpen(false)} className="block py-1.5 text-sm font-medium text-slate-700">
            Browse Jobs
          </Link>
          <a href="/#companies" onClick={() => setOpen(false)} className="block py-1.5 text-sm font-medium text-slate-700">
            Top Companies
          </a>
          <a href="/#how-it-works" onClick={() => setOpen(false)} className="block py-1.5 text-sm font-medium text-slate-700">
            How It Works
          </a>
          {user ? (
            <div className="flex flex-col gap-2 pt-2 border-t border-slate-100">
              <Link to={dashboardPath} onClick={() => setOpen(false)} className="btn-primary w-full">
                Go to Dashboard
              </Link>
              <button onClick={handleLogout} className="btn-secondary w-full">
                Sign Out
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-2 pt-2 border-t border-slate-100">
              <Link to="/student/login" onClick={() => setOpen(false)} className="btn-secondary w-full">
                Student Login
              </Link>
              <Link to="/recruiter/login" onClick={() => setOpen(false)} className="btn-secondary w-full">
                Recruiter Login
              </Link>
              <Link to="/student/register" onClick={() => setOpen(false)} className="btn-primary w-full">
                Create Free Account
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
};
