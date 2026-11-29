import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  Building2,
  Download,
  Flag,
  Printer,
  Settings,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { BENGALURU_WARDS, MUNICIPAL_DEPARTMENTS } from '../data/bengaluruData';
import { ALL_MAP_PROVIDERS, MapProviderId } from '../services/mapProvider';
import {
  CivicReport,
  ModerationItem,
  RewardTransaction,
  ScreenRoute,
  UserProfile,
} from '../types/civic';
import { RewardStatusText } from './StatusMeta';

interface AdminDashboardProps {
  route: ScreenRoute;
  reports: CivicReport[];
  moderationQueue: ModerationItem[];
  rewardTransactions: RewardTransaction[];
  mapProviderId: MapProviderId;
  onChangeMapProvider: (id: MapProviderId) => void;
  onResolveModeration: (id: string, resolution: ModerationItem['status']) => void;
  onApproveReward: (txId: string, status: RewardTransaction['status']) => void;
  onNavigate: (route: ScreenRoute) => void;
}

interface ManagedAccount {
  id: string;
  name: string;
  email: string;
  role: UserProfile['role'];
  wardOrDept: string;
  approved: boolean;
  verified: boolean;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  reports,
  moderationQueue,
  rewardTransactions,
  mapProviderId,
  onChangeMapProvider,
  onResolveModeration,
  onApproveReward,
}) => {
  const [section, setSection] = useState<'analytics' | 'users' | 'departments' | 'moderation' | 'rewards' | 'settings'>('analytics');
  const [accounts, setAccounts] = useState<ManagedAccount[]>([
    { id: 'u-1', name: 'Ananya Rao', email: 'ananya.rao@bengaluru.demo', role: 'citizen', wardOrDept: 'Indiranagar Ward 80', approved: true, verified: true },
    { id: 'u-2', name: 'Er. Rajesh Kumar', email: 'rajesh.kumar@bbmp.gov.demo', role: 'agent', wardOrDept: 'BBMP Road Infrastructure', approved: true, verified: true },
    { id: 'u-3', name: 'Smt. Deepthi Gowda', email: 'deepthi.g@bwssb.gov.demo', role: 'agent', wardOrDept: 'BWSSB Water & Sewerage', approved: false, verified: true },
    { id: 'u-4', name: 'Rohan Kulkarni', email: 'rohan.btm@bengaluru.demo', role: 'citizen', wardOrDept: 'BTM Layout Ward 176', approved: true, verified: false },
  ]);
  const [expansionCities, setExpansionCities] = useState<string[]>(['Bengaluru (Active)', 'Mysuru (Staging)', 'Hubballi-Dharwad (Planned)']);
  const [cashRewardEnabled, setCashRewardEnabled] = useState(false);

  const categoryBreakdown = useMemo(() => {
    const counts = new Map<string, number>();
    reports.forEach((r) => counts.set(r.category, (counts.get(r.category) ?? 0) + 1));
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  }, [reports]);

  const resolvedCount = reports.filter((r) => r.status === 'Resolved').length;
  const resolutionRate = reports.length ? Math.round((resolvedCount / reports.length) * 100) : 0;

  const handleExportCSV = () => {
    const header = ['ComplaintID', 'Title', 'Category', 'Severity', 'Status', 'Ward', 'Department', 'Supporters'];
    const rows = reports.map((r) => [
      r.complaintId,
      `"${r.title.replace(/"/g, '""')}"`,
      r.category,
      r.severity,
      r.status,
      `"${r.wardName}"`,
      `"${r.departmentName}"`,
      r.supportersCount,
    ]);
    const csv = [header.join(','), ...rows.map((row) => row.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'nagarakshak-bengaluru-analytics.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      <div className="flex flex-col lg:flex-row gap-6">
        <aside className="lg:w-64 shrink-0 space-y-2">
          <div className="premium-card rounded-2xl border border-slate-200/70 dark:border-white/10 p-4">
            <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">Administrator Console</p>
            <p className="mt-1 text-sm font-bold text-slate-900 dark:text-white">Bengaluru Command</p>
            <p className="text-xs text-slate-500">Role-Based Governance & Audit</p>
          </div>

          <nav className="premium-card rounded-2xl border border-slate-200/70 dark:border-white/10 p-2 space-y-1">
            {(
              [
                { id: 'analytics', label: 'Analytics & Export', icon: <BarChart3 className="w-4 h-4" /> },
                { id: 'users', label: 'Users & Agent Approvals', icon: <Users className="w-4 h-4" /> },
                { id: 'departments', label: 'Departments & Wards', icon: <Building2 className="w-4 h-4" /> },
                { id: 'moderation', label: `Moderation (${moderationQueue.filter((m) => m.status === 'Open').length})`, icon: <Flag className="w-4 h-4" /> },
                { id: 'rewards', label: 'Reward Governance', icon: <ShieldCheck className="w-4 h-4" /> },
                { id: 'settings', label: 'Platform & API Settings', icon: <Settings className="w-4 h-4" /> },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={`w-full flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-semibold transition-colors ${
                  section === item.id
                    ? 'bg-emerald-700 text-white'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-neutral-800'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </nav>
        </aside>

        <div className="flex-1 min-w-0 space-y-6">
          {section === 'analytics' && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Bengaluru Civic Analytics</h1>
                  <p className="text-xs text-slate-500">Demo operational telemetry & hotspot distribution across wards</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleExportCSV}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
                  >
                    <Download className="w-3.5 h-3.5" /> Export CSV
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-neutral-700 px-3.5 py-2 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-neutral-800"
                  >
                    <Printer className="w-3.5 h-3.5" /> Print PDF
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="rounded-xl border border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4">
                  <p className="text-xs text-slate-500">Total Tracked Reports</p>
                  <p className="mt-1 text-2xl font-extrabold font-mono-tabular">{reports.length}</p>
                </div>
                <div className="rounded-xl border border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4">
                  <p className="text-xs text-slate-500">Resolution Rate</p>
                  <p className="mt-1 text-2xl font-extrabold font-mono-tabular text-emerald-700 dark:text-emerald-400">
                    {resolutionRate}%
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4">
                  <p className="text-xs text-slate-500">Avg Resolution Time</p>
                  <p className="mt-1 text-2xl font-extrabold font-mono-tabular">38.2h</p>
                </div>
                <div className="rounded-xl border border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4">
                  <p className="text-xs text-slate-500">Reopened Tickets</p>
                  <p className="mt-1 text-2xl font-extrabold font-mono-tabular text-amber-600">
                    {reports.filter((r) => r.status === 'Reopened').length}
                  </p>
                </div>
              </div>

              {/* Category Bar Chart */}
              <div className="premium-card rounded-2xl border border-slate-200/70 dark:border-white/10 p-6 space-y-4">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">Reports by Category</h2>
                <div className="space-y-3">
                  {categoryBreakdown.map(([cat, count]) => {
                    const pct = Math.round((count / Math.max(1, reports.length)) * 100);
                    return (
                      <div key={cat} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="font-medium text-slate-800 dark:text-slate-200">{cat}</span>
                          <span className="font-mono-tabular text-slate-500">
                            {count} ({pct}%)
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-100 dark:bg-neutral-800 overflow-hidden">
                          <div className="h-full bg-emerald-600 rounded-full" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {section === 'users' && (
            <div className="premium-card rounded-2xl border border-slate-200/70 dark:border-white/10 overflow-hidden">
              <div className="p-5 border-b border-slate-200 dark:border-neutral-800">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">User, Citizen & Official Approvals</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-neutral-950 text-slate-500 border-b border-slate-200 dark:border-neutral-800">
                    <tr>
                      <th className="py-3 px-4">Name & Email</th>
                      <th className="py-3 px-4">Role</th>
                      <th className="py-3 px-4">Ward / Department</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Admin Control</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-neutral-800">
                    {accounts.map((acc) => (
                      <tr key={acc.id}>
                        <td className="py-3 px-4">
                          <p className="font-bold text-slate-900 dark:text-white">{acc.name}</p>
                          <p className="text-slate-500">{acc.email}</p>
                        </td>
                        <td className="py-3 px-4 capitalize font-medium">{acc.role}</td>
                        <td className="py-3 px-4 text-slate-600 dark:text-slate-300">{acc.wardOrDept}</td>
                        <td className="py-3 px-4">
                          <span className={acc.approved ? 'text-emerald-700 dark:text-emerald-400 font-semibold' : 'text-amber-600 font-semibold'}>
                            {acc.approved ? 'Approved' : 'Pending Approval'}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right space-x-2">
                          <button
                            type="button"
                            onClick={() =>
                              setAccounts((prev) =>
                                prev.map((u) => (u.id === acc.id ? { ...u, approved: !u.approved } : u))
                              )
                            }
                            className="rounded-lg border border-slate-300 dark:border-neutral-700 px-3 py-1 font-semibold hover:bg-slate-50 dark:hover:bg-neutral-800"
                          >
                            {acc.approved ? 'Suspend' : 'Approve Account'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {section === 'departments' && (
            <div className="space-y-6">
              <div className="premium-card rounded-2xl border border-slate-200/70 dark:border-white/10 p-5">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-4">Municipal Departments & SLA</h2>
                <div className="grid sm:grid-cols-2 gap-4">
                  {MUNICIPAL_DEPARTMENTS.map((d) => (
                    <div key={d.id} className="rounded-xl border border-slate-200 dark:border-neutral-800 p-4 text-xs space-y-1">
                      <div className="flex justify-between">
                        <span className="font-mono-tabular font-bold text-blue-700 dark:text-blue-400">{d.code}</span>
                        <span className="font-mono-tabular text-emerald-700 dark:text-emerald-400">{d.resolutionRate}% resolved</span>
                      </div>
                      <p className="text-sm font-bold text-slate-900 dark:text-white">{d.name}</p>
                      <p className="text-slate-500">{d.description}</p>
                      <p className="text-slate-600 dark:text-slate-400 pt-1">
                        Lead: {d.headOfficer} · SLA: {d.slaHours}h · {d.activeAgents} active field officers
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="premium-card rounded-2xl border border-slate-200/70 dark:border-white/10 p-5">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-3">Bengaluru Wards ({BENGALURU_WARDS.length} Active Demo Wards)</h2>
                <div className="grid sm:grid-cols-3 gap-3 text-xs">
                  {BENGALURU_WARDS.map((w) => (
                    <div key={w.id} className="rounded-xl border border-slate-200 dark:border-neutral-800 p-3">
                      <p className="font-bold text-slate-900 dark:text-white">
                        Ward {w.number} · {w.name}
                      </p>
                      <p className="text-slate-500">{w.zoneName}</p>
                      <p className="mt-1 font-mono-tabular text-slate-600 dark:text-slate-400">
                        Active: {w.activeIssues} · Resolved: {w.resolvedIssues}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {section === 'moderation' && (
            <div className="premium-card rounded-2xl border border-slate-200/70 dark:border-white/10 p-5 space-y-4">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Content & Safety Moderation Queue</h2>
              {moderationQueue.map((item) => (
                <div key={item.id} className="rounded-xl border border-slate-200 dark:border-neutral-800 p-4 flex flex-wrap items-center justify-between gap-4 text-xs">
                  <div className="space-y-1 max-w-xl">
                    <p className="font-mono-tabular font-bold text-slate-900 dark:text-white">
                      {item.complaintId} · {item.reason} ({item.status})
                    </p>
                    <p className="text-slate-600 dark:text-slate-400">{item.excerpt}</p>
                    <p className="text-slate-500">Flagged by: {item.flaggedBy}</p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => onResolveModeration(item.id, 'Redacted')}
                      className="rounded-lg bg-amber-600 px-3 py-1.5 font-semibold text-white"
                    >
                      Redact PII
                    </button>
                    <button
                      type="button"
                      onClick={() => onResolveModeration(item.id, 'Dismissed')}
                      className="rounded-lg border border-slate-300 dark:border-neutral-700 px-3 py-1.5 font-semibold"
                    >
                      Dismiss
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {section === 'rewards' && (
            <div className="premium-card rounded-2xl border border-slate-200/70 dark:border-white/10 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">Reward Policy & Approval Queue</h2>
                  <p className="text-xs text-slate-500">Cash incentives require explicit policy toggle, budget clearance, and admin approval.</p>
                </div>
                <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={cashRewardEnabled}
                    onChange={(e) => setCashRewardEnabled(e.target.checked)}
                    className="rounded accent-emerald-700 w-4 h-4"
                  />
                  <span>Enable Policy Cash Disbursement (Requires Budget Auth)</span>
                </label>
              </div>
              <div className="space-y-2.5">
                {rewardTransactions.map((tx) => (
                  <div key={tx.id} className="rounded-xl border border-slate-200 dark:border-neutral-800 p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div>
                      <p className="font-bold text-slate-900 dark:text-white">{tx.title}</p>
                      <p className="text-slate-500">{tx.policyNote}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <RewardStatusText status={tx.status} />
                      <button
                        type="button"
                        onClick={() => onApproveReward(tx.id, 'Approved')}
                        className="rounded-lg bg-emerald-700 px-3 py-1.5 font-semibold text-white"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => onApproveReward(tx.id, 'Rejected')}
                        className="rounded-lg border border-rose-300 dark:border-rose-800 px-3 py-1.5 font-semibold text-rose-700 dark:text-rose-400"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {section === 'settings' && (
            <div className="premium-card rounded-2xl border border-slate-200/70 dark:border-white/10 p-6 space-y-5">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Modular Platform & City Expansion Settings</h2>
              <div className="space-y-2">
                <label htmlFor="adm-map" className="block text-xs font-semibold">
                  Active Map Provider Adapter
                </label>
                <select
                  id="adm-map"
                  value={mapProviderId}
                  onChange={(e) => onChangeMapProvider(e.target.value as MapProviderId)}
                  className="w-full max-w-md rounded-lg border border-slate-300 dark:border-neutral-700 bg-slate-50 dark:bg-neutral-950 px-3 py-2 text-xs"
                >
                  {ALL_MAP_PROVIDERS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <p className="text-xs font-semibold">Multi-City Architecture Rollout</p>
                <div className="flex flex-wrap gap-2">
                  {expansionCities.map((c) => (
                    <span key={c} className="rounded-lg border border-slate-200 dark:border-neutral-800 px-3 py-1.5 text-xs">
                      {c}
                    </span>
                  ))}
                  <button
                    type="button"
                    onClick={() => setExpansionCities((prev) => (prev.includes('Mangaluru (Queued)') ? prev : [...prev, 'Mangaluru (Queued)']))}
                    className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    + Stage Mangaluru City
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
