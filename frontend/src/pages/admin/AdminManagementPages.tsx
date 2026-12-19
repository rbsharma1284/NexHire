import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, RefreshCw, Search, ShieldAlert, Trash2, UserCheck, UserX } from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { PageLoader } from '../../components/LoadingSkeleton';
import { JobStatusBadge } from '../../components/StatusBadge';
import { adminApi } from '../../api/services';
import type { Company, Job, JobStatus, ReportStatus, ReportedContent, Role, UserSummary } from '../../types';
import { formatRelativeDate } from '../../utils/formatters';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage } from '../../api/client';

export const AdminUsersPage: React.FC = () => {
  const { showToast } = useToast();
  const [users, setUsers] = useState<UserSummary[]>([]);
  const [role, setRole] = useState<Role | ''>('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    setLoading(true);
    adminApi
      .users({ role, search: search || undefined, page: 0, size: 50 })
      .then((res) => setUsers(res.content))
      .catch((err) => showToast(extractErrorMessage(err), 'error'))
      .finally(() => setLoading(false));
  }, [role, search, showToast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleToggleActive = async (id: number) => {
    try {
      const updated = await adminApi.toggleUserActive(id);
      setUsers((prev) => prev.map((u) => (u.id === id ? updated : u)));
      showToast(`Account ${updated.active ? 'activated' : 'deactivated'}.`, 'success');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  return (
    <DashboardLayout title="User & Account Management" subtitle="Activate or deactivate student and recruiter accounts.">
      <div className="card-surface p-4 mb-6 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or email..."
            className="input-field pl-10"
          />
        </div>
        <select value={role} onChange={(e) => setRole(e.target.value as Role | '')} className="input-field w-48">
          <option value="">All Roles</option>
          <option value="STUDENT">Students</option>
          <option value="RECRUITER">Recruiters</option>
          <option value="ADMIN">Admins</option>
        </select>
      </div>

      {loading ? (
        <PageLoader />
      ) : (
        <div className="card-surface overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3.5">User</th>
                <th className="px-5 py-3.5">Role</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5">Joined</th>
                <th className="px-5 py-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3.5">
                    <p className="font-semibold text-slate-900">{u.fullName}</p>
                    <p className="text-xs text-slate-500">{u.email}</p>
                  </td>
                  <td className="px-5 py-3.5">
                    <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                      {u.role}
                    </span>
                  </td>
                  <td className="px-5 py-3.5">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        u.active ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                      }`}
                    >
                      {u.active ? 'Active' : 'Deactivated'}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-xs text-slate-500">{formatRelativeDate(u.createdAt)}</td>
                  <td className="px-5 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => handleToggleActive(u.id)}
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                        u.active
                          ? 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                          : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                      }`}
                    >
                      {u.active ? <UserX className="h-3.5 w-3.5" /> : <UserCheck className="h-3.5 w-3.5" />}
                      {u.active ? 'Deactivate' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </DashboardLayout>
  );
};

export const AdminCompaniesPage: React.FC = () => {
  const { showToast } = useToast();
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminApi
      .companies({ page: 0, size: 50 })
      .then((res) => setCompanies(res.content))
      .catch((err) => showToast(extractErrorMessage(err), 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  const handleToggleVerify = async (id: number) => {
    try {
      const updated = await adminApi.toggleCompanyVerify(id);
      setCompanies((prev) => prev.map((c) => (c.id === id ? updated : c)));
      showToast(`${updated.name} ${updated.verified ? 'verified' : 'unverified'}.`, 'success');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  return (
    <DashboardLayout title="Company Directory Moderation" subtitle="Verify employer profiles across the NexHire network.">
      {loading ? (
        <PageLoader />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {companies.map((c) => (
            <div key={c.id} className="card-surface p-5 flex items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-display text-base font-bold text-slate-900">{c.name}</h3>
                  {c.verified && <CheckCircle2 className="h-4 w-4 text-indigo-600" />}
                </div>
                <p className="text-xs text-slate-500">
                  {c.industry || 'Technology'} • {c.headquarters || 'India'} • {c.activeJobsCount} active jobs
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleToggleVerify(c.id)}
                className={c.verified ? 'btn-secondary text-xs' : 'btn-primary text-xs'}
              >
                {c.verified ? 'Revoke Verification' : 'Verify Company'}
              </button>
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
};

export const AdminJobsPage: React.FC = () => {
  const { showToast } = useToast();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);

  const loadJobs = useCallback(() => {
    setLoading(true);
    adminApi
      .jobs(0, 50)
      .then((res) => setJobs(res.content))
      .catch((err) => showToast(extractErrorMessage(err), 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  useEffect(() => {
    loadJobs();
  }, [loadJobs]);

  const handleSyncLive = async () => {
    setSyncing(true);
    try {
      const res = await adminApi.syncLiveJobs();
      showToast(`${res.message} (${res.source})`, res.syncedCount > 0 ? 'success' : 'info');
      loadJobs();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setSyncing(false);
    }
  };

  const handleStatusChange = async (id: number, status: JobStatus) => {
    try {
      const updated = await adminApi.updateJobStatus(id, status);
      setJobs((prev) => prev.map((j) => (j.id === id ? updated : j)));
      showToast('Job status updated.', 'success');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Delete this job listing permanently?')) return;
    try {
      await adminApi.deleteJob(id);
      setJobs((prev) => prev.filter((j) => j.id !== id));
      showToast('Job deleted.', 'info');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  return (
    <DashboardLayout
      title="Platform Job Listings"
      subtitle="Pause, close, sync live external feeds, or moderate job postings across all recruiters."
      actions={
        <button type="button" onClick={handleSyncLive} disabled={syncing} className="btn-primary">
          <RefreshCw className={`h-4 w-4 ${syncing ? 'animate-spin' : ''}`} />
          {syncing ? 'Syncing Live Feed...' : 'Sync Live Tech Jobs'}
        </button>
      }
    >
      {loading ? (
        <PageLoader />
      ) : (
        <div className="space-y-3">
          {jobs.map((j) => (
            <div key={j.id} className="card-surface p-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2.5">
                  <h3 className="font-display text-base font-bold text-slate-900">{j.title}</h3>
                  <JobStatusBadge status={j.status} />
                </div>
                <p className="text-xs text-slate-500">
                  {j.company.name} • {j.location} • {j.applicantsCount} applicants
                </p>
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={j.status}
                  onChange={(e) => handleStatusChange(j.id, e.target.value as JobStatus)}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700"
                >
                  <option value="ACTIVE">Active</option>
                  <option value="PAUSED">Paused</option>
                  <option value="CLOSED">Closed</option>
                </select>
                <button
                  type="button"
                  onClick={() => handleDelete(j.id)}
                  className="rounded-xl border border-rose-200 bg-white p-2 text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
};

export const AdminReportsPage: React.FC = () => {
  const { showToast } = useToast();
  const [reports, setReports] = useState<ReportedContent[]>([]);
  const [filterStatus, setFilterStatus] = useState<ReportStatus | ''>('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    setLoading(true);
    adminApi
      .reports({ status: filterStatus, page: 0, size: 50 })
      .then((res) => setReports(res.content))
      .catch((err) => showToast(extractErrorMessage(err), 'error'))
      .finally(() => setLoading(false));
  }, [filterStatus, showToast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleResolve = async (id: number, status: ReportStatus) => {
    try {
      const updated = await adminApi.resolveReport(id, {
        status,
        adminNotes: status === 'RESOLVED' ? 'Reviewed and actioned by platform administrator.' : 'Dismissed after verification.',
      });
      setReports((prev) => prev.map((r) => (r.id === id ? updated : r)));
      showToast(`Report marked as ${status}.`, 'success');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  return (
    <DashboardLayout title="Reported Content & Trust" subtitle="Investigate user-flagged job listings, companies, or accounts.">
      <div className="mb-5 flex gap-2">
        {(['', 'OPEN', 'RESOLVED', 'DISMISSED'] as const).map((st) => (
          <button
            key={st || 'ALL'}
            onClick={() => setFilterStatus(st)}
            className={`rounded-xl px-3.5 py-2 text-xs font-semibold ${
              filterStatus === st ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-600'
            }`}
          >
            {st || 'All Reports'}
          </button>
        ))}
      </div>

      {loading ? (
        <PageLoader />
      ) : reports.length === 0 ? (
        <div className="card-surface p-10 text-center text-sm text-slate-500">
          <ShieldAlert className="h-8 w-8 text-slate-300 mx-auto mb-2" />
          No reports matching the selected filter.
        </div>
      ) : (
        <div className="space-y-4">
          {reports.map((rep) => (
            <div key={rep.id} className="card-surface p-5 flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="rounded-lg bg-indigo-50 px-2.5 py-0.5 text-xs font-bold text-indigo-700">
                    {rep.targetSummary}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      rep.status === 'OPEN'
                        ? 'bg-amber-50 text-amber-700'
                        : rep.status === 'RESOLVED'
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {rep.status}
                  </span>
                </div>
                <p className="text-sm font-bold text-slate-900">{rep.reason}</p>
                {rep.details && <p className="text-xs text-slate-600">{rep.details}</p>}
                <p className="text-[11px] text-slate-400">
                  Reported by {rep.reporterName} • {formatRelativeDate(rep.createdAt)}
                </p>
              </div>
              {rep.status === 'OPEN' && (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleResolve(rep.id, 'RESOLVED')}
                    className="btn-primary px-3 py-1.5 text-xs"
                  >
                    Mark Resolved
                  </button>
                  <button
                    type="button"
                    onClick={() => handleResolve(rep.id, 'DISMISSED')}
                    className="btn-secondary px-3 py-1.5 text-xs"
                  >
                    Dismiss
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
};
