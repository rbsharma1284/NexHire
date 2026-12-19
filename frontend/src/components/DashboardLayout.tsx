import React, { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  Bookmark,
  Briefcase,
  Building2,
  CalendarClock,
  FileCheck2,
  FileSearch,
  LayoutDashboard,
  LogOut,
  Menu,
  PlusCircle,
  Search,
  ShieldAlert,
  Sparkles,
  UserCircle,
  Users,
  X,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { useAuth } from '../context/AuthContext';
import { notificationsApi } from '../api/services';

interface NavItem {
  label: string;
  to: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const DashboardLayout: React.FC<{
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}> = ({ title, subtitle, actions, children }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    let mounted = true;
    notificationsApi
      .unreadCount()
      .then((res) => {
        if (mounted) setUnreadCount(res.unreadCount);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  const navItems: NavItem[] =
    user?.role === 'STUDENT'
      ? [
          { label: 'Dashboard', to: '/student/dashboard', icon: LayoutDashboard },
          { label: 'Browse Jobs', to: '/jobs', icon: Search },
          { label: 'Recommended Jobs', to: '/student/recommended', icon: Sparkles },
          { label: 'ATS Resume Scanner', to: '/student/ats-scanner', icon: FileSearch },
          { label: 'My Applications', to: '/student/applications', icon: FileCheck2 },
          { label: 'Saved Jobs', to: '/student/saved', icon: Bookmark },
          { label: 'Interviews', to: '/student/interviews', icon: CalendarClock },
          { label: 'Profile & Resume', to: '/student/profile', icon: UserCircle },
          { label: 'Notifications', to: '/notifications', icon: Bell },
        ]
      : user?.role === 'RECRUITER'
      ? [
          { label: 'Dashboard', to: '/recruiter/dashboard', icon: LayoutDashboard },
          { label: 'Post a Job', to: '/recruiter/jobs/new', icon: PlusCircle },
          { label: 'Manage Jobs', to: '/recruiter/jobs', icon: Briefcase },
          { label: 'Applicants', to: '/recruiter/applicants', icon: Users },
          { label: 'Interviews', to: '/recruiter/interviews', icon: CalendarClock },
          { label: 'Company Profile', to: '/recruiter/company', icon: Building2 },
          { label: 'Notifications', to: '/notifications', icon: Bell },
        ]
      : [
          { label: 'Analytics Overview', to: '/admin/dashboard', icon: BarChart3 },
          { label: 'Users & Accounts', to: '/admin/users', icon: Users },
          { label: 'Jobs & Listings', to: '/admin/jobs', icon: Briefcase },
          { label: 'Companies', to: '/admin/companies', icon: Building2 },
          { label: 'Reported Content', to: '/admin/reports', icon: ShieldAlert },
          { label: 'Notifications', to: '/notifications', icon: Bell },
        ];

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-slate-950 text-slate-200 px-4 py-5">
      <div>
        <div className="px-2 pb-6 border-b border-slate-800/80">
          <BrandLogo light />
        </div>
        <div className="mt-5 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-indigo-600 text-white shadow-glow'
                      : 'text-slate-300 hover:bg-slate-900 hover:text-white'
                  }`
                }
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4.5 w-4.5" />
                  {item.label}
                </span>
                {item.to === '/notifications' && unreadCount > 0 && (
                  <span className="rounded-full bg-rose-500 px-2 py-0.5 text-[10px] font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </NavLink>
            );
          })}
        </div>
      </div>

      <div className="border-t border-slate-800/80 pt-4 space-y-3">
        <div className="flex items-center gap-3 rounded-xl bg-slate-900/80 p-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-500/20 font-display text-sm font-bold text-indigo-300">
            {user?.fullName?.charAt(0).toUpperCase() ?? 'U'}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-white">{user?.fullName}</p>
            <p className="truncate text-[11px] font-medium uppercase tracking-wide text-indigo-300">
              {user?.role}
            </p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-800 bg-slate-900/60 px-3 py-2 text-xs font-semibold text-slate-300 transition-colors hover:bg-slate-800 hover:text-white"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block lg:w-64 lg:shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs" onClick={() => setSidebarOpen(false)} />
          <div className="relative w-72 max-w-full h-full z-10">
            <button
              onClick={() => setSidebarOpen(false)}
              className="absolute right-3 top-4 rounded-lg p-1.5 text-slate-400 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex flex-1 flex-col min-w-0">
        <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
          <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3 min-w-0">
              <button
                onClick={() => setSidebarOpen(true)}
                className="rounded-xl border border-slate-200 p-2 text-slate-700 lg:hidden"
                aria-label="Open sidebar"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                <h1 className="truncate font-display text-xl font-bold text-slate-900 sm:text-2xl">{title}</h1>
                {subtitle && <p className="truncate text-sm text-slate-500">{subtitle}</p>}
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Link
                to="/notifications"
                className="relative rounded-xl border border-slate-200 bg-white p-2.5 text-slate-600 transition-colors hover:bg-slate-50 hover:text-indigo-600"
                title="Notifications"
              >
                <Bell className="h-4.5 w-4.5" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </Link>
              {actions}
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 max-w-7xl w-full mx-auto animate-fade-in">
          {children}
        </main>
      </div>
    </div>
  );
};
