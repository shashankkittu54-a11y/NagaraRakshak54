import React, { useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  Camera,
  CheckCircle2,
  Flag,
  Heart,
  Lock,
  MessageSquare,
  RotateCcw,
  Share2,
  ShieldCheck,
  Star,
  Users,
} from 'lucide-react';
import { t } from '../i18n/translations';
import { CivicReport, LanguageCode, ModerationItem, UserProfile } from '../types/civic';
import { BeforeAfterSlider } from './BeforeAfterSlider';
import { CivicImage } from './CivicIllustration';
import { SeverityText, StatusLabel } from './StatusMeta';

interface IssueDetailModalProps {
  report: CivicReport;
  lang: LanguageCode;
  currentUser: UserProfile | null;
  isSaved: boolean;
  onBack: () => void;
  onSupport: (id: string) => void;
  onAffected: (id: string) => void;
  onVerify: (id: string) => void;
  onToggleSave: (id: string) => void;
  onAddComment: (id: string, body: string) => void;
  onConfirmResolution: (id: string, rating: number) => void;
  onReopenIssue: (id: string, reason: string) => void;
  onFlagReport: (id: string, reason: ModerationItem['reason']) => void;
  onInspectAgent?: (agentIdOrName: string) => void;
  onReportSimilar?: () => void;
}

