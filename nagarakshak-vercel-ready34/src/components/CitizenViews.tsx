import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Bell,
  Bookmark,
  Camera,
  CheckCircle2,
  Download,
  Heart,
  MapPin,
  MessageSquare,
  RotateCcw,
  Search,
  Share2,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import {
  BENGALURU_WARDS,
  MUNICIPAL_DEPARTMENTS,
  REPORT_CATEGORIES,
  REPORT_SEVERITIES,
  REPORT_STATUSES,
  REWARD_CATALOG,
} from '../data/bengaluruData';
import { t } from '../i18n/translations';
import { MapProviderId } from '../services/mapProvider';
import {
  AgentAccount,
  BadgeName,
  CivicNotification,
  CivicReport,
  CommunityCampaign,
  CommunityPoll,
  LanguageCode,
  RewardCatalogItem,
  RewardTransaction,
  ScreenRoute,
  UserProfile,
} from '../types/civic';
import { BeforeAfterSlider } from './BeforeAfterSlider';
import { CivicImage } from './CivicIllustration';
import { RewardStatusText, SeverityText, StatusLabel } from './StatusMeta';
import { LazyBengaluruMap } from './ui/LazyBengaluruMap';

interface CitizenViewsProps {
  route: ScreenRoute;
  lang: LanguageCode;
  reports: CivicReport[];
  agents: AgentAccount[];
  supportedAgentIds: string[];
  currentUser: UserProfile | null;
  savedIds: string[];
  notifications: CivicNotification[];
  rewardTransactions: RewardTransaction[];
  campaigns: CommunityCampaign[];
  polls: CommunityPoll[];
  selectedReward: RewardCatalogItem | null;
  onSelectReward: (item: RewardCatalogItem) => void;
  onSelectAgent: (agentId: string) => void;
  onSupportAgent: (agentId: string) => void;
  onNavigate: (route: ScreenRoute, report?: CivicReport) => void;
  onSupport: (id: string) => void;
  onAffected: (id: string) => void;
  onVerify: (id: string) => void;
  onToggleSave: (id: string) => void;
  onRedeemReward: (item: RewardCatalogItem) => void;
  onMarkAllRead: () => void;
  onUpdatePrefs: (prefs: UserProfile['notificationPrefs']) => void;
  onJoinCampaign: (id: string) => void;
  onVotePoll: (pollId: string, optionId: string) => void;
  onConfirmResolution: (id: string, rating: number) => void;
  onReopenIssue: (id: string, reason: string) => void;
  mapProviderId?: MapProviderId;
  onChangeMapProvider?: (id: MapProviderId) => void;
}

const ALL_BADGES: { name: BadgeName; criteria: string }[] = [
  { name: 'First Responder', criteria: 'Submitted first verified CivicSight report' },
  { name: 'Clean Street Champion', criteria: '3+ waste or drainage reports resolved' },
  { name: 'Green Guardian', criteria: 'Joined a neighborhood park or cleanup drive' },
  { name: 'Civic Detective', criteria: 'Helped verify 10+ local reports' },
  { name: 'Community Helper', criteria: 'Supported 25+ neighbor complaints' },
  { name: 'Bengaluru Builder', criteria: 'Active contributor across 3+ wards' },
  { name: 'Problem Solver', criteria: 'Confirmed 5+ completed municipal repairs' },
  { name: 'Verified Contributor', criteria: 'Completed phone & ward identity check' },
];

