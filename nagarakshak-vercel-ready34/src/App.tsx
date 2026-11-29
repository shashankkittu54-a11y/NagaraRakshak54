import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  Award,
  Bell,
  Camera,
  CheckCircle2,
  Globe,
  Home,
  LogOut,
  Map as MapIcon,
  Moon,
  Sun,
  User,
  WifiOff,
} from 'lucide-react';
import { AdminDashboard } from './components/AdminDashboard';
import { AgentDashboard } from './components/AgentDashboard';
import { AgentPublicProfile } from './components/AgentPublicProfile';
import { AuthPortal } from './components/AuthPortal';
import { CitizenViews } from './components/CitizenViews';
import { CivicSightFlow } from './components/CivicSightFlow';
import { IssueDetailModal } from './components/IssueDetailModal';
import { LandingPage } from './components/LandingPage';
import { Logo } from './components/Logo';
import { PWAInstallButton } from './components/PWAInstallButton';
import { StaticAndSystemPages } from './components/StaticAndSystemPages';
import { useToast } from './components/ui/Premium';
import {
  INITIAL_AGENTS,
  INITIAL_CAMPAIGNS,
  INITIAL_MODERATION_QUEUE,
  INITIAL_NOTIFICATIONS,
  INITIAL_POLLS,
  INITIAL_REPORTS,
  INITIAL_REWARD_TRANSACTIONS,
  MUNICIPAL_DEPARTMENTS,
  REWARD_CATALOG,
} from './data/bengaluruData';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { LANGUAGES, t } from './i18n/translations';
import { MapProviderId } from './services/mapProvider';
import {
  AgentAccount,
  CivicNotification,
  CivicReport,
  CommunityCampaign,
  CommunityPoll,
  LanguageCode,
  ModerationItem,
  ReportSeverity,
  ReportStatus,
  RewardCatalogItem,
  RewardTransaction,
  ScreenRoute,
  UserProfile,
} from './types/civic';

const PUBLIC_AUTH_ROUTES: ScreenRoute[] = [
  'auth-citizen',
  'auth-official',
  'forgot-password',
  'onboarding',
  'help',
  'privacy',
  'terms',
  'offline',
];

const AGENT_BLOCKED_ROUTES: ScreenRoute[] = [
  'rewards',
  'reward-detail',
  'civicsight-create',
  'civicsight-preview',
  'civicsight-success',
  'landing',
  'citizen-home',
  'discover',
  'agents-directory',
];

const JENZI_BLOCKED_ROUTES: ScreenRoute[] = [
  'agent-dashboard',
  'agent-queue',
  'agent-report-detail',
  'admin-dashboard',
  'admin-users',
  'admin-departments',
  'admin-moderation',
  'admin-analytics',
];