export const IssueDetailModal: React.FC<IssueDetailModalProps> = ({
  report,
  lang,
  isSaved,
  onBack,
  onSupport,
  onAffected,
  onVerify,
  onToggleSave,
  onAddComment,
  onConfirmResolution,
  onReopenIssue,
  onFlagReport,
  onInspectAgent,
  onReportSimilar,
}) => {
  const [commentText, setCommentText] = useState('');
  const [shareMsg, setShareMsg] = useState<string | null>(null);
  const [showFlagBox, setShowFlagBox] = useState(false);
  const [flagReason, setFlagReason] = useState<ModerationItem['reason']>('Spam');
  const [flagSubmitted, setFlagSubmitted] = useState(false);
  const [rating, setRating] = useState(5);
  const [reopenReason, setReopenReason] = useState('');
  const [showReopenForm, setShowReopenForm] = useState(false);

  const handleShare = () => {
    const shareText = `${report.complaintId}: ${report.title} (${report.wardName}, Bengaluru)`;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(shareText).catch(() => undefined);
    }
    setShareMsg('Shareable complaint summary copied to clipboard.');
    setTimeout(() => setShareMsg(null), 3000);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 sm:py-8 space-y-6">
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-700 dark:text-slate-300 hover:text-emerald-700 dark:hover:text-emerald-400"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Civic Feed
        </button>
        <span className="font-mono-tabular text-xs font-semibold text-slate-500 dark:text-slate-400">
          {report.complaintId}
        </span>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Left Main Detail Column */}
        <div className="lg:col-span-8 space-y-6">
          <div className="premium-card rounded-2xl border border-slate-200/70 dark:border-white/10 overflow-hidden">
            {report.status === 'Resolved' && report.evidence ? (
              <div className="p-4 border-b border-slate-200 dark:border-neutral-800">
                <BeforeAfterSlider
                  beforeUrl={report.evidence.beforeUrl}
                  afterUrl={report.evidence.afterUrl}
                  category={report.category}
                  title={report.title}
                />
              </div>
            ) : (
              <CivicImage
                src={report.mediaUrl}
                alt={report.title}
                category={report.category}
                title={report.title}
                mediaType={report.mediaType}
                videoDurationSec={report.videoDurationSec}
                className="w-full h-72 sm:h-80 object-cover"
              />
            )}

            <div className="p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-semibold text-emerald-700 dark:text-emerald-400">{report.category}</span>
                  <span>·</span>
                  <span>{report.wardName}</span>
                  <span>·</span>
                  <span className="font-mono-tabular">{report.distanceKm} km away</span>
                </div>
                <div className="flex items-center gap-2">
                  <StatusLabel status={report.status} />
                  <SeverityText severity={report.severity} />
                </div>
              </div>

              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white leading-snug">
                {report.title}
              </h1>
              <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{report.description}</p>

              {report.privacyMaskedLocation && (
                <p className="inline-flex items-center gap-1.5 text-xs text-amber-700 dark:text-amber-400">
                  <Lock className="w-3.5 h-3.5" />
                  <span>Exact residential address hidden to protect citizen privacy.</span>
                </p>
              )}

              {report.duplicateCount > 0 && (
                <div className="rounded-xl border border-slate-200 dark:border-neutral-800 bg-slate-50 dark:bg-neutral-950 p-3 text-xs text-slate-700 dark:text-slate-300">
                  <strong>Duplicate Consolidation:</strong> {report.duplicateCount} nearby citizen report(s) were grouped into this primary ticket to accelerate municipal action.
                </div>
              )}

              {/* Community Action Bar */}
              <div className="pt-4 border-t border-slate-100 dark:border-neutral-800 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onSupport(report.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-neutral-700 px-3 py-2 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-neutral-800 min-h-[40px]"
                >
                  <Heart className="w-3.5 h-3.5 text-rose-600" />
                  <span>{t(lang, 'support')}</span>
                  <span className="font-mono-tabular">({report.supportersCount})</span>
                </button>
                <button
                  type="button"
                  onClick={() => onAffected(report.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-neutral-700 px-3 py-2 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-neutral-800 min-h-[40px]"
                >
                  <Users className="w-3.5 h-3.5 text-blue-600" />
                  <span>{t(lang, 'affectedToo')}</span>
                  <span className="font-mono-tabular">({report.affectedCount})</span>
                </button>
                <button
                  type="button"
                  onClick={() => onVerify(report.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-neutral-700 px-3 py-2 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-neutral-800 min-h-[40px]"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
                  <span>{t(lang, 'verifyReport')}</span>
                  <span className="font-mono-tabular">({report.communityVerifications})</span>
                </button>
                <button
                  type="button"
                  onClick={() => onToggleSave(report.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold min-h-[40px] ${
                    isSaved
                      ? 'border-emerald-700 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                      : 'border-slate-200 dark:border-neutral-700'
                  }`}
                >
                  <Bookmark className="w-3.5 h-3.5" />
                  <span>{isSaved ? 'Saved' : 'Save'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleShare}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-neutral-700 px-3 py-2 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-neutral-800 min-h-[40px]"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>Share</span>
                </button>
                {onReportSimilar && (
                  <button
                    type="button"
                    onClick={onReportSimilar}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300 min-h-[40px]"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>Report Similar Problem</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowFlagBox((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-neutral-700 px-3 py-2 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-red-600 min-h-[40px]"
                >
                  <Flag className="w-3.5 h-3.5" />
                  <span>Report Abuse</span>
                </button>
              </div>

              {shareMsg && <p className="text-xs text-emerald-700 dark:text-emerald-400">{shareMsg}</p>}

              {showFlagBox && (
                <div className="rounded-xl border border-slate-200 dark:border-neutral-800 bg-slate-50 dark:bg-neutral-950 p-4 space-y-3">
                  <p className="text-xs font-bold text-slate-900 dark:text-white">Flag Content for Moderation Review</p>
                  {flagSubmitted ? (
                    <p className="text-xs text-emerald-700 dark:text-emerald-400">
                      Flag logged in Administrator Moderation Center. Thank you for keeping NagaraRakshak safe.
                    </p>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value={flagReason}
                        onChange={(e) => setFlagReason(e.target.value as ModerationItem['reason'])}
                        aria-label="Moderation flag reason"
                        className="rounded-lg border border-slate-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-3 py-1.5 text-xs"
                      >
                        {[
                          'Spam',
                          'Fake report',
                          'Abusive language',
                          'Personal data exposure',
                          'Defamation',
                          'Political campaigning',
                          'Dangerous content',
                          'Duplicate report',
                          'Irrelevant content',
                        ].map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => {
                          onFlagReport(report.id, flagReason);
                          setFlagSubmitted(true);
                        }}
                        className="rounded-lg bg-red-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
                      >
                        Submit Flag
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Citizen Resolution Confirmation / Reopen */}
              {report.status === 'Resolved' && report.evidence && (
                <div className="rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50/60 dark:bg-emerald-950/30 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold text-emerald-900 dark:text-emerald-300">
                        Municipal Completion Evidence · {report.evidence.departmentName}
                      </p>
                      <p className="text-xs text-slate-700 dark:text-slate-300 mt-1">
                        {report.evidence.workCompletedSummary}
                      </p>
                    </div>
                    <div className="text-right text-xs font-mono-tabular">
                      <p className="font-bold text-emerald-800 dark:text-emerald-300">
                        ★ {report.evidence.averageRating.toFixed(1)} / 5.0
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {report.evidence.citizenConfirmedCount} confirmed
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    <div className="inline-flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setRating(star)}
                          aria-label={`Rate ${star} stars`}
                          className="p-1"
                        >
                          <Star
                            className={`w-4 h-4 ${
                              star <= rating ? 'fill-amber-400 text-amber-500' : 'text-slate-300 dark:text-neutral-700'
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => onConfirmResolution(report.id, rating)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{t(lang, 'confirmSolved')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowReopenForm((v) => !v)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 dark:border-rose-800 px-3.5 py-2 text-xs font-semibold text-rose-700 dark:text-rose-400"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>{t(lang, 'reopenIssue')}</span>
                    </button>
                  </div>

                  {showReopenForm && (
                    <div className="pt-2 flex gap-2">
                      <input
                        type="text"
                        value={reopenReason}
                        onChange={(e) => setReopenReason(e.target.value)}
                        placeholder="Describe incomplete work or why issue persists..."
                        className="flex-1 rounded-lg border border-slate-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-3 py-2 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (reopenReason.trim()) {
                            onReopenIssue(report.id, reopenReason);
                            setShowReopenForm(false);
                            setReopenReason('');
                          }
                        }}
                        className="rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white"
                      >
                        Reopen Ticket
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Official Updates & Community Discussion */}
          <div className="premium-card rounded-2xl border border-slate-200/70 dark:border-white/10 p-6 space-y-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-blue-600" />
              <span>Official Updates & Civic Discussion ({report.comments.length})</span>
            </h2>

            <div className="space-y-3">
              {report.comments.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  No updates or comments yet. Add helpful context or follow-up observations below.
                </p>
              ) : (
                report.comments.map((c) => (
                  <div
                    key={c.id}
                    className={`rounded-xl border p-3.5 text-sm ${
                      c.isOfficialUpdate
                        ? 'border-blue-200 dark:border-blue-900 bg-blue-50/60 dark:bg-blue-950/30'
                        : 'border-slate-200 dark:border-neutral-800 bg-slate-50 dark:bg-neutral-950'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900 dark:text-white">{c.authorName}</span>
                        {c.isOfficialUpdate && (
                          <span className="rounded bg-blue-700 px-2 py-0.5 text-[10px] font-semibold text-white">
                            Official Update · {c.departmentBadge}
                          </span>
                        )}
                      </div>
                      <span className="text-slate-500 font-mono-tabular">
                        {new Date(c.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs sm:text-sm text-slate-700 dark:text-slate-300">{c.body}</p>
                  </div>
                ))
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!commentText.trim()) return;
                onAddComment(report.id, commentText.trim());
                setCommentText('');
              }}
              className="flex gap-2 pt-2"
            >
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Add respectful civic update or verification note..."
                className="flex-1 rounded-lg border border-slate-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-3.5 py-2.5 text-sm"
              />
              <button
                type="submit"
                className="rounded-lg bg-emerald-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-800 whitespace-nowrap"
              >
                Post Comment
              </button>
            </form>
          </div>
        </div>

        {/* Right Audit Timeline & Department Metadata */}
        <div className="lg:col-span-4 space-y-6">
          <div className="premium-card rounded-2xl border border-slate-200/70 dark:border-white/10 p-5 space-y-3 text-xs">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Municipal Assignment</h3>
            <div className="flex justify-between">
              <span className="text-slate-500">Department</span>
              <span className="font-semibold text-slate-900 dark:text-white text-right">{report.departmentName}</span>
            </div>
            <div className="flex justify-between items-center gap-2">
              <span className="text-slate-500">Assigned Officer</span>
              {report.assignedAgentName && onInspectAgent ? (
                <button
                  type="button"
                  onClick={() => onInspectAgent(report.assignedAgentId || report.assignedAgentName!)}
                  className="font-semibold text-blue-700 dark:text-blue-400 hover:underline text-right"
                >
                  {report.assignedAgentName}
                </button>
              ) : (
                <span className="font-semibold text-slate-900 dark:text-white">
                  {report.assignedAgentName || 'Pending Assignment'}
                </span>
              )}
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Ward / Zone</span>
              <span className="font-medium text-slate-800 dark:text-slate-200 text-right">
                {report.wardName}
              </span>
            </div>
            {report.estimatedCompletion && (
              <div className="flex justify-between">
                <span className="text-slate-500">Target Completion</span>
                <span className="font-mono-tabular font-semibold text-emerald-700 dark:text-emerald-400">
                  {report.estimatedCompletion}
                </span>
              </div>
            )}
          </div>

          <div className="premium-card rounded-2xl border border-slate-200/70 dark:border-white/10 p-5">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4">Transparent Audit Timeline</h3>
            <ol className="space-y-4">
              {report.auditTimeline.map((entry) => (
                <li key={entry.id} className="relative pl-5 border-l border-slate-200 dark:border-neutral-700">
                  <span className="absolute -left-[5px] top-1 w-2.5 h-2.5 rounded-full bg-emerald-600" />
                  <p className="text-xs font-semibold text-slate-900 dark:text-white">{entry.action}</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {entry.actorName} · {new Date(entry.timestamp).toLocaleString()}
                  </p>
                  {entry.note && <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{entry.note}</p>}
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
};
