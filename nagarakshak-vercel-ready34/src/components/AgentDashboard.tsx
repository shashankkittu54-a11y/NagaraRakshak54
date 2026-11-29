import React, { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Award,
  CheckCircle2,
  ClipboardList,
  Hammer,
  MapPin,
  MessageSquare,
  Send,
  Shield,
  Star,
  Target,
  Upload,
} from 'lucide-react';
import { MUNICIPAL_DEPARTMENTS, REPORT_SEVERITIES, REPORT_STATUSES } from '../data/bengaluruData';
import {
  AgentAccount,
  CivicReport,
  ReportSeverity,
  ReportStatus,
  ScreenRoute,
  UserProfile,
} from '../types/civic';
import { LazyBengaluruMap } from './ui/LazyBengaluruMap';
import { CivicImage } from './CivicIllustration';
import { SeverityText, StatusLabel } from './StatusMeta';

interface AgentDashboardProps {
  route: ScreenRoute;
  reports: CivicReport[];
  currentUser: UserProfile | null;
  agentProfile: AgentAccount | undefined;
  selectedReport: CivicReport | null;
  onSelectReport: (report: CivicReport) => void;
  onNavigate: (route: ScreenRoute, report?: CivicReport) => void;
  onAgentUpdateReport: (
    reportId: string,
    patch: {
      status?: ReportStatus;
      severity?: ReportSeverity;
      departmentId?: string;
      assignedAgentName?: string;
      estimatedCompletion?: string;
      publicUpdate?: string;
      internalNote?: string;
      afterProofUrl?: string;
      workSummary?: string;
    }
  ) => void;
}