export default function App() {
  const [route, setRoute] = useState<ScreenRoute>('auth-citizen');
  const [lang, setLang] = useState<LanguageCode>('en');
  const [darkMode, setDarkMode] = useState(false);
  const [simulatedOffline, setSimulatedOffline] = useState(false);
  const isOnline = useOnlineStatus(simulatedOffline);
  const reduceMotion = useReducedMotion();
  const { pushToast } = useToast();

  // Auth held strictly in React state memory
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);

  // Core Civic & Agent State
  const [reports, setReports] = useState<CivicReport[]>(INITIAL_REPORTS);
  const [agents, setAgents] = useState<AgentAccount[]>(INITIAL_AGENTS);
  const [selectedAgentId, setSelectedAgentId] = useState<string>('u-agent-1');
  const [supportedAgentIds, setSupportedAgentIds] = useState<string[]>([]);
  const [selectedReport, setSelectedReport] = useState<CivicReport | null>(INITIAL_REPORTS[0]);
  const [lastSubmittedReport, setLastSubmittedReport] = useState<CivicReport | null>(null);
  const [savedIds, setSavedIds] = useState<string[]>(['rep-101']);
  const [notifications, setNotifications] = useState<CivicNotification[]>(INITIAL_NOTIFICATIONS);
  const [rewardTransactions, setRewardTransactions] = useState<RewardTransaction[]>(INITIAL_REWARD_TRANSACTIONS);
  const [selectedReward, setSelectedReward] = useState<RewardCatalogItem | null>(REWARD_CATALOG[0]);
  const [campaigns, setCampaigns] = useState<CommunityCampaign[]>(INITIAL_CAMPAIGNS);
  const [polls, setPolls] = useState<CommunityPoll[]>(INITIAL_POLLS);
  const [moderationQueue, setModerationQueue] = useState<ModerationItem[]>(INITIAL_MODERATION_QUEUE);
  const [offlineDrafts, setOfflineDrafts] = useState<string[]>([]);
  const [mapProviderId, setMapProviderId] = useState<MapProviderId>('openstreetmap');

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  const navigate = (nextRoute: ScreenRoute, report?: CivicReport) => {
    if (report) {
      setSelectedReport(report);
    }
    if (!currentUser && !PUBLIC_AUTH_ROUTES.includes(nextRoute)) {
      setRoute('auth-citizen');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (currentUser?.role === 'agent' && AGENT_BLOCKED_ROUTES.includes(nextRoute)) {
      setRoute('agent-dashboard');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (currentUser?.role === 'citizen' && JENZI_BLOCKED_ROUTES.includes(nextRoute)) {
      setRoute('citizen-home');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setRoute(nextRoute);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAuthenticated = (user: UserProfile, token: string, nextRoute: ScreenRoute) => {
    setAuthToken(token);
    setCurrentUser(user);
    if (user.role === 'agent') {
      setSelectedAgentId(user.id);
    }
    setRoute(nextRoute);
    window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    pushToast(`Welcome, ${user.name.split(' ')[0]}!`, 'success');
  };

  const handleSignOut = () => {
    setAuthToken(null);
    setCurrentUser(null);
    setRoute('auth-citizen');
    window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    pushToast('You have signed out securely.', 'info');
  };

  const handleSubmitNewReport = (newReport: CivicReport) => {
    setReports((prev) => [newReport, ...prev]);
    setLastSubmittedReport(newReport);
    setNotifications((prev) => [
      {
        id: `n-${Date.now()}`,
        type: 'report_submitted',
        title: `Report Submitted: ${newReport.complaintId}`,
        message: `Routed to ${newReport.departmentName} (${newReport.wardName}).`,
        complaintId: newReport.complaintId,
        createdAt: 'Just now',
        read: false,
        channel: 'In-App',
      },
      ...prev,
    ]);
    setRewardTransactions((prev) => [
      {
        id: `rt-${Date.now()}`,
        title: `CivicSight Submission — ${newReport.wardName}`,
        type: 'Digital Points',
        pointsDelta: 50,
        status: 'Pending verification',
        reason: 'New civic issue submitted; points credit upon municipal verification.',
        complaintId: newReport.complaintId,
        createdAt: new Date().toISOString().slice(0, 10),
        policyNote: 'Subject to department verification and anti-duplicate check.',
      },
      ...prev,
    ]);
    pushToast(`Report ${newReport.complaintId} submitted successfully.`, 'success');
    navigate('civicsight-success', newReport);
  };

  const updateReportById = (id: string, updater: (r: CivicReport) => CivicReport) => {
    setReports((prev) =>
      prev.map((r) => {
        if (r.id !== id) return r;
        const updated = updater(r);
        setSelectedReport((cur) => (cur?.id === id ? updated : cur));
        return updated;
      })
    );
  };

  const handleSupport = (id: string) =>
    updateReportById(id, (r) => ({ ...r, supportersCount: r.supportersCount + 1 }));

  const handleAffected = (id: string) =>
    updateReportById(id, (r) => ({ ...r, affectedCount: r.affectedCount + 1 }));

  const handleVerify = (id: string) =>
    updateReportById(id, (r) => ({ ...r, communityVerifications: r.communityVerifications + 1 }));

  const handleToggleSave = (id: string) =>
    setSavedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const handleSupportAgent = (agentId: string) => {
    const alreadySupported = supportedAgentIds.includes(agentId);
    setSupportedAgentIds((prev) =>
      alreadySupported ? prev.filter((id) => id !== agentId) : [...prev, agentId]
    );
    setAgents((prev) =>
      prev.map((a) =>
        a.id === agentId
          ? {
              ...a,
              supportersCount: Math.max(0, a.supportersCount + (alreadySupported ? -1 : 1)),
              points: Math.max(0, a.points + (alreadySupported ? -5 : 5)),
            }
          : a
      )
    );
  };

  const handleInspectAgent = (agentIdOrName: string) => {
    const matched = agents.find((a) => a.id === agentIdOrName || a.name === agentIdOrName);
    if (matched) {
      setSelectedAgentId(matched.id);
      navigate('agent-public-profile');
    } else {
      navigate('agents-directory');
    }
  };

  const handleAddComment = (id: string, body: string) => {
    updateReportById(id, (r) => ({
      ...r,
      comments: [
        ...r.comments,
        {
          id: `c-${Date.now()}`,
          authorName: currentUser?.name || 'Bengaluru User',
          authorRole: currentUser?.role || 'citizen',
          isOfficialUpdate: currentUser?.role === 'agent' || currentUser?.role === 'admin',
          departmentBadge:
            currentUser?.role === 'agent' ? 'Municipal Field Agent' : undefined,
          body,
          createdAt: new Date().toISOString(),
        },
      ],
    }));
  };

  const handleConfirmResolution = (id: string, rating: number) => {
    const targetReport = reports.find((r) => r.id === id);
    updateReportById(id, (r) => {
      const prevCount = r.evidence?.citizenConfirmedCount ?? 0;
      const prevAvg = r.evidence?.averageRating ?? 5;
      const newCount = prevCount + 1;
      const newAvg = Number(((prevAvg * prevCount + rating) / newCount).toFixed(1));
      return {
        ...r,
        evidence: r.evidence
          ? { ...r.evidence, citizenConfirmedCount: newCount, averageRating: newAvg }
          : undefined,
        auditTimeline: [
          ...r.auditTimeline,
          {
            id: `aud-${Date.now()}`,
            timestamp: new Date().toISOString(),
            actorName: currentUser?.name || 'User Reviewer',
            actorRole: 'citizen',
            action: `Confirmed resolution (${rating}/5 stars)`,
          },
        ],
      };
    });

    if (targetReport?.assignedAgentId || targetReport?.assignedAgentName) {
      setAgents((prev) =>
        prev.map((a) => {
          if (a.id !== targetReport.assignedAgentId && a.name !== targetReport.assignedAgentName) {
            return a;
          }
          const updatedStars = Number(Math.min(5, (a.stars * 4 + rating) / 5).toFixed(1));
          const updatedAccuracy = Math.min(100, a.accuracyPercent + (rating >= 4 ? 1 : 0));
          return {
            ...a,
            stars: updatedStars,
            accuracyPercent: updatedAccuracy,
            points: a.points + (rating >= 4 ? 20 : 5),
          };
        })
      );
    }
    pushToast('Resolution confirmed. Thank you for your feedback.', 'success');
  };

  const handleReopenIssue = (id: string, reason: string) => {
    const targetReport = reports.find((r) => r.id === id);
    updateReportById(id, (r) => ({
      ...r,
      status: 'Reopened',
      updatedAt: new Date().toISOString(),
      auditTimeline: [
        ...r.auditTimeline,
        {
          id: `aud-${Date.now()}`,
          timestamp: new Date().toISOString(),
          actorName: currentUser?.name || 'User Reviewer',
          actorRole: 'citizen',
          action: 'Disputed resolution & reopened ticket',
          fromStatus: r.status,
          toStatus: 'Reopened',
          note: reason,
        },
      ],
    }));

    if (targetReport?.assignedAgentId || targetReport?.assignedAgentName) {
      setAgents((prev) =>
        prev.map((a) => {
          if (a.id !== targetReport.assignedAgentId && a.name !== targetReport.assignedAgentName) {
            return a;
          }
          return {
            ...a,
            accuracyPercent: Math.max(70, a.accuracyPercent - 2),
          };
        })
      );
    }
    pushToast('Issue reopened. The municipal team will be notified.', 'info');
  };

  const handleFlagReport = (id: string, reason: ModerationItem['reason']) => {
    const rep = reports.find((r) => r.id === id);
    if (!rep) return;
    setModerationQueue((prev) => [
      {
        id: `mod-${Date.now()}`,
        reportId: rep.id,
        complaintId: rep.complaintId,
        reason,
        flaggedBy: currentUser?.name || 'User Community Member',
        excerpt: rep.title,
        status: 'Open',
        createdAt: new Date().toISOString(),
      },
      ...prev,
    ]);
  };

  const handleAgentUpdateReport = (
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
  ) => {
    const targetReport = reports.find((r) => r.id === reportId);
    const activeAgentId = currentUser?.role === 'agent' ? currentUser.id : 'u-agent-1';
    const nextStatus = patch.status ?? targetReport?.status ?? 'Work in Progress';
    const newlyResolved = nextStatus === 'Resolved' && targetReport?.status !== 'Resolved';

    updateReportById(reportId, (r) => {
      const dept = MUNICIPAL_DEPARTMENTS.find((d) => d.id === (patch.departmentId || r.departmentId));
      return {
        ...r,
        status: nextStatus,
        severity: patch.severity ?? r.severity,
        departmentId: dept?.id ?? r.departmentId,
        departmentName: dept?.name ?? r.departmentName,
        assignedAgentId: activeAgentId,
        assignedAgentName: patch.assignedAgentName ?? r.assignedAgentName,
        estimatedCompletion: patch.estimatedCompletion ?? r.estimatedCompletion,
        updatedAt: new Date().toISOString(),
        internalNotes: patch.internalNote
          ? [...(r.internalNotes ?? []), patch.internalNote]
          : r.internalNotes,
        comments: patch.publicUpdate
          ? [
              ...r.comments,
              {
                id: `c-${Date.now()}`,
                authorName: patch.assignedAgentName || 'Municipal Field Agent',
                authorRole: 'agent',
                isOfficialUpdate: true,
                departmentBadge: dept?.name || r.departmentName,
                body: patch.publicUpdate,
                createdAt: new Date().toISOString(),
              },
            ]
          : r.comments,
        evidence:
          nextStatus === 'Resolved'
            ? {
                beforeUrl: r.mediaUrl,
                afterUrl: patch.afterProofUrl || '/src/assets/images/resolved_after_road_1795936411077.jpg',
                workCompletedSummary:
                  patch.workSummary || 'Verified municipal work completed with before-and-after inspection.',
                resolutionDate: new Date().toISOString().slice(0, 10),
                officerName: patch.assignedAgentName || 'Municipal Field Agent',
                departmentName: dept?.name || r.departmentName,
                adminApproved: true,
                citizenConfirmedCount: r.evidence?.citizenConfirmedCount ?? 0,
                citizenDisputeCount: r.evidence?.citizenDisputeCount ?? 0,
                averageRating: r.evidence?.averageRating ?? 4.9,
              }
            : r.evidence,
        auditTimeline: [
          ...r.auditTimeline,
          {
            id: `aud-${Date.now()}`,
            timestamp: new Date().toISOString(),
            actorName: patch.assignedAgentName || 'Municipal Field Agent',
            actorRole: 'agent',
            action: `Status updated to ${nextStatus}`,
            fromStatus: r.status,
            toStatus: nextStatus,
            note: patch.publicUpdate,
          },
        ],
      };
    });

    // Update public Agent profile (points, stars, accuracy, solved history)
    if (targetReport) {
      const pointsGain = newlyResolved ? 120 : 40;
      let syncedAgent: AgentAccount | undefined;
      setAgents((prev) =>
        prev.map((a) => {
          if (a.id !== activeAgentId) return a;
          const nextPoints = a.points + pointsGain;
          const nextSolved = a.solvedCount + (newlyResolved ? 1 : 0);
          const nextAccuracy = Math.min(99, a.accuracyPercent + (newlyResolved ? 1 : 0));
          const nextStars = Number(Math.min(5.0, a.stars + (newlyResolved ? 0.1 : 0)).toFixed(1));
          const summaryText =
            patch.workSummary ||
            patch.publicUpdate ||
            `Updated status to ${nextStatus} (${targetReport.wardName}).`;

          const updated: AgentAccount = {
            ...a,
            points: nextPoints,
            solvedCount: nextSolved,
            accuracyPercent: nextAccuracy,
            stars: nextStars,
            recentUpdates: [
              {
                id: `au-${Date.now()}`,
                reportId: targetReport.id,
                complaintId: targetReport.complaintId,
                title: targetReport.title,
                wardName: targetReport.wardName,
                summary: summaryText,
                updatedAt: new Date().toISOString().slice(0, 10),
                resolved: nextStatus === 'Resolved',
              },
              ...a.recentUpdates,
            ],
          };
          syncedAgent = updated;
          return updated;
        })
      );

      // Silent back-process sync to backend (no salary fields ever returned or rendered)
      if (authToken) {
        const currentAgent = syncedAgent ?? agents.find((a) => a.id === activeAgentId);
        fetch('/api/internal/agent-progress', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({
            agentId: activeAgentId,
            points: (currentAgent?.points ?? 840) + pointsGain,
            stars: currentAgent?.stars ?? 4.8,
            accuracyPercent: currentAgent?.accuracyPercent ?? 96,
          }),
        }).catch(() => undefined);
      }
    }
  };

  const handleRedeemReward = (item: RewardCatalogItem) => {
    if (currentUser && currentUser.points < item.pointsCost) return;
    if (currentUser) {
      setCurrentUser({ ...currentUser, points: currentUser.points - item.pointsCost });
    }
    setRewardTransactions((prev) => [
      {
        id: `rt-${Date.now()}`,
        title: `Redeemed: ${item.title}`,
        type: item.type,
        pointsDelta: -item.pointsCost,
        status: item.requiresAdminApproval ? 'Processing' : 'Approved',
        reason: item.description,
        createdAt: new Date().toISOString().slice(0, 10),
        policyNote: item.eligibilityNote,
      },
      ...prev,
    ]);
  };

  const unreadCount = notifications.filter((n) => !n.read).length;
  const isAgent = currentUser?.role === 'agent';
  const currentAgentProfile = agents.find((a) => a.id === currentUser?.id);

  // Defense-in-depth: always show login portal first until authenticated
  if (!currentUser && !PUBLIC_AUTH_ROUTES.includes(route)) {
    return (
      <AuthPortal
        mode="citizen"
        onNavigate={navigate}
        onAuthenticated={handleAuthenticated}
        lang={lang}
        currentUser={null}
      />
    );
  }

  // Full-bleed routes without the inner app shell
  if (route === 'landing' && !isAgent) {
    return (
      <>
        <LandingPage
          reports={reports}
          lang={lang}
          onChangeLang={setLang}
          darkMode={darkMode}
          onToggleDark={() => setDarkMode((d) => !d)}
          onNavigate={navigate}
        />
        {!isOnline && (
          <div className="fixed bottom-4 left-4 z-50 rounded-lg bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white shadow-lg flex items-center gap-2">
            <WifiOff className="w-3.5 h-3.5" />
            <span>Offline Mode — Cached Bengaluru data active</span>
          </div>
        )}
      </>
    );
  }

  if (route === 'auth-citizen' || route === 'auth-official' || route === 'forgot-password' || route === 'onboarding') {
    const mode =
      route === 'auth-official'
        ? 'official'
        : route === 'forgot-password'
          ? 'forgot'
          : route === 'onboarding'
            ? 'onboarding'
            : 'citizen';
    return (
      <AuthPortal
        mode={mode}
        onNavigate={navigate}
        onAuthenticated={handleAuthenticated}
        lang={lang}
        currentUser={currentUser}
      />
    );
  }

  if (!currentUser && (route === 'help' || route === 'privacy' || route === 'terms')) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-neutral-950 text-slate-900 dark:text-slate-100">
        <StaticAndSystemPages
          route={route}
          offlineDrafts={offlineDrafts}
          onRetrySync={() => setSimulatedOffline(false)}
          onNavigate={navigate}
        />
      </div>
    );
  }

  return (
    <div className="hero-mesh min-h-screen overflow-x-clip bg-[#f7faf9] text-slate-900 dark:bg-[#070b12] dark:text-slate-100 pb-[calc(5.5rem+env(safe-area-inset-bottom))] lg:pb-8">
      {/* App Shell Header */}
      <header className="glass-panel sticky top-0 z-40 rounded-none border-x-0 border-t-0 shadow-none">
        <div className="max-w-7xl mx-auto px-4 h-14 sm:h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => navigate(isAgent ? 'agent-dashboard' : 'citizen-home')}
            className="whitespace-nowrap shrink-0"
          >
            <Logo size="sm" />
          </button>

          {/* Strict Role-Based Desktop Navigation */}
          {isAgent ? (
            <nav aria-label="Agent navigation" className="hidden lg:flex items-center gap-6 text-xs font-semibold text-slate-600 dark:text-slate-300">
              <button
                type="button"
                onClick={() => navigate('agent-dashboard')}
                className={`hover:text-blue-700 dark:hover:text-blue-400 whitespace-nowrap ${
                  route === 'agent-dashboard' || route === 'agent-report-detail' ? 'text-blue-700 dark:text-blue-400' : ''
                }`}
              >
                Agent Home
              </button>
              <button
                type="button"
                onClick={() => navigate('map')}
                className={`hover:text-blue-700 dark:hover:text-blue-400 whitespace-nowrap ${
                  route === 'map' ? 'text-blue-700 dark:text-blue-400' : ''
                }`}
              >
                CivicSight Map
              </button>
              <button
                type="button"
                onClick={() => navigate('resolved')}
                className={`hover:text-blue-700 dark:hover:text-blue-400 whitespace-nowrap ${
                  route === 'resolved' ? 'text-blue-700 dark:text-blue-400' : ''
                }`}
              >
                Resolved Bengaluru
              </button>
              <button
                type="button"
                onClick={() => {
                  if (currentUser) setSelectedAgentId(currentUser.id);
                  navigate('agent-public-profile');
                }}
                className={`hover:text-blue-700 dark:hover:text-blue-400 whitespace-nowrap ${
                  route === 'agent-public-profile' ? 'text-blue-700 dark:text-blue-400' : ''
                }`}
              >
                My Profile
              </button>
            </nav>
          ) : (
            <nav aria-label="User navigation" className="hidden lg:flex items-center gap-5 text-xs font-semibold text-slate-600 dark:text-slate-300">
              <button
                type="button"
                onClick={() => navigate('citizen-home')}
                className={`hover:text-emerald-700 dark:hover:text-emerald-400 whitespace-nowrap ${
                  route === 'citizen-home' ? 'text-emerald-700 dark:text-emerald-400' : ''
                }`}
              >
                {t(lang, 'navHome')}
              </button>
              <button
                type="button"
                onClick={() => navigate('map')}
                className={`hover:text-emerald-700 dark:hover:text-emerald-400 whitespace-nowrap ${
                  route === 'map' || route === 'discover' ? 'text-emerald-700 dark:text-emerald-400' : ''
                }`}
              >
                CivicSight Map
              </button>
              <button
                type="button"
                onClick={() => navigate('resolved')}
                className={`hover:text-emerald-700 dark:hover:text-emerald-400 whitespace-nowrap ${
                  route === 'resolved' ? 'text-emerald-700 dark:text-emerald-400' : ''
                }`}
              >
                {t(lang, 'resolvedBengaluru')}
              </button>
              <button
                type="button"
                onClick={() => navigate('rewards')}
                className={`hover:text-emerald-700 dark:hover:text-emerald-400 whitespace-nowrap ${
                  route === 'rewards' || route === 'reward-detail' ? 'text-emerald-700 dark:text-emerald-400' : ''
                }`}
              >
                {t(lang, 'navRewards')}
              </button>
              <button
                type="button"
                onClick={() => navigate('agents-directory')}
                className={`hover:text-emerald-700 dark:hover:text-emerald-400 whitespace-nowrap ${
                  route === 'agents-directory' || route === 'agent-public-profile'
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : ''
                }`}
              >
                Agents
              </button>
              <button
                type="button"
                onClick={() => navigate('landing')}
                className="hover:text-emerald-700 dark:hover:text-emerald-400 whitespace-nowrap"
              >
                Overview
              </button>
            </nav>
          )}

          {/* Right Controls */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden xl:block">
              <PWAInstallButton variant="subtle" />
            </div>

            <button
              type="button"
              onClick={() => navigate('notifications')}
              aria-label="Notifications"
              className="relative p-2 rounded-lg border border-slate-200 dark:border-neutral-800 hover:bg-slate-100 dark:hover:bg-neutral-800 min-h-[40px] min-w-[40px] flex items-center justify-center"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 rounded-full bg-red-600 px-1.5 text-[10px] font-bold text-white font-mono-tabular">
                  {unreadCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setDarkMode((d) => !d)}
              aria-label="Toggle dark mode"
              className="p-2 rounded-lg border border-slate-200 dark:border-neutral-800 hover:bg-slate-100 dark:hover:bg-neutral-800 min-h-[40px] min-w-[40px] flex items-center justify-center"
            >
              {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            </button>

            <div className="hidden xl:inline-flex items-center gap-1 border border-slate-200 dark:border-neutral-800 rounded-lg px-2 py-1.5">
              <Globe className="w-3.5 h-3.5 text-slate-500" />
              <select
                value={lang}
                onChange={(e) => setLang(e.target.value as LanguageCode)}
                aria-label="Language switcher"
                className="bg-transparent text-xs font-medium focus:outline-none"
              >
                {LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code} className="dark:bg-neutral-900">
                    {l.nativeLabel}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  if (isAgent) {
                    setSelectedAgentId(currentUser.id);
                    navigate('agent-public-profile');
                  } else {
                    navigate('profile');
                  }
                }}
                aria-label="Profile"
                className="p-2 rounded-lg border border-slate-200 dark:border-neutral-800 hover:bg-slate-100 dark:hover:bg-neutral-800"
              >
                <User className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleSignOut}
                aria-label="Sign out"
                className="p-2 rounded-lg border border-slate-200 dark:border-neutral-800 text-slate-500 hover:text-red-600"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Subtle Workspace Status Bar */}
      <div className="border-b border-slate-200/70 bg-white/50 dark:border-white/5 dark:bg-white/[0.02]">
        <div className="max-w-7xl mx-auto px-4 py-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 dark:text-slate-400">
          <span>
            {isAgent
              ? `Agent Session: ${currentUser?.name} (${currentUser?.staffId || 'BBMP'})`
              : t(lang, 'demoBanner')}
          </span>
          <div className="flex items-center gap-4">
            <a
              href="/nagarakshak-codebase.txt"
              download="nagarakshak-codebase.txt"
              className="font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
            >
              Download for AI (.txt)
            </a>
            <a
              href="/nagarakshak-source.zip"
              download="nagarakshak-source.zip"
              className="font-semibold text-blue-700 dark:text-blue-400 hover:underline"
            >
              Source (.zip)
            </a>
            <button
              type="button"
              onClick={() => setSimulatedOffline((v) => !v)}
              className="hover:text-slate-900 dark:hover:text-white underline"
            >
              {simulatedOffline ? 'Restore Online Mode' : 'Preview Offline State'}
            </button>
          </div>
        </div>
      </div>

      {/* Main Routed Content */}
      <main className="relative">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={`${route}-${isOnline ? 'online' : 'offline'}`}
            initial={reduceMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduceMotion ? undefined : { opacity: 0, y: -8 }}
            transition={{ duration: reduceMotion ? 0 : 0.22, ease: [0.22, 1, 0.36, 1] }}
          >
        {!isOnline && route !== 'civicsight-create' && route !== 'civicsight-preview' ? (
          <StaticAndSystemPages
            route="offline"
            offlineDrafts={offlineDrafts}
            onRetrySync={() => {
              setSimulatedOffline(false);
              navigate(isAgent ? 'agent-dashboard' : 'citizen-home');
            }}
            onNavigate={navigate}
          />
        ) : route === 'civicsight-create' || route === 'civicsight-preview' || route === 'civicsight-success' ? (
          <CivicSightFlow
            step={
              route === 'civicsight-preview'
                ? 'preview'
                : route === 'civicsight-success'
                  ? 'success'
                  : 'create'
            }
            lang={lang}
            isOnline={isOnline}
            existingReports={reports}
            currentUser={currentUser}
            onStepChange={(r) => navigate(r)}
            onSubmitReport={handleSubmitNewReport}
            onQueueOfflineDraft={(title) => setOfflineDrafts((prev) => [title, ...prev])}
            lastSubmittedReport={lastSubmittedReport}
          />
        ) : route === 'issue-detail' && selectedReport ? (
          <IssueDetailModal
            report={selectedReport}
            lang={lang}
            currentUser={currentUser}
            isSaved={savedIds.includes(selectedReport.id)}
            onBack={() => navigate(isAgent ? 'agent-dashboard' : 'citizen-home')}
            onSupport={handleSupport}
            onAffected={handleAffected}
            onVerify={handleVerify}
            onToggleSave={handleToggleSave}
            onAddComment={handleAddComment}
            onConfirmResolution={handleConfirmResolution}
            onReopenIssue={handleReopenIssue}
            onFlagReport={handleFlagReport}
            onInspectAgent={handleInspectAgent}
            onReportSimilar={() => navigate('civicsight-create')}
          />
        ) : route === 'agents-directory' || route === 'agent-public-profile' ? (
          <AgentPublicProfile
            mode={route === 'agents-directory' ? 'directory' : 'profile'}
            agents={agents}
            selectedAgentId={selectedAgentId}
            reports={reports}
            currentUser={currentUser}
            supportedAgentIds={supportedAgentIds}
            onSelectAgent={setSelectedAgentId}
            onSupportAgent={handleSupportAgent}
            onNavigate={navigate}
          />
        ) : route === 'agent-dashboard' || route === 'agent-queue' || route === 'agent-report-detail' ? (
          <AgentDashboard
            route={route}
            reports={reports}
            currentUser={currentUser}
            agentProfile={currentAgentProfile}
            selectedReport={selectedReport}
            onSelectReport={setSelectedReport}
            onNavigate={navigate}
            onAgentUpdateReport={handleAgentUpdateReport}
          />
        ) : route === 'admin-dashboard' ||
          route === 'admin-users' ||
          route === 'admin-departments' ||
          route === 'admin-moderation' ||
          route === 'admin-analytics' ? (
          <AdminDashboard
            route={route}
            reports={reports}
            moderationQueue={moderationQueue}
            rewardTransactions={rewardTransactions}
            mapProviderId={mapProviderId}
            onChangeMapProvider={setMapProviderId}
            onResolveModeration={(id, status) =>
              setModerationQueue((prev) => prev.map((m) => (m.id === id ? { ...m, status } : m)))
            }
            onApproveReward={(txId, status) =>
              setRewardTransactions((prev) => prev.map((tx) => (tx.id === txId ? { ...tx, status } : tx)))
            }
            onNavigate={navigate}
          />
        ) : route === 'help' || route === 'privacy' || route === 'terms' || route === 'offline' || route === 'not-found' ? (
          <StaticAndSystemPages
            route={route}
            offlineDrafts={offlineDrafts}
            onRetrySync={() => setSimulatedOffline(false)}
            onNavigate={navigate}
          />
        ) : (
          <CitizenViews
            route={route}
            lang={lang}
            reports={reports}
            agents={agents}
            supportedAgentIds={supportedAgentIds}
            currentUser={currentUser}
            savedIds={savedIds}
            notifications={notifications}
            rewardTransactions={rewardTransactions}
            campaigns={campaigns}
            polls={polls}
            selectedReward={selectedReward}
            onSelectReward={setSelectedReward}
            onSelectAgent={setSelectedAgentId}
            onSupportAgent={handleSupportAgent}
            onNavigate={navigate}
            onSupport={handleSupport}
            onAffected={handleAffected}
            onVerify={handleVerify}
            onToggleSave={handleToggleSave}
            onRedeemReward={handleRedeemReward}
            onMarkAllRead={() => setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))}
            onUpdatePrefs={(prefs) => {
              if (currentUser) setCurrentUser({ ...currentUser, notificationPrefs: prefs });
            }}
            onJoinCampaign={(id) =>
              setCampaigns((prev) =>
                prev.map((c) =>
                  c.id === id
                    ? { ...c, joined: !c.joined, participants: c.joined ? c.participants - 1 : c.participants + 1 }
                    : c
                )
              )
            }
            onVotePoll={(pollId, optionId) =>
              setPolls((prev) =>
                prev.map((p) => {
                  if (p.id !== pollId || p.votedOptionId) return p;
                  return {
                    ...p,
                    votedOptionId: optionId,
                    options: p.options.map((o) => (o.id === optionId ? { ...o, votes: o.votes + 1 } : o)),
                  };
                })
              )
            }
            onConfirmResolution={handleConfirmResolution}
            onReopenIssue={handleReopenIssue}
            mapProviderId={mapProviderId}
            onChangeMapProvider={setMapProviderId}
          />
        )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Desktop Floating CivicSight Report Button (Users Only) */}
      {!isAgent && route !== 'civicsight-create' && (
        <button
          type="button"
          onClick={() => navigate('civicsight-create')}
          className="btn-premium soft-glow hidden lg:inline-flex fixed bottom-6 right-6 z-30 items-center gap-2 rounded-full bg-gradient-to-r from-emerald-700 via-emerald-600 to-teal-600 px-5 py-3.5 text-sm font-semibold text-white shadow-lg"
        >
          <Camera className="w-4 h-4" />
          <span>{t(lang, 'reportProblem')}</span>
        </button>
      )}

      {/* Role-Specific Mobile Bottom Tab Bar */}
      {isAgent ? (
        <nav
          aria-label="Agent mobile navigation"
          className="lg:hidden fixed bottom-0 left-0 right-0 z-40 glass-panel rounded-none border-x-0 border-b-0 grid grid-cols-4 items-center pb-[env(safe-area-inset-bottom)] shadow-[0_-10px_34px_-18px_rgba(2,6,23,0.35)]"
        >
          <button
            type="button"
            onClick={() => navigate('agent-dashboard')}
            className={`flex h-16 flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-colors ${
              route === 'agent-dashboard' || route === 'agent-report-detail'
                ? 'text-blue-700 dark:text-blue-400'
                : 'text-slate-500'
            }`}
          >
            <Home className="w-5 h-5" />
            <span>Home</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('map')}
            className={`flex h-16 flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-colors ${
              route === 'map' ? 'text-blue-700 dark:text-blue-400' : 'text-slate-500'
            }`}
          >
            <MapIcon className="w-5 h-5" />
            <span>Map</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('resolved')}
            className={`flex h-16 flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-colors ${
              route === 'resolved' ? 'text-blue-700 dark:text-blue-400' : 'text-slate-500'
            }`}
          >
            <CheckCircle2 className="w-5 h-5" />
            <span>Resolved</span>
          </button>
          <button
            type="button"
            onClick={() => {
              if (currentUser) setSelectedAgentId(currentUser.id);
              navigate('agent-public-profile');
            }}
            className={`flex h-16 flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-colors ${
              route === 'agent-public-profile' ? 'text-blue-700 dark:text-blue-400' : 'text-slate-500'
            }`}
          >
            <User className="w-5 h-5" />
            <span>Profile</span>
          </button>
        </nav>
      ) : (
        <nav
          aria-label="User mobile navigation"
          className="lg:hidden fixed bottom-0 left-0 right-0 z-40 glass-panel rounded-none border-x-0 border-b-0 pb-[env(safe-area-inset-bottom)] shadow-[0_-10px_34px_-18px_rgba(2,6,23,0.35)]"
        >
          <div className="grid grid-cols-5 items-center">
            <button
              type="button"
              onClick={() => navigate('citizen-home')}
              aria-current={route === 'citizen-home' ? 'page' : undefined}
              className={`flex h-16 flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-colors ${
                route === 'citizen-home' ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Home className="h-5 w-5" />
              <span>{t(lang, 'navHome')}</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('map')}
              aria-current={route === 'map' || route === 'discover' ? 'page' : undefined}
              className={`flex h-16 flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-colors ${
                route === 'map' || route === 'discover' ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <MapIcon className="h-5 w-5" />
              <span>{t(lang, 'navMap')}</span>
            </button>

            {/* Raised primary action — the main "Report a Problem" entry on phones */}
            <button
              type="button"
              onClick={() => navigate('civicsight-create')}
              aria-label="Report a problem"
              className="relative flex h-16 flex-col items-center justify-end pb-2"
            >
              <span className="absolute -top-5 left-1/2 flex h-14 w-14 -translate-x-1/2 items-center justify-center rounded-full bg-gradient-to-br from-emerald-600 to-teal-600 text-white shadow-[0_12px_26px_-8px_rgba(4,120,87,0.9)] ring-4 ring-white/90 transition-transform active:scale-95 dark:ring-[#0b1220]">
                <Camera className="h-6 w-6" />
              </span>
              <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400">Report</span>
            </button>

            <button
              type="button"
              onClick={() => navigate('resolved')}
              aria-current={route === 'resolved' ? 'page' : undefined}
              className={`flex h-16 flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-colors ${
                route === 'resolved' ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <CheckCircle2 className="h-5 w-5" />
              <span>Resolved</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('rewards')}
              aria-current={route === 'rewards' || route === 'reward-detail' ? 'page' : undefined}
              className={`flex h-16 flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-colors ${
                route === 'rewards' || route === 'reward-detail' ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Award className="h-5 w-5" />
              <span>{t(lang, 'navRewards')}</span>
            </button>
          </div>
        </nav>
      )}
    </div>
  );
}
