import React, { useState } from 'react';
import { ArrowLeft, HelpCircle, Shield, WifiOff } from 'lucide-react';
import { ScreenRoute } from '../types/civic';

interface StaticPageProps {
  route: 'help' | 'privacy' | 'terms' | 'offline' | 'not-found';
  offlineDrafts: string[];
  onRetrySync: () => void;
  onNavigate: (route: ScreenRoute) => void;
}

export const StaticAndSystemPages: React.FC<StaticPageProps> = ({
  route,
  offlineDrafts,
  onRetrySync,
  onNavigate,
}) => {
  const [supportSubject, setSupportSubject] = useState('');
  const [supportSent, setSupportSent] = useState(false);

  if (route === 'offline') {
    return (
      <div className="max-w-xl mx-auto px-4 py-14 text-center space-y-5">
        <div className="w-16 h-16 rounded-2xl bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 flex items-center justify-center mx-auto">
          <WifiOff className="w-8 h-8" />
        </div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">You Are Currently Offline</h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          NagaraRakshak caches your Bengaluru ward feed and stores new CivicSight drafts securely until connectivity returns.
        </p>
        {offlineDrafts.length > 0 && (
          <div className="rounded-xl border border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 text-left text-xs space-y-1.5">
            <p className="font-bold">Queued Drafts ({offlineDrafts.length})</p>
            {offlineDrafts.map((d, i) => (
              <p key={i} className="text-slate-600 dark:text-slate-400">
                • {d}
              </p>
            ))}
          </div>
        )}
        <button
          type="button"
          onClick={onRetrySync}
          className="rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800"
        >
          Retry Connection & Sync
        </button>
      </div>
    );
  }

  if (route === 'not-found') {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <p className="font-mono-tabular text-4xl font-extrabold text-emerald-700 dark:text-emerald-400">404</p>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Page Not Found</h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          The civic report or page you requested could not be found in this Bengaluru workspace.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('landing')}
          className="rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white"
        >
          Return to NagaraRakshak Home
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
      <button
        type="button"
        onClick={() => onNavigate('landing')}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:underline"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Back to Home
      </button>

      {route === 'help' && (
        <div className="premium-card rounded-2xl border border-slate-200/70 dark:border-white/10 p-6 sm:p-8 space-y-6">
          <div className="flex items-center gap-2.5">
            <HelpCircle className="w-6 h-6 text-emerald-700" />
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Help & Civic Support</h1>
          </div>
          <div className="space-y-4 text-sm text-slate-700 dark:text-slate-300">
            <div>
              <h2 className="font-bold text-slate-900 dark:text-white">How do I track my complaint ID?</h2>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                Every submission generates an ID like <span className="font-mono-tabular">BRU-CIV-2026-000123</span>. Search it anytime under Discover or Profile.
              </p>
            </div>
            <div>
              <h2 className="font-bold text-slate-900 dark:text-white">What if a municipal repair is incomplete?</h2>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                Open the resolved ticket in Resolved Bengaluru and click “Dispute / Reopen” with a note or follow-up photo.
              </p>
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (supportSubject.trim()) setSupportSent(true);
            }}
            className="pt-4 border-t border-slate-200 dark:border-neutral-800 space-y-3"
          >
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">Contact Civic Support Desk</h2>
            {supportSent ? (
              <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                Support inquiry logged. Our Bengaluru helpdesk responds within 24 hours.
              </p>
            ) : (
              <>
                <input
                  type="text"
                  required
                  value={supportSubject}
                  onChange={(e) => setSupportSubject(e.target.value)}
                  placeholder="Describe your issue or accessibility request..."
                  className="w-full rounded-lg border border-slate-300 dark:border-neutral-700 bg-slate-50 dark:bg-neutral-950 px-3.5 py-2.5 text-sm"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white"
                >
                  Submit Help Ticket
                </button>
              </>
            )}
          </form>
        </div>
      )}

      {route === 'privacy' && (
        <div className="premium-card rounded-2xl border border-slate-200/70 dark:border-white/10 p-6 sm:p-8 space-y-4">
          <div className="flex items-center gap-2.5">
            <Shield className="w-6 h-6 text-emerald-700" />
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Privacy Policy & Location Protection</h1>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            NagaraRakshak never exposes citizen phone numbers, email addresses, or private home addresses publicly. Reports filed near private residences can mask exact coordinates to an approximate ward radius while retaining verified routing metadata for authorized municipal officers.
          </p>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Citizens can export their personal report archive or submit an account erasure request directly from Profile settings at any time.
          </p>
        </div>
      )}

      {route === 'terms' && (
        <div className="premium-card rounded-2xl border border-slate-200/70 dark:border-white/10 p-6 sm:p-8 space-y-4">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Terms of Service</h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            CivicSight reports must document genuine public infrastructure, sanitation, utility, or safety issues in good faith. Harassment, defamation, political campaigning, personal data exposure, or fabricated submissions are moderated and may lead to account suspension.
          </p>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Impact Rewards points and badges recognize verified civic engagement. Any monetary or partner benefit is subject to official municipal policy, eligibility, verification, budget availability, and administrative approval.
          </p>
        </div>
      )}
    </div>
  );
};