export const AgentDashboard: React.FC<AgentDashboardProps> = ({
  route,
  reports,
  currentUser,
  agentProfile,
  selectedReport,
  onSelectReport,
  onNavigate,
  onAgentUpdateReport,
}) => {
  const [tab, setTab] = useState<'queue' | 'active' | 'map'>('queue');
  const [kmOrder, setKmOrder] = useState<'asc' | 'desc'>('asc');
  const activeReport = selectedReport ?? reports[0];

  const [newStatus, setNewStatus] = useState<ReportStatus>(activeReport?.status ?? 'Under Review');
  const [newSeverity, setNewSeverity] = useState<ReportSeverity>(activeReport?.severity ?? 'High');
  const [newDeptId, setNewDeptId] = useState<string>(activeReport?.departmentId ?? 'dept-roads');
  const [estDate, setEstDate] = useState<string>(activeReport?.estimatedCompletion ?? '2026-12-01');
  const [publicUpdate, setPublicUpdate] = useState('');
  const [internalNote, setInternalNote] = useState('');
  const [workSummary, setWorkSummary] = useState('');
  const [afterImagePreview, setAfterImagePreview] = useState<string>(
    '/src/assets/images/resolved_after_road_1795936411077.jpg'
  );
  const [actionToast, setActionToast] = useState<string | null>(null);

  const orderedUserReports = useMemo(() => {
    const base =
      tab === 'active'
        ? reports.filter((r) => r.status !== 'Resolved' && r.status !== 'Rejected')
        : reports;
    return [...base].sort((a, b) =>
      kmOrder === 'asc' ? a.distanceKm - b.distanceKm : b.distanceKm - a.distanceKm
    );
  }, [reports, tab, kmOrder]);

  const metrics = useMemo(() => {
    const openCount = reports.filter((r) => r.status !== 'Resolved').length;
    const inProgress = reports.filter((r) => r.status === 'Work in Progress' || r.status === 'Assigned').length;
    const resolved = reports.filter((r) => r.status === 'Resolved').length;
    return { openCount, inProgress, resolved };
  }, [reports]);

  const handleOpenDetail = (r: CivicReport) => {
    onSelectReport(r);
    setNewStatus(r.status);
    setNewSeverity(r.severity);
    setNewDeptId(r.departmentId);
    setEstDate(r.estimatedCompletion || '2026-12-01');
    setWorkSummary(r.evidence?.workCompletedSummary || '');
    onNavigate('agent-report-detail', r);
  };

  const handleQuickProgress = (r: CivicReport) => {
    onAgentUpdateReport(r.id, {
      status: 'Work in Progress',
      assignedAgentName: currentUser?.name || agentProfile?.name || 'Er. Rajesh Kumar',
      publicUpdate: 'Field agent inspected location and started resolution work.',
    });
    setActionToast(`Updated ${r.complaintId} to Work in Progress · Agent profile synced.`);
    setTimeout(() => setActionToast(null), 3500);
  };

  const handleAfterUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setAfterImagePreview(String(reader.result));
    reader.readAsDataURL(file);
  };

  const handleApplyAgentAction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeReport) return;
    if (newStatus === 'Resolved' && !afterImagePreview) {
      setActionToast('Before marking Resolved, please upload completion proof image.');
      return;
    }
    onAgentUpdateReport(activeReport.id, {
      status: newStatus,
      severity: newSeverity,
      departmentId: newDeptId,
      assignedAgentName: currentUser?.name || agentProfile?.name || 'Er. Rajesh Kumar',
      estimatedCompletion: estDate,
      publicUpdate: publicUpdate.trim() || undefined,
      internalNote: internalNote.trim() || undefined,
      afterProofUrl: newStatus === 'Resolved' ? afterImagePreview : undefined,
      workSummary: workSummary.trim() || undefined,
    });
    setPublicUpdate('');
    setInternalNote('');
    setActionToast(`Updated ${activeReport.complaintId} to ${newStatus} · Agent profile & stats updated.`);
    setTimeout(() => setActionToast(null), 3500);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      <div className="flex flex-col lg:flex-row gap-6">
        {/* Left Agent Sidebar */}
        <aside className="lg:w-72 shrink-0 space-y-4">
          <div className="premium-card rounded-2xl border border-slate-200/70 dark:border-white/10 p-5 space-y-4">
            <div>
              <p className="text-xs font-semibold text-blue-700 dark:text-blue-400 flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5" /> Municipal Field Agent
              </p>
              <p className="mt-1 text-base font-bold text-slate-900 dark:text-white">
                {currentUser?.name || agentProfile?.name || 'Er. Rajesh Kumar'}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-mono-tabular">
                {currentUser?.staffId || agentProfile?.staffId || 'BBMP-ENG-409'} · {agentProfile?.zoneName || 'East Zone'}
              </p>
            </div>

            {agentProfile && (
              <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-100 dark:border-neutral-800 text-center">
                <div>
                  <p className="text-sm font-extrabold font-mono-tabular text-blue-700 dark:text-blue-400 flex items-center justify-center gap-1">
                    <Award className="w-3.5 h-3.5" />
                    <span>{agentProfile.points}</span>
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Points</p>
                </div>
                <div>
                  <p className="text-sm font-extrabold font-mono-tabular text-amber-600 dark:text-amber-400 flex items-center justify-center gap-1">
                    <Star className="w-3.5 h-3.5 fill-amber-400" />
                    <span>{agentProfile.stars.toFixed(1)}</span>
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Stars</p>
                </div>
                <div>
                  <p className="text-sm font-extrabold font-mono-tabular text-emerald-700 dark:text-emerald-400 flex items-center justify-center gap-1">
                    <Target className="w-3.5 h-3.5" />
                    <span>{agentProfile.accuracyPercent}%</span>
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Accuracy</p>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => onNavigate('agent-public-profile')}
              className="w-full rounded-xl border border-slate-300 dark:border-neutral-700 px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-neutral-800 transition-colors"
            >
              Open My Agent Profile
            </button>
          </div>

          <nav className="premium-card rounded-2xl border border-slate-200/70 dark:border-white/10 p-2 space-y-1">
            {(
              [
                { id: 'queue', label: `All User Problems (${reports.length})`, icon: <ClipboardList className="w-4 h-4" /> },
                { id: 'active', label: `Open Queue (${metrics.openCount})`, icon: <Hammer className="w-4 h-4" /> },
                { id: 'map', label: 'CivicSight Map', icon: <MapPin className="w-4 h-4" /> },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTab(item.id);
                  onNavigate('agent-dashboard');
                }}
                className={`w-full flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-semibold transition-colors ${
                  tab === item.id && route !== 'agent-report-detail'
                    ? 'bg-blue-700 text-white'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-neutral-800'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}

            <button
              type="button"
              onClick={() => onNavigate('resolved')}
              className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-neutral-800 transition-colors"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Resolved Bengaluru ({metrics.resolved})</span>
            </button>
          </nav>
        </aside>

        {/* Main Agent Workspace */}
        <div className="flex-1 min-w-0 space-y-5">
          {actionToast && (
            <div className="rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/40 px-4 py-3 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
              {actionToast}
            </div>
          )}

          {route === 'agent-report-detail' && activeReport ? (
            <div className="space-y-6">
              <div className="flex items-center justify-between gap-4">
                <button
                  type="button"
                  onClick={() => onNavigate('agent-dashboard')}
                  className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                >
                  ← Back to User Problems Queue
                </button>
                <span className="font-mono-tabular text-xs font-bold text-slate-600 dark:text-slate-400">
                  {activeReport.complaintId} · {activeReport.distanceKm} km
                </span>
              </div>

              <div className="grid xl:grid-cols-12 gap-6">
                <div className="xl:col-span-6 space-y-4">
                  <div className="premium-card rounded-2xl border border-slate-200/70 dark:border-white/10 overflow-hidden">
                    <CivicImage
                      src={activeReport.mediaUrl}
                      alt={activeReport.title}
                      category={activeReport.category}
                      title={activeReport.title}
                      className="w-full h-60 object-cover"
                    />
                    <div className="p-5 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <StatusLabel status={activeReport.status} />
                        <SeverityText severity={activeReport.severity} />
                      </div>
                      <h2 className="text-lg font-bold text-slate-900 dark:text-white">{activeReport.title}</h2>
                      <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                        {activeReport.description}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Reported by <strong>{activeReport.isAnonymous ? 'Anonymous User' : activeReport.reporterName}</strong> ·{' '}
                        {activeReport.wardName} · <span className="font-mono-tabular">{activeReport.distanceKm} km</span>
                      </p>
                    </div>
                  </div>

                  {/* Internal Official Notes */}
                  <div className="premium-card rounded-2xl border border-slate-200/70 dark:border-white/10 p-5 space-y-2">
                    <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                      Internal Field Notes
                    </h3>
                    {(activeReport.internalNotes ?? []).length === 0 ? (
                      <p className="text-xs text-slate-500">No internal notes recorded yet.</p>
                    ) : (
                      activeReport.internalNotes?.map((note, idx) => (
                        <p key={idx} className="text-xs text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-neutral-950 p-2.5 rounded-lg">
                          {note}
                        </p>
                      ))
                    )}
                  </div>
                </div>

                {/* Agent Action Form */}
                <form
                  onSubmit={handleApplyAgentAction}
                  className="xl:col-span-6 premium-card rounded-2xl border border-slate-200/70 dark:border-white/10 p-5 space-y-4"
                >
                  <div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">
                      Update Problem & Publish to Agent Profile
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Solving problems and posting field updates increases your points, accuracy rating, and User visibility.
                    </p>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="ag-status" className="block text-xs font-semibold mb-1">
                        Update Status
                      </label>
                      <select
                        id="ag-status"
                        value={newStatus}
                        onChange={(e) => setNewStatus(e.target.value as ReportStatus)}
                        className="w-full rounded-lg border border-slate-300 dark:border-neutral-700 bg-slate-50 dark:bg-neutral-950 px-3 py-2 text-xs"
                      >
                        {REPORT_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="ag-sev" className="block text-xs font-semibold mb-1">
                        Priority / Severity
                      </label>
                      <select
                        id="ag-sev"
                        value={newSeverity}
                        onChange={(e) => setNewSeverity(e.target.value as ReportSeverity)}
                        className="w-full rounded-lg border border-slate-300 dark:border-neutral-700 bg-slate-50 dark:bg-neutral-950 px-3 py-2 text-xs"
                      >
                        {REPORT_SEVERITIES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="ag-dept" className="block text-xs font-semibold mb-1">
                        Assigned Department
                      </label>
                      <select
                        id="ag-dept"
                        value={newDeptId}
                        onChange={(e) => setNewDeptId(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 dark:border-neutral-700 bg-slate-50 dark:bg-neutral-950 px-3 py-2 text-xs"
                      >
                        {MUNICIPAL_DEPARTMENTS.map((d) => (
                          <option key={d.id} value={d.id}>
                            {d.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="ag-est" className="block text-xs font-semibold mb-1">
                        Estimated Completion Date
                      </label>
                      <input
                        id="ag-est"
                        type="date"
                        value={estDate}
                        onChange={(e) => setEstDate(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 dark:border-neutral-700 bg-slate-50 dark:bg-neutral-950 px-3 py-2 text-xs font-mono-tabular"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="ag-pub" className="block text-xs font-semibold mb-1">
                      Public Update for Users (Shown on Ticket & Your Profile)
                    </label>
                    <textarea
                      id="ag-pub"
                      rows={2}
                      value={publicUpdate}
                      onChange={(e) => setPublicUpdate(e.target.value)}
                      placeholder="Describe site inspection, repair crew progress, or resolution..."
                      className="w-full rounded-lg border border-slate-300 dark:border-neutral-700 bg-slate-50 dark:bg-neutral-950 px-3 py-2 text-xs"
                    />
                  </div>

                  <div>
                    <label htmlFor="ag-note" className="block text-xs font-semibold mb-1">
                      Internal Field Note (Private)
                    </label>
                    <input
                      id="ag-note"
                      type="text"
                      value={internalNote}
                      onChange={(e) => setInternalNote(e.target.value)}
                      placeholder="Crew ID, material batch, or technical dispatch log..."
                      className="w-full rounded-lg border border-slate-300 dark:border-neutral-700 bg-slate-50 dark:bg-neutral-950 px-3 py-2 text-xs"
                    />
                  </div>

                  {newStatus === 'Resolved' && (
                    <div className="rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50/50 dark:bg-emerald-950/30 p-3.5 space-y-2.5">
                      <p className="text-xs font-bold text-emerald-900 dark:text-emerald-300">
                        Completion Evidence (Required for Resolved Bengaluru)
                      </p>
                      <input
                        type="text"
                        value={workSummary}
                        onChange={(e) => setWorkSummary(e.target.value)}
                        placeholder="Summarize repair completed (e.g., Hot-mix asphalt laid & drain cleared)"
                        className="w-full rounded-lg border border-slate-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-3 py-2 text-xs"
                      />
                      <label className="inline-flex items-center gap-2 rounded-lg border border-emerald-600 px-3 py-1.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300 cursor-pointer">
                        <Upload className="w-3.5 h-3.5" />
                        <span>Upload After-Repair Photo</span>
                        <input type="file" accept="image/*" className="sr-only" onChange={handleAfterUpload} />
                      </label>
                      {afterImagePreview && (
                        <img src={afterImagePreview} alt="After repair proof preview" className="w-full h-28 object-cover rounded-lg" />
                      )}
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2 pt-2">
                    <button
                      type="submit"
                      className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-800"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Save Update & Sync Profile</span>
                    </button>
                  </div>
                </form>
              </div>
            </div>
          ) : tab === 'map' ? (
            <LazyBengaluruMap reports={reports} onSelectReport={handleOpenDetail} />
          ) : (
            <div className="space-y-4">
              {/* Sequential Kilometers Header Bar */}
              <div className="premium-card rounded-2xl border border-slate-200/70 dark:border-white/10 p-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold text-blue-700 dark:text-blue-400">
                    Agent Home · Sequential Distance Feed
                  </p>
                  <h1 className="mt-0.5 text-xl font-bold text-slate-900 dark:text-white">
                    User-Reported Problems by Kilometers
                  </h1>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Displayed one after another from lowest to highest kilometer distance for rapid field dispatch.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-neutral-800">
                    <button
                      type="button"
                      onClick={() => setKmOrder('asc')}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${
                        kmOrder === 'asc'
                          ? 'bg-white dark:bg-neutral-900 text-slate-900 dark:text-white shadow-sm'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      <ArrowUpDown className="w-3.5 h-3.5" />
                      <span>km: Low → High</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setKmOrder('desc')}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${
                        kmOrder === 'desc'
                          ? 'bg-white dark:bg-neutral-900 text-slate-900 dark:text-white shadow-sm'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      <span>km: High → Low</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Sequential One-After-Another Problem Cards */}
              <div className="space-y-4">
                {orderedUserReports.map((r, idx) => (
                  <article
                    key={r.id}
                    className="premium-card rounded-2xl border border-slate-200/70 dark:border-white/10 overflow-hidden"
                  >
                    <div className="grid md:grid-cols-12">
                      <div className="md:col-span-4">
                        <CivicImage
                          src={r.mediaUrl}
                          alt={r.title}
                          category={r.category}
                          title={r.title}
                          mediaType={r.mediaType}
                          videoDurationSec={r.videoDurationSec}
                          className="w-full h-48 md:h-full object-cover"
                        />
                      </div>

                      <div className="md:col-span-8 p-5 flex flex-col justify-between space-y-4">
                        <div className="space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                              <span className="font-mono-tabular font-bold text-slate-900 dark:text-white">
                                #{String(idx + 1).padStart(2, '0')}
                              </span>
                              <span>·</span>
                              <span className="font-mono-tabular font-bold text-blue-700 dark:text-blue-400">
                                {r.distanceKm} km away
                              </span>
                              <span>·</span>
                              <span className="font-mono-tabular">{r.complaintId}</span>
                              <span>·</span>
                              <span>User: {r.isAnonymous ? 'Anonymous' : r.reporterName}</span>
                            </div>
                            <StatusLabel status={r.status} />
                          </div>

                          <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-snug">
                            {r.title}
                          </h2>
                          <p className="text-sm text-slate-600 dark:text-slate-400 line-clamp-2">{r.description}</p>

                          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400 pt-1">
                            <span>
                              <strong className="text-emerald-700 dark:text-emerald-400">{r.category}</strong> · {r.wardName}
                            </span>
                            <span>·</span>
                            <SeverityText severity={r.severity} />
                          </div>
                        </div>

                        <div className="pt-3 border-t border-slate-100 dark:border-neutral-800 flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs text-slate-500 dark:text-slate-400">
                            {r.supportersCount} User supporters · {r.communityVerifications} community checks
                          </span>
                          <div className="flex flex-wrap items-center gap-2">
                            {r.status !== 'Resolved' && r.status !== 'Work in Progress' && (
                              <button
                                type="button"
                                onClick={() => handleQuickProgress(r)}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 px-3 py-2 text-xs font-semibold text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-950/70 whitespace-nowrap"
                              >
                                <Hammer className="w-3.5 h-3.5" />
                                <span>Start Work</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleOpenDetail(r)}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800 whitespace-nowrap"
                            >
                              <MessageSquare className="w-3.5 h-3.5" />
                              <span>{r.status === 'Resolved' ? 'View Solved Proof' : 'Update & Mark Solved'}</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