export const CitizenViews: React.FC<CitizenViewsProps> = ({
  route,
  lang,
  reports,
  agents,
  supportedAgentIds,
  currentUser,
  savedIds,
  notifications,
  rewardTransactions,
  campaigns,
  polls,
  selectedReward,
  onSelectReward,
  onSelectAgent,
  onSupportAgent,
  onNavigate,
  onSupport,
  onAffected,
  onVerify,
  onToggleSave,
  onRedeemReward,
  onMarkAllRead,
  onUpdatePrefs,
  onJoinCampaign,
  onVotePoll,
  onConfirmResolution,
  onReopenIssue,
  mapProviderId = 'openstreetmap',
  onChangeMapProvider,
}) => {
  const [homeFeedTab, setHomeFeedTab] = useState<'nearby' | 'trending' | 'resolved'>('nearby');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterWard, setFilterWard] = useState('all');
  const [filterCategory, setFilterCategory] = useState('all');
  const [filterSeverity, setFilterSeverity] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterDept, setFilterDept] = useState('all');
  const [sortBy, setSortBy] = useState<'recent' | 'supported' | 'distance'>('recent');
  const [discoverMode, setDiscoverMode] = useState<'feed' | 'map'>('feed');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deletedMsg, setDeletedMsg] = useState(false);

  const urgentReport = reports.find((r) => r.isUrgent && r.status !== 'Resolved');

  const homeReports = useMemo(() => {
    if (homeFeedTab === 'resolved') return reports.filter((r) => r.status === 'Resolved');
    if (homeFeedTab === 'trending') return [...reports].sort((a, b) => b.supportersCount - a.supportersCount);
    return [...reports].sort((a, b) => a.distanceKm - b.distanceKm);
  }, [reports, homeFeedTab]);

  const discoverReports = useMemo(() => {
    return reports
      .filter((r) => {
        if (filterWard !== 'all' && r.wardId !== filterWard) return false;
        if (filterCategory !== 'all' && r.category !== filterCategory) return false;
        if (filterSeverity !== 'all' && r.severity !== filterSeverity) return false;
        if (filterStatus !== 'all' && r.status !== filterStatus) return false;
        if (filterDept !== 'all' && r.departmentId !== filterDept) return false;
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          if (
            !r.title.toLowerCase().includes(q) &&
            !r.complaintId.toLowerCase().includes(q) &&
            !r.wardName.toLowerCase().includes(q) &&
            !r.description.toLowerCase().includes(q)
          ) {
            return false;
          }
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'supported') return b.supportersCount - a.supportersCount;
        if (sortBy === 'distance') return a.distanceKm - b.distanceKm;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
  }, [reports, filterWard, filterCategory, filterSeverity, filterStatus, filterDept, searchQuery, sortBy]);

  const resolvedReports = useMemo(() => reports.filter((r) => r.status === 'Resolved'), [reports]);

  const renderReportCard = (report: CivicReport) => {
    const saved = savedIds.includes(report.id);
    return (
      <article
        key={report.id}
        className="premium-card rounded-2xl border border-slate-200/70 dark:border-white/10 overflow-hidden transition-shadow hover:shadow-md"
      >
        {/* Card Header: Reporter + Status */}
        <div className="px-4 py-3.5 flex items-center justify-between gap-3 border-b border-slate-100 dark:border-neutral-800">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-bold text-slate-900 dark:text-white truncate">
                {report.isAnonymous ? 'Anonymous Citizen' : report.reporterName}
              </span>
              {report.reporterVerified && (
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" aria-label="Verified citizen" />
              )}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {report.wardName} · <span className="font-mono-tabular">{report.distanceKm} km</span> ·{' '}
              <span className="font-mono-tabular">{report.complaintId}</span>
            </p>
          </div>
          <StatusLabel status={report.status} />
        </div>

        {/* Media */}
        <button
          type="button"
          onClick={() => onNavigate('issue-detail', report)}
          className="block w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
        >
          <CivicImage
            src={report.mediaUrl}
            alt={report.title}
            category={report.category}
            title={report.title}
            mediaType={report.mediaType}
            videoDurationSec={report.videoDurationSec}
            className="h-44 w-full object-cover sm:h-60"
          />
        </button>

        {/* Body */}
        <div className="p-4 space-y-3">
          {/* Unboxed Metadata Line */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span>
              <strong className="text-emerald-700 dark:text-emerald-400">{report.category}</strong> ·{' '}
              {new Date(report.createdAt).toLocaleDateString()} · {report.departmentName}
            </span>
            <SeverityText severity={report.severity} />
          </div>

          <button
            type="button"
            onClick={() => onNavigate('issue-detail', report)}
            className="block text-left"
          >
            <h3 className="text-base font-bold text-slate-900 dark:text-white hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors leading-snug">
              {report.title}
            </h3>
          </button>

          <p className="text-sm text-slate-600 dark:text-slate-400 line-clamp-2">{report.description}</p>

          {report.assignedAgentName && (
            <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>
                Agent:{' '}
                <button
                  type="button"
                  onClick={() => {
                    const matched = agents.find(
                      (a) => a.id === report.assignedAgentId || a.name === report.assignedAgentName
                    );
                    if (matched) {
                      onSelectAgent(matched.id);
                      onNavigate('agent-public-profile');
                    }
                  }}
                  className="font-semibold text-blue-700 dark:text-blue-400 hover:underline"
                >
                  {report.assignedAgentName}
                </button>
              </span>
            </div>
          )}

          {/* Interaction Row */}
          <div className="pt-2 border-t border-slate-100 dark:border-neutral-800 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => onSupport(report.id)}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-neutral-800 min-h-[36px]"
              >
                <Heart className="w-3.5 h-3.5 text-rose-600" />
                <span className="font-mono-tabular">{report.supportersCount}</span>
              </button>
              <button
                type="button"
                onClick={() => onAffected(report.id)}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-neutral-800 min-h-[36px]"
              >
                <Users className="w-3.5 h-3.5 text-blue-600" />
                <span>Affected</span>
                <span className="font-mono-tabular">({report.affectedCount})</span>
              </button>
              <button
                type="button"
                onClick={() => onVerify(report.id)}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 min-h-[36px]"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Verify ({report.communityVerifications})</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('issue-detail', report)}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-neutral-800 min-h-[36px]"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span className="font-mono-tabular">{report.comments.length}</span>
              </button>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  if (navigator.clipboard?.writeText) {
                    navigator.clipboard.writeText(`${report.complaintId}: ${report.title}`).catch(() => undefined);
                  }
                  setCopiedId(report.id);
                  setTimeout(() => setCopiedId(null), 2000);
                }}
                aria-label="Share report"
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-neutral-800"
              >
                <Share2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onToggleSave(report.id)}
                aria-label={saved ? 'Remove bookmark' : 'Save report'}
                className={`p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-neutral-800 ${
                  saved ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-500'
                }`}
              >
                <Bookmark className="w-4 h-4" />
              </button>
            </div>
          </div>
          {copiedId === report.id && (
            <p className="text-[11px] text-emerald-700 dark:text-emerald-400">Complaint link copied.</p>
          )}
        </div>
      </article>
    );
  };

  if (route === 'map') {
    return (
      <div className="max-w-7xl mx-auto px-4 py-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">CivicSight Bengaluru Map</h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Live hotspots, ward clusters, active complaints, and verified resolutions across Bengaluru.
            </p>
          </div>
          {currentUser?.role !== 'agent' && (
            <button
              type="button"
              onClick={() => onNavigate('civicsight-create')}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-800"
            >
              <Camera className="w-4 h-4" />
              <span>Pin New Issue</span>
            </button>
          )}
        </div>
        <LazyBengaluruMap
          reports={reports}
          providerId={mapProviderId}
          onChangeProvider={onChangeMapProvider}
          onSelectReport={(r) =>
            onNavigate(currentUser?.role === 'agent' ? 'agent-report-detail' : 'issue-detail', r)
          }
        />
      </div>
    );
  }

  if (route === 'discover') {
    return (
      <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">Section 1 · CivicSight</p>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Explore Reported Problems</h1>
          </div>
          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-neutral-900">
            <button
              type="button"
              onClick={() => setDiscoverMode('feed')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold ${
                discoverMode === 'feed' ? 'bg-white dark:bg-neutral-800 text-slate-900 dark:text-white shadow-sm' : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Feed View
            </button>
            <button
              type="button"
              onClick={() => setDiscoverMode('map')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold ${
                discoverMode === 'map' ? 'bg-white dark:bg-neutral-800 text-slate-900 dark:text-white shadow-sm' : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Map View
            </button>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="premium-card rounded-2xl border border-slate-200/70 dark:border-white/10 p-4 space-y-3">
          <div className="grid sm:grid-cols-2 lg:grid-cols-6 gap-3">
            <div className="lg:col-span-2 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search ID (BRU-CIV-...), title, road..."
                aria-label="Search civic reports"
                className="w-full rounded-lg border border-slate-300 dark:border-neutral-700 bg-slate-50 dark:bg-neutral-950 pl-9 pr-3 py-2 text-xs"
              />
            </div>

            <select
              value={filterWard}
              onChange={(e) => setFilterWard(e.target.value)}
              aria-label="Filter by ward"
              className="rounded-lg border border-slate-300 dark:border-neutral-700 bg-slate-50 dark:bg-neutral-950 px-2.5 py-2 text-xs"
            >
              <option value="all">All Bengaluru Wards</option>
              {BENGALURU_WARDS.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>

            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              aria-label="Filter by category"
              className="rounded-lg border border-slate-300 dark:border-neutral-700 bg-slate-50 dark:bg-neutral-950 px-2.5 py-2 text-xs"
            >
              <option value="all">All Categories</option>
              {REPORT_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              value={filterSeverity}
              onChange={(e) => setFilterSeverity(e.target.value)}
              aria-label="Filter by severity"
              className="rounded-lg border border-slate-300 dark:border-neutral-700 bg-slate-50 dark:bg-neutral-950 px-2.5 py-2 text-xs"
            >
              <option value="all">All Severities</option>
              {REPORT_SEVERITIES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'recent' | 'supported' | 'distance')}
              aria-label="Sort reports"
              className="rounded-lg border border-slate-300 dark:border-neutral-700 bg-slate-50 dark:bg-neutral-950 px-2.5 py-2 text-xs"
            >
              <option value="recent">Most Recent</option>
              <option value="supported">Most Supported</option>
              <option value="distance">Nearest First</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              aria-label="Filter by status"
              className="rounded-lg border border-slate-300 dark:border-neutral-700 bg-slate-50 dark:bg-neutral-950 px-2.5 py-1.5 text-xs"
            >
              <option value="all">All Statuses</option>
              {REPORT_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
            <select
              value={filterDept}
              onChange={(e) => setFilterDept(e.target.value)}
              aria-label="Filter by department"
              className="rounded-lg border border-slate-300 dark:border-neutral-700 bg-slate-50 dark:bg-neutral-950 px-2.5 py-1.5 text-xs"
            >
              <option value="all">All Departments</option>
              {MUNICIPAL_DEPARTMENTS.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
            <span className="ml-auto text-xs text-slate-500 font-mono-tabular">
              Showing {discoverReports.length} of {reports.length} reports
            </span>
          </div>
        </div>

        {discoverMode === 'map' ? (
          <LazyBengaluruMap
            reports={discoverReports}
            providerId={mapProviderId}
            onChangeProvider={onChangeMapProvider}
            onSelectReport={(r) => onNavigate('issue-detail', r)}
          />
        ) : discoverReports.length === 0 ? (
          <div className="premium-card rounded-2xl border border-slate-200/70 dark:border-white/10 p-12 text-center">
            <p className="text-base font-bold text-slate-900 dark:text-white">No matching civic reports</p>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Try broadening your ward, category, or status filters.
            </p>
            <button
              type="button"
              onClick={() => {
                setFilterWard('all');
                setFilterCategory('all');
                setFilterSeverity('all');
                setFilterStatus('all');
                setFilterDept('all');
                setSearchQuery('');
              }}
              className="mt-4 rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {discoverReports.map(renderReportCard)}
          </div>
        )}
      </div>
    );
  }

  if (route === 'resolved') {
    return (
      <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">Section 3 · Accountability Showcase</p>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{t(lang, 'resolvedBengaluru')}</h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Every resolved complaint requires municipal proof and administrative sign-off. Citizens can confirm or reopen incomplete repairs.
            </p>
          </div>
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          {resolvedReports.map((r) => (
            <div
              key={r.id}
              className="premium-card rounded-2xl border border-slate-200/70 dark:border-white/10 p-5 space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-mono-tabular text-xs text-slate-500">{r.complaintId} · {r.wardName}</p>
                  <h2 className="mt-1 text-lg font-bold text-slate-900 dark:text-white">{r.title}</h2>
                </div>
                <StatusLabel status={r.status} />
              </div>

              <BeforeAfterSlider
                beforeUrl={r.evidence?.beforeUrl}
                afterUrl={r.evidence?.afterUrl || r.mediaUrl}
                category={r.category}
                title={r.title}
              />

              <div className="rounded-xl bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 p-4 text-xs space-y-1.5">
                <p className="font-semibold text-slate-900 dark:text-white">
                  Work Completed ({r.evidence?.departmentName || r.departmentName})
                </p>
                <p className="text-slate-600 dark:text-slate-400">
                  {r.evidence?.workCompletedSummary || 'Verified municipal resolution proof uploaded.'}
                </p>
                <p className="text-slate-500 font-mono-tabular flex flex-wrap items-center gap-1.5">
                  <span>Officer:</span>
                  <button
                    type="button"
                    onClick={() => {
                      const matched = agents.find(
                        (a) => a.id === r.assignedAgentId || a.name === (r.evidence?.officerName || r.assignedAgentName)
                      );
                      if (matched) {
                        onSelectAgent(matched.id);
                        onNavigate('agent-public-profile');
                      }
                    }}
                    className="font-semibold text-blue-700 dark:text-blue-400 hover:underline"
                  >
                    {r.evidence?.officerName || r.assignedAgentName}
                  </button>
                  <span>· Resolved {r.evidence?.resolutionDate || r.updatedAt.slice(0, 10)} · ★</span>
                  <span>{r.evidence?.averageRating.toFixed(1) || '4.8'}</span>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {currentUser?.role !== 'agent' && (
                  <>
                    <button
                      type="button"
                      onClick={() => onConfirmResolution(r.id, 5)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Confirm Solved ({r.evidence?.citizenConfirmedCount ?? 1})</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onReopenIssue(r.id, 'User requested follow-up inspection from Resolved Bengaluru')}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 dark:border-rose-800 px-3.5 py-2 text-xs font-semibold text-rose-700 dark:text-rose-400"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>{t(lang, 'reopenIssue')}</span>
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() =>
                    onNavigate(currentUser?.role === 'agent' ? 'agent-report-detail' : 'issue-detail', r)
                  }
                  className="ml-auto text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                >
                  Full Audit & Comments
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (route === 'reward-detail' && selectedReward) {
    const canAfford = (currentUser?.points ?? 0) >= selectedReward.pointsCost;
    return (
      <div className="max-w-2xl mx-auto px-4 py-8">
        <button
          type="button"
          onClick={() => onNavigate('rewards')}
          className="text-xs font-semibold text-slate-600 dark:text-slate-400 hover:underline mb-4"
        >
          ← Back to Impact Rewards
        </button>
        <div className="premium-card rounded-2xl border border-slate-200/70 dark:border-white/10 p-6 sm:p-8 space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-amber-700 dark:text-amber-400">{selectedReward.type}</p>
              <h1 className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">{selectedReward.title}</h1>
              <p className="text-xs text-slate-500 mt-1">{selectedReward.partner}</p>
            </div>
            <p className="font-mono-tabular text-xl font-extrabold text-emerald-700 dark:text-emerald-400">
              {selectedReward.pointsCost} pts
            </p>
          </div>
          <p className="text-sm text-slate-700 dark:text-slate-300">{selectedReward.description}</p>
          <div className="rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 p-4 text-xs text-amber-900 dark:text-amber-200 space-y-1">
            <p className="font-bold">Eligibility & Policy Notice</p>
            <p>{selectedReward.eligibilityNote}</p>
            <p>{t(lang, 'rewardDisclaimer')}</p>
          </div>
          <button
            type="button"
            disabled={!canAfford}
            onClick={() => {
              onRedeemReward(selectedReward);
              onNavigate('rewards');
            }}
            className="w-full rounded-xl bg-emerald-700 py-3 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
          >
            {canAfford
              ? `Request Redemption (${selectedReward.pointsCost} pts)`
              : `Need ${selectedReward.pointsCost - (currentUser?.points ?? 0)} more points`}
          </button>
        </div>
      </div>
    );
  }

  if (route === 'rewards') {
    const userPoints = currentUser?.points ?? 495;
    const userBadges = currentUser?.badges ?? ['First Responder', 'Clean Street Champion', 'Civic Detective'];
    return (
      <div className="max-w-7xl mx-auto px-4 py-6 space-y-8">
        <div className="premium-card rounded-2xl border border-slate-200/70 dark:border-white/10 p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <p className="text-xs font-semibold text-amber-700 dark:text-amber-400">Section 2 · Impact Rewards</p>
            <h1 className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">Your Civic Impact Wallet</h1>
            <p className="mt-2 text-xs text-slate-600 dark:text-slate-400 max-w-2xl leading-relaxed">
              {t(lang, 'rewardDisclaimer')}
            </p>
          </div>
          <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-900 px-6 py-4 text-right shrink-0">
            <p className="text-xs font-medium text-emerald-800 dark:text-emerald-300">Available Points</p>
            <p className="text-3xl font-extrabold font-mono-tabular text-emerald-700 dark:text-emerald-400">
              {userPoints}
            </p>
          </div>
        </div>

        {/* Badges Grid */}
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-4">Civic Recognition Badges</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {ALL_BADGES.map((b) => {
              const earned = userBadges.includes(b.name);
              return (
                <div
                  key={b.name}
                  className={`rounded-xl border p-4 ${
                    earned
                      ? 'border-emerald-300 dark:border-emerald-800 bg-white dark:bg-neutral-900'
                      : 'border-slate-200 dark:border-neutral-800 bg-slate-100/60 dark:bg-neutral-950 opacity-65'
                  }`}
                >
                  <Award
                    className={`w-6 h-6 ${
                      earned ? 'text-amber-500' : 'text-slate-400'
                    }`}
                  />
                  <p className="mt-2 text-sm font-bold text-slate-900 dark:text-white">{b.name}</p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{b.criteria}</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Available Benefits & Catalog */}
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-4">Available Benefits & Recognition</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {REWARD_CATALOG.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-5 flex flex-col justify-between"
              >
                <div>
                  <p className="text-xs font-semibold text-blue-700 dark:text-blue-400">{item.type}</p>
                  <h3 className="mt-1 text-sm font-bold text-slate-900 dark:text-white">{item.title}</h3>
                  <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">{item.description}</p>
                </div>
                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-neutral-800 flex items-center justify-between">
                  <span className="font-mono-tabular text-sm font-bold text-emerald-700 dark:text-emerald-400">
                    {item.pointsCost} pts
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectReward(item);
                      onNavigate('reward-detail');
                    }}
                    className="rounded-lg bg-slate-900 dark:bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90"
                  >
                    View Details
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Reward History Ledger */}
        <div className="premium-card rounded-2xl border border-slate-200/70 dark:border-white/10 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-neutral-800">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">Reward & Verification History</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-neutral-950 text-slate-500 border-b border-slate-200 dark:border-neutral-800">
                <tr>
                  <th className="py-3 px-4 font-semibold">Activity</th>
                  <th className="py-3 px-4 font-semibold">Type</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Points / Value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-neutral-800">
                {rewardTransactions.map((tx) => (
                  <tr key={tx.id}>
                    <td className="py-3 px-4">
                      <p className="font-semibold text-slate-900 dark:text-white">{tx.title}</p>
                      <p className="text-[11px] text-slate-500">{tx.policyNote}</p>
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300">{tx.type}</td>
                    <td className="py-3 px-4">
                      <RewardStatusText status={tx.status} />
                    </td>
                    <td className="py-3 px-4 text-right font-mono-tabular font-bold text-slate-900 dark:text-white">
                      {tx.cashValueInr ? `₹${tx.cashValueInr}` : `${tx.pointsDelta >= 0 ? '+' : ''}${tx.pointsDelta} pts`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  if (route === 'notifications') {
    const prefs = currentUser?.notificationPrefs ?? { inApp: true, email: true, sms: false, push: true, whatsapp: false };
    return (
      <div className="max-w-4xl mx-auto px-4 py-6 space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Bell className="w-5 h-5 text-emerald-700" />
            <span>Notifications</span>
          </h1>
          <button
            type="button"
            onClick={onMarkAllRead}
            className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
          >
            Mark all as read
          </button>
        </div>

        {/* Channel Preferences */}
        <div className="premium-card rounded-2xl border border-slate-200/70 dark:border-white/10 p-5">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white mb-3">Alert Channels</h2>
          <div className="flex flex-wrap gap-4 text-xs">
            {(
              [
                ['inApp', 'In-App'],
                ['email', 'Email'],
                ['push', 'Web Push'],
                ['sms', 'SMS Alerts'],
                ['whatsapp', 'WhatsApp (Opt-in)'],
              ] as const
            ).map(([key, label]) => (
              <label key={key} className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={prefs[key]}
                  onChange={(e) => onUpdatePrefs({ ...prefs, [key]: e.target.checked })}
                  className="rounded accent-emerald-700 w-4 h-4"
                />
                <span>{label}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          {notifications.map((n) => (
            <div
              key={n.id}
              className={`rounded-xl border p-4 ${
                n.read
                  ? 'border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900'
                  : 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/50 dark:bg-emerald-950/30'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-bold text-slate-900 dark:text-white">{n.title}</span>
                <span className="text-slate-500 font-mono-tabular">
                  {n.channel} · {n.createdAt}
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{n.message}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (route === 'profile') {
    const myReports = reports.filter((r) => r.reporterId === (currentUser?.id || 'u-citizen-1'));
    const savedReports = reports.filter((r) => savedIds.includes(r.id));

    const handleExportData = () => {
      const payload = JSON.stringify({ profile: currentUser, reports: myReports }, null, 2);
      const blob = new Blob([payload], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'nagarakshak-citizen-data.json';
      a.click();
      URL.revokeObjectURL(url);
    };

    return (
      <div className="max-w-5xl mx-auto px-4 py-6 space-y-6">
        <div className="premium-card rounded-2xl border border-slate-200/70 dark:border-white/10 p-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              {currentUser?.name || 'Ananya Rao'}
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {currentUser?.wardName || 'Indiranagar (Hoysala Nagar)'} · Bengaluru · Verified Citizen
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleExportData}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-neutral-700 px-3.5 py-2 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-neutral-800"
            >
              <Download className="w-3.5 h-3.5" /> Export My Data
            </button>
            <button
              type="button"
              onClick={() => setDeleteConfirmOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 dark:border-rose-800 px-3.5 py-2 text-xs font-semibold text-rose-700 dark:text-rose-400"
            >
              <Trash2 className="w-3.5 h-3.5" /> Delete Account
            </button>
          </div>
        </div>

        {deleteConfirmOpen && (
          <div className="rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 p-4 text-xs space-y-2">
            <p className="font-bold text-rose-900 dark:text-rose-200">
              Request Account Deletion & Personal Data Erasure?
            </p>
            <p className="text-rose-800 dark:text-rose-300">
              Public civic audit records remain anonymized for municipal accountability while personal profile details are removed.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setDeletedMsg(true);
                  setDeleteConfirmOpen(false);
                }}
                className="rounded-lg bg-rose-700 px-3 py-1.5 font-semibold text-white"
              >
                Confirm Deletion Request
              </button>
              <button
                type="button"
                onClick={() => setDeleteConfirmOpen(false)}
                className="rounded-lg border border-slate-300 dark:border-neutral-700 px-3 py-1.5 font-semibold"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
        {deletedMsg && (
          <p className="text-xs text-emerald-700 dark:text-emerald-400">
            Account deletion request logged (Demo mode — session remains active for testing).
          </p>
        )}

        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-4">My Submitted Reports ({myReports.length})</h2>
          <div className="grid md:grid-cols-2 gap-5">{myReports.map(renderReportCard)}</div>
        </div>

        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-4">Saved / Bookmarked ({savedReports.length})</h2>
          {savedReports.length === 0 ? (
            <p className="text-sm text-slate-500">Bookmark any report card to track it here.</p>
          ) : (
            <div className="grid md:grid-cols-2 gap-5">{savedReports.map(renderReportCard)}</div>
          )}
        </div>
      </div>
    );
  }

  // Default: Citizen Home Feed ('citizen-home')
  return (
    <div className="mx-auto max-w-7xl space-y-5 px-4 py-5 sm:space-y-6 sm:px-6 sm:py-6">
      {/* Greeting & Quick CivicSight Banner */}
      <div className="premium-card rounded-2xl border border-slate-200/70 p-5 dark:border-white/10 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
              <MapPin className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{currentUser?.wardName || 'Indiranagar (Hoysala Nagar)'} · Bengaluru</span>
            </p>
            <h1 className="mt-1 text-[1.65rem] leading-tight font-extrabold tracking-[-0.02em] text-slate-900 dark:text-white sm:text-2xl">
              Namaskara, {currentUser?.name.split(' ')[0] || 'Bengaluru'}
            </h1>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
              You have <strong className="font-mono-tabular text-emerald-700 dark:text-emerald-400">{currentUser?.points ?? 495} Impact Points</strong> · Demo feed active.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('civicsight-create')}
            className="btn-premium inline-flex min-h-[48px] w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-700 via-emerald-600 to-teal-600 px-5 py-3 text-sm font-semibold text-white shadow-emerald-900/25 sm:w-auto"
          >
            <Camera className="w-4 h-4" />
            <span>{t(lang, 'reportProblem')}</span>
          </button>
        </div>
      </div>

      {/* Urgent / Emergency Issue Banner */}
      {urgentReport && (
        <div className="rounded-xl border border-red-200 dark:border-red-900 bg-red-50/80 dark:bg-red-950/40 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-bold text-red-800 dark:text-red-300">
                Urgent Public Safety Alert · {urgentReport.wardName}
              </p>
              <p className="text-sm font-medium text-slate-900 dark:text-white">{urgentReport.title}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('issue-detail', urgentReport)}
            className="rounded-lg bg-red-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-800 whitespace-nowrap"
          >
            Inspect Alert
          </button>
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Main Feed Column */}
        <div className="lg:col-span-8 space-y-5">
          <div className="no-scrollbar -mx-1 flex w-full items-center gap-1 overflow-x-auto rounded-xl bg-slate-200/70 p-1 sm:mx-0 sm:w-fit dark:bg-neutral-900">
            {(
              [
                { id: 'nearby', label: 'Nearby Issues' },
                { id: 'trending', label: 'Trending in Bengaluru' },
                { id: 'resolved', label: 'Recently Resolved' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setHomeFeedTab(tab.id)}
                className={`shrink-0 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                  homeFeedTab === tab.id
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-neutral-800 dark:text-white'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="grid gap-4 sm:grid-cols-2 sm:gap-5">
            {homeReports.slice(0, 6).map(renderReportCard)}
          </div>
        </div>

        {/* Community Sidebar: Top Agents, Cleanup Campaigns & Ward Polls */}
        <aside className="lg:col-span-4 space-y-5">
          <div className="premium-card rounded-2xl border border-slate-200/70 dark:border-white/10 p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">Active Field Agents</h2>
              <button
                type="button"
                onClick={() => onNavigate('agents-directory')}
                className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
              >
                View All
              </button>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Inspect solved problems in an agent’s profile and support responsive officers.
            </p>
            <div className="divide-y divide-slate-100 dark:divide-neutral-800">
              {agents.slice(0, 3).map((agent) => {
                const isSupported = supportedAgentIds.includes(agent.id);
                return (
                  <div key={agent.id} className="py-3 first:pt-1 last:pb-0 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onSelectAgent(agent.id);
                        onNavigate('agent-public-profile');
                      }}
                      className="text-left min-w-0"
                    >
                      <p className="text-xs font-bold text-slate-900 dark:text-white hover:text-blue-700 dark:hover:text-blue-400 truncate">
                        {agent.name}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono-tabular">
                        ★ {agent.stars.toFixed(1)} · {agent.accuracyPercent}% accuracy · {agent.solvedCount} solved
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => onSupportAgent(agent.id)}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold shrink-0 ${
                        isSupported
                          ? 'border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300'
                          : 'border-slate-200 dark:border-neutral-700 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      <Heart className={`w-3 h-3 ${isSupported ? 'fill-rose-600 text-rose-600' : 'text-rose-600'}`} />
                      <span className="font-mono-tabular">{agent.supportersCount}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="premium-card rounded-2xl border border-slate-200/70 dark:border-white/10 p-5 space-y-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">Ward Cleanup Campaigns</h2>
            {campaigns.map((camp) => (
              <div key={camp.id} className="pt-3 border-t border-slate-100 dark:border-neutral-800 space-y-2">
                <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  {camp.wardName} · {camp.dateLabel}
                </p>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">{camp.title}</h3>
                <p className="text-xs text-slate-600 dark:text-slate-400">{camp.description}</p>
                <div className="flex items-center justify-between pt-1">
                  <span className="font-mono-tabular text-xs text-slate-500">
                    {camp.participants}/{camp.targetParticipants} joined
                  </span>
                  <button
                    type="button"
                    onClick={() => onJoinCampaign(camp.id)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                      camp.joined
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                        : 'bg-emerald-700 text-white hover:bg-emerald-800'
                    }`}
                  >
                    {camp.joined ? 'Joined' : 'Join Drive'}
                  </button>
                </div>
              </div>
            ))}
          </div>

          {polls.map((poll) => {
            const totalVotes = poll.options.reduce((sum, o) => sum + o.votes, 0);
            return (
              <div
                key={poll.id}
                className="premium-card rounded-2xl border border-slate-200/70 dark:border-white/10 p-5 space-y-3"
              >
                <p className="text-xs font-semibold text-blue-700 dark:text-blue-400">
                  Ward Poll · {poll.wardName}
                </p>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">{poll.question}</h3>
                <div className="space-y-2">
                  {poll.options.map((opt) => {
                    const pct = totalVotes > 0 ? Math.round((opt.votes / totalVotes) * 100) : 0;
                    const chosen = poll.votedOptionId === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onVotePoll(poll.id, opt.id)}
                        className={`w-full text-left rounded-xl border p-2.5 text-xs transition-colors ${
                          chosen
                            ? 'border-emerald-600 bg-emerald-50/70 dark:bg-emerald-950/40'
                            : 'border-slate-200 dark:border-neutral-800 hover:bg-slate-50 dark:hover:bg-neutral-800'
                        }`}
                      >
                        <div className="flex justify-between gap-2 font-medium text-slate-800 dark:text-slate-200">
                          <span>{opt.label}</span>
                          <span className="font-mono-tabular">{pct}%</span>
                        </div>
                        <div className="mt-1.5 h-1.5 rounded-full bg-slate-200 dark:bg-neutral-800 overflow-hidden">
                          <div className="h-full bg-emerald-600" style={{ width: `${pct}%` }} />
                        </div>
                      </button>
                    );
                  })}
                </div>
                <p className="text-[11px] text-slate-500 font-mono-tabular">
                  {totalVotes} community votes · {poll.closesAt}
                </p>
              </div>
            );
          })}
        </aside>
      </div>
    </div>
  );
};
