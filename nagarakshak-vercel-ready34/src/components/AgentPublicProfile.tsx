import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  ClipboardCheck,
  Heart,
  MapPin,
  ShieldCheck,
  Star,
  Target,
  Users,
} from 'lucide-react';
import { AgentAccount, CivicReport, ScreenRoute, UserProfile } from '../types/civic';
import { StatusLabel } from './StatusMeta';

interface AgentPublicProfileProps {
  mode: 'directory' | 'profile';
  agents: AgentAccount[];
  selectedAgentId: string;
  reports: CivicReport[];
  currentUser: UserProfile | null;
  supportedAgentIds: string[];
  onSelectAgent: (agentId: string) => void;
  onSupportAgent: (agentId: string) => void;
  onNavigate: (route: ScreenRoute, report?: CivicReport) => void;
}

export const AgentPublicProfile: React.FC<AgentPublicProfileProps> = ({
  mode,
  agents,
  selectedAgentId,
  reports,
  currentUser,
  supportedAgentIds,
  onSelectAgent,
  onSupportAgent,
  onNavigate,
}) => {
  const [zoneFilter, setZoneFilter] = useState('all');

  const sortedAgents = useMemo(() => {
    return [...agents]
      .filter((a) => zoneFilter === 'all' || a.zoneName.toLowerCase().includes(zoneFilter.toLowerCase()))
      .sort((a, b) => b.points - a.points || b.solvedCount - a.solvedCount);
  }, [agents, zoneFilter]);

  const activeAgent = useMemo(() => {
    if (currentUser?.role === 'agent' && mode === 'profile') {
      return agents.find((a) => a.id === currentUser.id) ?? agents[0];
    }
    return agents.find((a) => a.id === selectedAgentId) ?? agents[0];
  }, [agents, currentUser, mode, selectedAgentId]);

  if (mode === 'directory') {
    return (
      <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-blue-700 dark:text-blue-400">
              Verified Field Officers · Bengaluru
            </p>
            <h1 className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
              Agent Accounts & Solved Track Record
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
              Inspect municipal agents by points, star rating, and accuracy. Open any agent profile to verify the problems they updated or solved and show your support.
            </p>
          </div>
          <select
            value={zoneFilter}
            onChange={(e) => setZoneFilter(e.target.value)}
            aria-label="Filter agents by zone"
            className="rounded-lg border border-slate-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-3 py-2 text-xs font-medium"
          >
            <option value="all">All Bengaluru Zones</option>
            <option value="East">East Zone</option>
            <option value="South">South Zone</option>
            <option value="Yelahanka">Yelahanka Zone</option>
            <option value="Bommanahalli">Bommanahalli Zone</option>
          </select>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {sortedAgents.map((agent, idx) => {
            const isSupported = supportedAgentIds.includes(agent.id);
            return (
              <article
                key={agent.id}
                className="premium-card rounded-2xl border border-slate-200/70 dark:border-white/10 p-6 flex flex-col justify-between space-y-5"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-medium text-slate-500 dark:text-slate-400 font-mono-tabular">
                        #{idx + 1} · {agent.staffId}
                      </p>
                      <h2 className="mt-0.5 text-lg font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                        <span>{agent.name}</span>
                        {agent.verified && (
                          <ShieldCheck className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" aria-label="Verified officer" />
                        )}
                      </h2>
                      <p className="text-xs text-blue-700 dark:text-blue-400 font-medium">
                        {agent.departmentName}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-bold text-amber-600 dark:text-amber-400 font-mono-tabular flex items-center justify-end gap-1">
                        <Star className="w-4 h-4 fill-amber-400 text-amber-500" />
                        <span>{agent.stars.toFixed(1)}</span>
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono-tabular">
                        {agent.accuracyPercent}% accuracy
                      </p>
                    </div>
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{agent.bio}</p>

                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 dark:border-neutral-800 text-center">
                    <div>
                      <p className="text-base font-extrabold text-slate-900 dark:text-white font-mono-tabular">
                        {agent.points}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">Points</p>
                    </div>
                    <div>
                      <p className="text-base font-extrabold text-emerald-700 dark:text-emerald-400 font-mono-tabular">
                        {agent.solvedCount}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">Solved</p>
                    </div>
                    <div>
                      <p className="text-base font-extrabold text-rose-600 dark:text-rose-400 font-mono-tabular">
                        {agent.supportersCount}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">Supporters</p>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      onSelectAgent(agent.id);
                      onNavigate('agent-public-profile');
                    }}
                    className="flex-1 rounded-xl bg-blue-700 px-3.5 py-2.5 text-xs font-semibold text-white hover:bg-blue-800 transition-colors whitespace-nowrap"
                  >
                    Inspect Solved Work
                  </button>
                  {currentUser?.role !== 'agent' && (
                    <button
                      type="button"
                      onClick={() => onSupportAgent(agent.id)}
                      className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                        isSupported
                          ? 'border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300'
                          : 'border-slate-300 dark:border-neutral-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-neutral-800'
                      }`}
                    >
                      <Heart className={`w-3.5 h-3.5 ${isSupported ? 'fill-rose-600 text-rose-600' : 'text-rose-600'}`} />
                      <span>{isSupported ? 'Supported' : 'Support'}</span>
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    );
  }

  // Detail / Self Agent Profile View
  const isSelfAgent = currentUser?.role === 'agent' && currentUser.id === activeAgent.id;
  const isSupported = supportedAgentIds.includes(activeAgent.id);

  const solvedAndAssignedReports = reports.filter(
    (r) =>
      r.assignedAgentId === activeAgent.id ||
      r.assignedAgentName === activeAgent.name ||
      r.evidence?.officerName === activeAgent.name
  );

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 space-y-6">
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => onNavigate(currentUser?.role === 'agent' ? 'agent-dashboard' : 'agents-directory')}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-700 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-400"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{currentUser?.role === 'agent' ? 'Back to Agent Home' : 'All Agent Accounts'}</span>
        </button>
        <span className="font-mono-tabular text-xs font-semibold text-slate-500 dark:text-slate-400">
          {activeAgent.staffId}
        </span>
      </div>

      {/* Agent Profile Header Card */}
      <section className="premium-card rounded-2xl border border-slate-200/70 dark:border-white/10 p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-blue-700 dark:text-blue-400 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4" />
              <span>{isSelfAgent ? 'My Official Agent Account' : 'Verified Bengaluru Municipal Agent'}</span>
            </p>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{activeAgent.name}</h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {activeAgent.departmentName} · <MapPin className="w-3.5 h-3.5 inline -mt-0.5" /> {activeAgent.zoneName}
            </p>
            <p className="text-sm text-slate-700 dark:text-slate-300 max-w-2xl pt-1">{activeAgent.bio}</p>
          </div>

          {currentUser?.role !== 'agent' ? (
            <button
              type="button"
              onClick={() => onSupportAgent(activeAgent.id)}
              className={`inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 min-h-[44px] ${
                isSupported
                  ? 'bg-rose-600 text-white hover:bg-rose-700'
                  : 'bg-emerald-700 text-white hover:bg-emerald-800'
              }`}
            >
              <Heart className={`w-4 h-4 ${isSupported ? 'fill-white' : ''}`} />
              <span>{isSupported ? `Supported (${activeAgent.supportersCount})` : `Support Agent (${activeAgent.supportersCount})`}</span>
            </button>
          ) : (
            <div className="rounded-xl border border-slate-200 dark:border-neutral-800 bg-slate-50 dark:bg-neutral-950 px-4 py-3 text-right shrink-0">
              <p className="text-xs text-slate-500 dark:text-slate-400">Users Supporting You</p>
              <p className="text-xl font-extrabold font-mono-tabular text-rose-600 dark:text-rose-400 flex items-center justify-end gap-1.5 mt-0.5">
                <Users className="w-4 h-4" />
                <span>{activeAgent.supportersCount}</span>
              </p>
            </div>
          )}
        </div>

        {/* Agent Merit Metrics (Points, Stars, Accuracy, Solved) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-5 border-t border-slate-200 dark:border-neutral-800">
          <div className="rounded-xl border border-slate-200 dark:border-neutral-800 bg-slate-50 dark:bg-neutral-950 p-4">
            <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
              <span>Field Points</span>
            </p>
            <p className="mt-1 text-2xl font-extrabold font-mono-tabular text-slate-900 dark:text-white">
              {activeAgent.points}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-neutral-800 bg-slate-50 dark:bg-neutral-950 p-4">
            <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-400" />
              <span>Agent Star Rating</span>
            </p>
            <p className="mt-1 text-2xl font-extrabold font-mono-tabular text-amber-600 dark:text-amber-400">
              {activeAgent.stars.toFixed(1)} / 5.0
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-neutral-800 bg-slate-50 dark:bg-neutral-950 p-4">
            <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <Target className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Resolution Accuracy</span>
            </p>
            <p className="mt-1 text-2xl font-extrabold font-mono-tabular text-emerald-700 dark:text-emerald-400">
              {activeAgent.accuracyPercent}%
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-neutral-800 bg-slate-50 dark:bg-neutral-950 p-4">
            <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Problems Solved</span>
            </p>
            <p className="mt-1 text-2xl font-extrabold font-mono-tabular text-slate-900 dark:text-white">
              {activeAgent.solvedCount}
            </p>
          </div>
        </div>
      </section>

      {/* Solved Problems & Verified Profile Updates Log */}
      <section className="premium-card rounded-2xl border border-slate-200/70 dark:border-white/10 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-neutral-800 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <ClipboardCheck className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
              <span>Problems Solved & Field Updates ({activeAgent.recentUpdates.length})</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Every update or completed repair published by this agent is visible to Users for transparency and community support.
            </p>
          </div>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-neutral-800">
          {activeAgent.recentUpdates.map((upd) => {
            const matchedReport = reports.find((r) => r.id === upd.reportId);
            return (
              <div key={upd.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-mono-tabular font-semibold text-slate-800 dark:text-slate-200">
                      {upd.complaintId}
                    </span>
                    <span>·</span>
                    <span>{upd.wardName}</span>
                    <span>·</span>
                    <span className="font-mono-tabular">{upd.updatedAt}</span>
                    <span>·</span>
                    <span
                      className={`font-semibold ${
                        upd.resolved ? 'text-emerald-700 dark:text-emerald-400' : 'text-blue-700 dark:text-blue-400'
                      }`}
                    >
                      {upd.resolved ? 'Problem Solved' : 'Field Update'}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">{upd.title}</h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400">{upd.summary}</p>
                </div>

                {matchedReport && (
                  <button
                    type="button"
                    onClick={() =>
                      onNavigate(
                        currentUser?.role === 'agent' ? 'agent-report-detail' : 'issue-detail',
                        matchedReport
                      )
                    }
                    className="rounded-lg border border-slate-300 dark:border-neutral-700 px-3.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-neutral-800 whitespace-nowrap shrink-0"
                  >
                    Inspect Ticket
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Active Assigned Tickets Overview */}
      {solvedAndAssignedReports.length > 0 && (
        <section className="premium-card rounded-2xl border border-slate-200/70 dark:border-white/10 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 dark:border-neutral-800">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Assigned & Resolved Bengaluru Tickets ({solvedAndAssignedReports.length})
            </h2>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-neutral-800">
            {solvedAndAssignedReports.map((r) => (
              <div
                key={r.id}
                className="px-6 py-4 flex flex-wrap items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-neutral-800/40"
              >
                <div className="min-w-0">
                  <p className="text-xs font-mono-tabular text-slate-500 dark:text-slate-400">
                    {r.complaintId} · {r.wardName} · {r.distanceKm} km
                  </p>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">{r.title}</p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <StatusLabel status={r.status} />
                  <button
                    type="button"
                    onClick={() =>
                      onNavigate(currentUser?.role === 'agent' ? 'agent-report-detail' : 'issue-detail', r)
                    }
                    className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
                  >
                    Open
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
