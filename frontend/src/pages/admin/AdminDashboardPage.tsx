import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Briefcase,
  Building2,
  CalendarClock,
  FileCheck2,
  RefreshCw,
  ShieldAlert,
  Users,
} from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { PageLoader } from '../../components/LoadingSkeleton';
import { BarTrendChart, HorizontalBreakdown } from '../../components/AnalyticsCharts';
import { adminApi } from '../../api/services';
import type { AdminDashboard } from '../../types';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage } from '../../api/client';

export const AdminDashboardPage: React.FC = () => {
  const { showToast } = useToast();
  const [data, setData] = useState<AdminDashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);

  const loadDashboard = () => {
    adminApi
      .dashboard()
      .then(setData)
      .catch((err) => showToast(extractErrorMessage(err), 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadDashboard();
  }, [showToast]);

  const handleSyncLiveJobs = async () => {
    setSyncing(true);
    try {
      const res = await adminApi.syncLiveJobs();
      showToast(`${res.message} (${res.source})`, res.syncedCount > 0 ? 'success' : 'info');
      loadDashboard();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to sync live jobs'), 'error');
    } finally {
      setSyncing(false);
    }
  };

  if (loading || !data) {
    return (
      <DashboardLayout title="Admin Analytics">
        <PageLoader />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout
      title="Platform Analytics & Governance"
      subtitle="Monitor user growth, active job listings, hiring funnel health, and moderation reports."
      actions={
        <div className="flex items-center gap-2">
          <button type="button" onClick={handleSyncLiveJobs} disabled={syncing} className="btn-primary text-xs">
            <RefreshCw className={`h-4 w-4 ${syncing ? 'animate-spin' : ''}`} />
            {syncing ? 'Syncing Live Jobs...' : 'Sync Live Tech Jobs'}
          </button>
          <Link to="/admin/reports" className="btn-secondary">
            <ShieldAlert className="h-4 w-4 text-rose-600" />
            Open Reports ({data.openReports})
          </Link>
        </div>
      }
    >
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">
        {[
          { label: 'Total Users', value: data.totalUsers, icon: Users, to: '/admin/users' },
          { label: 'Students', value: data.totalStudents, icon: Users, to: '/admin/users' },
          { label: 'Recruiters', value: data.totalRecruiters, icon: Building2, to: '/admin/users' },
          { label: 'Active Jobs', value: data.activeJobs, icon: Briefcase, to: '/admin/jobs' },
          { label: 'Applications', value: data.totalApplications, icon: FileCheck2, to: '/admin/jobs' },
          { label: 'Interviews', value: data.scheduledInterviews, icon: CalendarClock, to: '/admin/reports' },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Link key={kpi.label} to={kpi.to} className="card-surface p-4 hover:border-indigo-200 transition-all">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <Icon className="h-4.5 w-4.5" />
              </div>
              <p className="mt-3 font-display text-2xl font-extrabold text-slate-900">{kpi.value}</p>
              <p className="text-xs font-medium text-slate-500">{kpi.label}</p>
            </Link>
          );
        })}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="card-surface p-6 lg:col-span-2">
          <h2 className="font-display text-base font-bold text-slate-900 mb-4">
            6-Month Platform Growth (Users, Jobs &amp; Applications)
          </h2>
          <BarTrendChart data={data.monthlyTrends} />
        </div>

        <div className="card-surface p-6">
          <h2 className="font-display text-base font-bold text-slate-900 mb-4">Employment Types</h2>
          <HorizontalBreakdown data={data.jobTypeBreakdown} />
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="card-surface p-6">
          <h2 className="font-display text-base font-bold text-slate-900 mb-4">Application Pipeline Distribution</h2>
          <HorizontalBreakdown data={data.applicationStatusBreakdown} />
        </div>

        <div className="card-surface p-6 flex flex-col justify-between">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900">Quick Governance Actions</h2>
            <p className="mt-1 text-xs text-slate-500">Jump directly into account, company, or listing moderation.</p>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <Link to="/admin/users" className="btn-secondary justify-start">
                <Users className="h-4 w-4 text-indigo-600" /> Manage Users
              </Link>
              <Link to="/admin/companies" className="btn-secondary justify-start">
                <Building2 className="h-4 w-4 text-indigo-600" /> Verify Companies
              </Link>
              <Link to="/admin/jobs" className="btn-secondary justify-start">
                <Briefcase className="h-4 w-4 text-indigo-600" /> Moderate Jobs
              </Link>
              <Link to="/admin/reports" className="btn-secondary justify-start">
                <ShieldAlert className="h-4 w-4 text-rose-600" /> Review Reports
              </Link>
            </div>
          </div>
          <p className="mt-4 text-xs text-slate-400">
            Total companies registered: {data.totalCompanies} • Total jobs ever created: {data.totalJobs}
          </p>
        </div>
      </div>
    </DashboardLayout>
  );
};
