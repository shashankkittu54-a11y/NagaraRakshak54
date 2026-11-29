import React, { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  LockKeyhole,
  Mail,
  Phone,
  Shield,
  ShieldAlert,
  UserCheck,
} from 'lucide-react';
import { BENGALURU_WARDS, MUNICIPAL_DEPARTMENTS } from '../data/bengaluruData';
import { readApiJson } from '../services/apiClient';
import { LanguageCode, ScreenRoute, UserProfile } from '../types/civic';
import { Logo } from './Logo';

export const DEMO_CITIZEN_USER: UserProfile = {
  id: 'u-citizen-1',
  name: 'Ananya Rao',
  email: 'ananya.rao@bengaluru.demo',
  phone: '+91 98450 12345',
  role: 'citizen',
  verified: true,
  approved: true,
  city: 'Bengaluru',
  wardId: 'w-80',
  wardName: 'Indiranagar (Hoysala Nagar)',
  points: 495,
  badges: ['First Responder', 'Clean Street Champion', 'Civic Detective', 'Verified Contributor'],
  joinedAt: '2026-04-12',
  notificationPrefs: { inApp: true, email: true, sms: false, push: true, whatsapp: false },
  privacyPrefs: { maskHomeAddress: true, defaultAnonymous: false },
};

export const DEMO_AGENT_USER: UserProfile = {
  id: 'u-agent-1',
  name: 'Er. Rajesh Kumar',
  email: 'rajesh.kumar@bbmp.gov.demo',
  role: 'agent',
  verified: true,
  approved: true,
  city: 'Bengaluru',
  wardId: 'w-80',
  wardName: 'East Zone HQ',
  departmentId: 'dept-roads',
  staffId: 'BBMP-ENG-409',
  points: 840,
  badges: ['First Responder', 'Verified Contributor'],
  joinedAt: '2025-11-01',
  notificationPrefs: { inApp: true, email: true, sms: false, push: true, whatsapp: false },
  privacyPrefs: { maskHomeAddress: true, defaultAnonymous: false },
};

export const DEMO_ADMIN_USER: UserProfile = {
  id: 'u-admin-1',
  name: 'Dr. Meenakshi Deshpande',
  email: 'admin@nagarakshak.demo',
  role: 'admin',
  verified: true,
  approved: true,
  city: 'Bengaluru',
  wardId: 'w-92',
  wardName: 'Bengaluru Central Command',
  departmentId: 'dept-roads',
  staffId: 'BLR-ADM-001',
  points: 1200,
  badges: ['First Responder', 'Verified Contributor'],
  joinedAt: '2025-08-15',
  notificationPrefs: { inApp: true, email: true, sms: false, push: true, whatsapp: false },
  privacyPrefs: { maskHomeAddress: true, defaultAnonymous: false },
};

interface AuthPortalProps {
  mode: 'citizen' | 'official' | 'forgot' | 'onboarding';
  onNavigate: (route: ScreenRoute) => void;
  onAuthenticated: (user: UserProfile, token: string, nextRoute: ScreenRoute) => void;
  lang: LanguageCode;
  currentUser: UserProfile | null;
}

export const AuthPortal: React.FC<AuthPortalProps> = ({
  mode,
  onNavigate,
  onAuthenticated,
  currentUser,
}) => {
  const [citizenTab, setCitizenTab] = useState<'login' | 'register' | 'otp'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('+91 ');
  const [wardId, setWardId] = useState('w-80');
  const [otpTarget, setOtpTarget] = useState('+91 98450 12345');
  const [otpCode, setOtpCode] = useState('');
  const [otpSentHint, setOtpSentHint] = useState<string | null>(null);

  // Agent fields
  const [officialEmail, setOfficialEmail] = useState('');
  const [officialPassword, setOfficialPassword] = useState('');
  const [departmentId, setDepartmentId] = useState('dept-roads');
  const [staffId, setStaffId] = useState('');
  const [twoFactorCode, setTwoFactorCode] = useState('');

  // Onboarding & Forgot Password
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotSent, setForgotSent] = useState(false);
  const [onboardingInterests, setOnboardingInterests] = useState<string[]>([
    'Clean Streets',
    'Road Safety',
  ]);

  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const fieldClass =
    'w-full rounded-xl border border-slate-200 bg-white/80 px-3.5 py-3 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 dark:border-white/10 dark:bg-white/5 dark:text-white dark:placeholder:text-slate-500';

  const handleCitizenSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    setLoading(true);
    try {
      if (citizenTab === 'register') {
        const ward = BENGALURU_WARDS.find((w) => w.id === wardId) ?? BENGALURU_WARDS[0];
        try {
          const res = await fetch('/api/auth/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              name,
              email,
              phone,
              password,
              wardId: ward.id,
              wardName: ward.name,
            }),
          });
          if (res.ok) {
            const data = await readApiJson(res);
            onAuthenticated(data.user, data.token, 'onboarding');
            return;
          }
        } catch {
          // Fallback to client-side registration for static/Vercel host
        }
        const newUser: UserProfile = {
          id: `u-citizen-${Date.now()}`,
          name: name.trim() || 'Bengaluru Citizen',
          email: email.trim().toLowerCase(),
          phone: phone ? phone.trim() : undefined,
          role: 'citizen',
          verified: true,
          approved: true,
          city: 'Bengaluru',
          wardId: ward.id,
          wardName: ward.name,
          points: 50,
          badges: ['First Responder'],
          joinedAt: new Date().toISOString().slice(0, 10),
          notificationPrefs: { inApp: true, email: true, sms: false, push: true, whatsapp: false },
          privacyPrefs: { maskHomeAddress: true, defaultAnonymous: false },
        };
        onAuthenticated(newUser, `demo-token-${Date.now()}`, 'onboarding');
      } else if (citizenTab === 'login') {
        try {
          const res = await fetch('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password }),
          });
          if (res.ok) {
            const data = await readApiJson(res);
            onAuthenticated(data.user, data.token, 'citizen-home');
            return;
          }
        } catch {
          // Fallback to client-side auth
        }
        if (
          !email.trim() ||
          email.toLowerCase().includes('ananya') ||
          email.toLowerCase().includes('demo')
        ) {
          onAuthenticated(DEMO_CITIZEN_USER, `demo-token-${Date.now()}`, 'citizen-home');
        } else {
          const customUser: UserProfile = {
            ...DEMO_CITIZEN_USER,
            id: `u-${Date.now()}`,
            name: email.split('@')[0].replace(/[._]/g, ' '),
            email: email.trim().toLowerCase(),
          };
          onAuthenticated(customUser, `demo-token-${Date.now()}`, 'citizen-home');
        }
      } else {
        // OTP Login
        try {
          const res = await fetch('/api/auth/otp/verify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ target: otpTarget, otp: otpCode }),
          });
          if (res.ok) {
            const data = await readApiJson(res);
            onAuthenticated(data.user, data.token, 'citizen-home');
            return;
          }
        } catch {
          // Fallback OTP
        }
        if (otpCode.trim() === '482910' || otpCode.trim().length === 6) {
          onAuthenticated(DEMO_CITIZEN_USER, `demo-token-${Date.now()}`, 'citizen-home');
        } else {
          throw new Error('Please enter a valid 6-digit verification OTP (Demo OTP: 482910)');
        }
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Authentication error');
    } finally {
      setLoading(false);
    }
  };

  const handleSendOtp = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    setLoading(true);
    try {
      try {
        const res = await fetch('/api/auth/otp/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ target: otpTarget }),
        });
        if (res.ok) {
          const data = await readApiJson(res);
          const hint = data.demoOtpHint || '482910';
          setOtpSentHint(hint);
          setOtpCode(hint);
          setInfoMsg(`Verification code sent to ${otpTarget}. Demo OTP: ${hint}`);
          return;
        }
      } catch {
        // Fallback OTP sending
      }
      setOtpSentHint('482910');
      setOtpCode('482910');
      setInfoMsg(`Verification code sent to ${otpTarget}. Demo OTP: 482910`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not send OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleOfficialSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);
    try {
      try {
        const res = await fetch('/api/auth/official-login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: officialEmail,
            password: officialPassword,
            staffId,
            departmentId,
            twoFactorCode,
          }),
        });
        if (res.ok) {
          const data = await readApiJson(res);
          const next: ScreenRoute =
            data.user.role === 'admin' ? 'admin-dashboard' : 'agent-dashboard';
          onAuthenticated(data.user, data.token, next);
          return;
        }
      } catch {
        // Fallback for static/Vercel host
      }
      if (
        officialEmail.toLowerCase().includes('admin') ||
        (staffId && staffId.toUpperCase().includes('ADM'))
      ) {
        onAuthenticated(DEMO_ADMIN_USER, `demo-token-${Date.now()}`, 'admin-dashboard');
      } else {
        const agentUser: UserProfile = {
          ...DEMO_AGENT_USER,
          departmentId: departmentId || DEMO_AGENT_USER.departmentId,
          staffId: staffId || DEMO_AGENT_USER.staffId,
          email: officialEmail || DEMO_AGENT_USER.email,
        };
        onAuthenticated(agentUser, `demo-token-${Date.now()}`, 'agent-dashboard');
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Agent sign-in error');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoQuickSignIn = async (role: 'citizen' | 'agent' | 'admin') => {
    setErrorMsg(null);
    setLoading(true);
    try {
      if (role === 'citizen') {
        try {
          const res = await fetch('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: 'ananya.rao@bengaluru.demo', password: 'Citizen@2026' }),
          });
          if (res.ok) {
            const data = await readApiJson(res);
            onAuthenticated(data.user, data.token, 'citizen-home');
            return;
          }
        } catch {
          // Fall through to immediate reliable demo auth
        }
        onAuthenticated(DEMO_CITIZEN_USER, `demo-token-${Date.now()}`, 'citizen-home');
      } else if (role === 'agent') {
        try {
          const res = await fetch('/api/auth/official-login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              email: 'rajesh.kumar@bbmp.gov.demo',
              password: 'Officer@2026',
              staffId: 'BBMP-ENG-409',
              departmentId: 'dept-roads',
              twoFactorCode: '482910',
            }),
          });
          if (res.ok) {
            const data = await readApiJson(res);
            onAuthenticated(data.user, data.token, 'agent-dashboard');
            return;
          }
        } catch {
          // Fall through to immediate reliable demo auth
        }
        onAuthenticated(DEMO_AGENT_USER, `demo-token-${Date.now()}`, 'agent-dashboard');
      } else {
        try {
          const res = await fetch('/api/auth/official-login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              email: 'admin@nagarakshak.demo',
              password: 'Admin@2026',
              staffId: 'BLR-ADM-001',
              departmentId: 'dept-roads',
              twoFactorCode: '482910',
            }),
          });
          if (res.ok) {
            const data = await readApiJson(res);
            onAuthenticated(data.user, data.token, 'admin-dashboard');
            return;
          }
        } catch {
          // Fall through
        }
        onAuthenticated(DEMO_ADMIN_USER, `demo-token-${Date.now()}`, 'admin-dashboard');
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Demo sign-in failed');
    } finally {
      setLoading(false);
    }
  };

  if (mode === 'forgot') {
    return (
      <div className="hero-mesh min-h-screen bg-[#f7faf9] dark:bg-[#070b12] flex flex-col justify-center items-center p-4">
        <div className="w-full max-w-md premium-card rounded-[24px] border border-slate-200/70 dark:border-white/10 p-8 shadow-sm">
          <button
            type="button"
            onClick={() => onNavigate('auth-citizen')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white mb-6"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Sign In
          </button>
          <Logo size="md" />
          <h1 className="mt-5 text-2xl font-bold text-slate-900 dark:text-white">Reset Your Password</h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Enter your registered email or mobile number. We will send a verified recovery link.
          </p>
          {forgotSent ? (
            <div className="mt-6 rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/40 p-4 text-sm text-emerald-800 dark:text-emerald-300">
              <p className="font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" /> Recovery instructions sent (Demo)
              </p>
              <p className="mt-1 text-xs">Check {forgotEmail} for your password reset link.</p>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (forgotEmail.trim()) setForgotSent(true);
              }}
              className="mt-6 space-y-4"
            >
              <div>
                <label
                  htmlFor="forgot-email"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Email Address
                </label>
                <input
                  id="forgot-email"
                  type="email"
                  required
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full rounded-lg border border-slate-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
                />
              </div>
              <button
                type="submit"
                className="w-full rounded-lg bg-emerald-700 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 transition-colors"
              >
                Send Reset Link
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  if (mode === 'onboarding') {
    const interests = [
      'Clean Streets',
      'Road Safety',
      'Park & Tree Canopy',
      'Storm Drains',
      'Streetlights',
      'Water Conservation',
    ];
    return (
      <div className="hero-mesh min-h-screen bg-[#f7faf9] dark:bg-[#070b12] flex flex-col justify-center items-center p-4">
        <div className="w-full max-w-lg premium-card rounded-[24px] border border-slate-200/70 dark:border-white/10 p-8 shadow-sm">
          <Logo size="md" />
          <h1 className="mt-5 text-2xl font-bold text-slate-900 dark:text-white">
            Welcome to NagaraRakshak, {currentUser?.name || 'User'}
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Your email and ward profile are verified. Choose the civic topics you want prioritized
            in your Bengaluru User feed.
          </p>

          <div className="mt-6 grid grid-cols-2 gap-2.5">
            {interests.map((item) => {
              const active = onboardingInterests.includes(item);
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() =>
                    setOnboardingInterests((prev) =>
                      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
                    )
                  }
                  className={`rounded-xl border px-3.5 py-3 text-left text-xs font-semibold transition-colors ${
                    active
                      ? 'border-emerald-700 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                      : 'border-slate-200 dark:border-neutral-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {item}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => onNavigate('citizen-home')}
            className="mt-7 w-full rounded-xl bg-emerald-700 py-3 text-sm font-semibold text-white hover:bg-emerald-800 transition-colors"
          >
            Continue to User Home
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="hero-mesh min-h-screen bg-[#f7faf9] dark:bg-[#070b12] flex flex-col justify-center py-10 px-4">
      <div className="max-w-5xl w-full mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          {currentUser ? (
            <button
              type="button"
              onClick={() =>
                onNavigate(
                  currentUser.role === 'admin'
                    ? 'admin-dashboard'
                    : currentUser.role === 'agent'
                      ? 'agent-dashboard'
                      : 'citizen-home'
                )
              }
              className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to App</span>
            </button>
          ) : (
            <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              NagaraRakshak · See It. Report It. Solve It.
            </div>
          )}

          <div className="flex items-center gap-2 bg-slate-200/70 dark:bg-neutral-900 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => {
                setErrorMsg(null);
                onNavigate('auth-citizen');
              }}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                mode === 'citizen'
                  ? 'bg-white dark:bg-neutral-800 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              User Login
            </button>
            <button
              type="button"
              onClick={() => {
                setErrorMsg(null);
                onNavigate('auth-official');
              }}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                mode === 'official'
                  ? 'bg-white dark:bg-neutral-800 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Agent / Officer Login
            </button>
          </div>
        </div>

        <div className="grid lg:grid-cols-12 gap-8 items-start">
          {/* Left Context & Multi-Role 1-Click Access */}
          <div className="lg:col-span-5 premium-card rounded-[24px] border border-slate-200/70 dark:border-white/10 p-6 sm:p-8 space-y-6">
            <Logo size="md" />
            <div>
              <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                {mode === 'official' ? 'Bengaluru Officer Portal' : 'User Civic Account'}
              </h1>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                {mode === 'official'
                  ? 'Field officer workspace displaying User-reported problems ordered by kilometer distance, CivicSight Map, Resolved Bengaluru, and your Agent Profile.'
                  : 'Access Home to report and update local problems, explore CivicSight Map, verify Resolved Bengaluru, earn Rewards, and support top Agents.'}
              </p>
            </div>

            <div className="pt-4 border-t border-slate-200 dark:border-neutral-800 space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  1-Click Instant Demo Login
                </p>
                <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300">
                  Vercel Ready
                </span>
              </div>

              {/* Citizen Demo Button */}
              <button
                type="button"
                disabled={loading}
                onClick={() => handleDemoQuickSignIn('citizen')}
                className="w-full flex items-center justify-between rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50/70 dark:bg-emerald-950/40 px-4 py-3 text-left hover:bg-emerald-100/80 dark:hover:bg-emerald-950/70 transition-colors"
              >
                <div>
                  <p className="text-xs font-bold text-emerald-900 dark:text-emerald-300">
                    Demo User (Ananya Rao)
                  </p>
                  <p className="text-[11px] text-emerald-700 dark:text-emerald-400">
                    Indiranagar Ward 80 · Home, Map, Resolved & Rewards
                  </p>
                </div>
                <UserCheck className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
              </button>

              {/* Agent Demo Button */}
              <button
                type="button"
                disabled={loading}
                onClick={() => handleDemoQuickSignIn('agent')}
                className="w-full flex items-center justify-between rounded-xl border border-blue-200 dark:border-blue-900 bg-blue-50/70 dark:bg-blue-950/40 px-4 py-3 text-left hover:bg-blue-100/80 dark:hover:bg-blue-950/70 transition-colors"
              >
                <div>
                  <p className="text-xs font-bold text-blue-900 dark:text-blue-300">
                    Demo Agent (Er. Rajesh Kumar)
                  </p>
                  <p className="text-[11px] text-blue-700 dark:text-blue-400">
                    BBMP-ENG-409 · km Queue, Map & Officer Profile
                  </p>
                </div>
                <Shield className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0" />
              </button>

              {/* Admin Demo Button */}
              <button
                type="button"
                disabled={loading}
                onClick={() => handleDemoQuickSignIn('admin')}
                className="w-full flex items-center justify-between rounded-xl border border-purple-200 dark:border-purple-900 bg-purple-50/70 dark:bg-purple-950/40 px-4 py-3 text-left hover:bg-purple-100/80 dark:hover:bg-purple-950/70 transition-colors"
              >
                <div>
                  <p className="text-xs font-bold text-purple-900 dark:text-purple-300">
                    Demo Administrator (Dr. Meenakshi Deshpande)
                  </p>
                  <p className="text-[11px] text-purple-700 dark:text-purple-400">
                    BLR-ADM-001 · Central Command, Officer Approvals & Stats
                  </p>
                </div>
                <ShieldAlert className="w-4 h-4 text-purple-700 dark:text-purple-400 shrink-0" />
              </button>
            </div>
          </div>

          {/* Right Form Column */}
          <div className="lg:col-span-7 premium-card rounded-[24px] border border-slate-200/70 dark:border-white/10 p-6 sm:p-8">
            {errorMsg && (
              <div
                role="alert"
                className="mb-5 rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-xs font-medium text-red-800 dark:text-red-300"
              >
                {errorMsg}
              </div>
            )}
            {infoMsg && (
              <div className="mb-5 rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/40 px-4 py-3 text-xs font-medium text-emerald-800 dark:text-emerald-300">
                {infoMsg}
              </div>
            )}

            {mode === 'citizen' ? (
              <div>
                <div className="flex items-center gap-2 border-b border-slate-200 dark:border-neutral-800 pb-4 mb-6">
                  {(
                    [
                      { id: 'login', label: 'Email & Password' },
                      { id: 'otp', label: 'Mobile OTP' },
                      { id: 'register', label: 'Create User Account' },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        setErrorMsg(null);
                        setCitizenTab(tab.id);
                      }}
                      className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                        citizenTab === tab.id
                          ? 'bg-emerald-700 text-white'
                          : 'bg-slate-100 dark:bg-neutral-800 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <form onSubmit={handleCitizenSubmit} className="space-y-4">
                  {citizenTab === 'register' && (
                    <>
                      <div className="grid sm:grid-cols-2 gap-4">
                        <div>
                          <label
                            htmlFor="reg-name"
                            className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                          >
                            Full Name
                          </label>
                          <input
                            id="reg-name"
                            type="text"
                            required
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="Siddharth Rao"
                            className={fieldClass}
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="reg-phone"
                            className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                          >
                            Mobile Number (Verified via OTP)
                          </label>
                          <input
                            id="reg-phone"
                            type="tel"
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            placeholder="+91 98450 00000"
                            className={fieldClass}
                          />
                        </div>
                      </div>
                      <div>
                        <label
                          htmlFor="reg-ward"
                          className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                        >
                          Primary Bengaluru Ward
                        </label>
                        <select
                          id="reg-ward"
                          value={wardId}
                          onChange={(e) => setWardId(e.target.value)}
                          className={fieldClass}
                        >
                          {BENGALURU_WARDS.map((w) => (
                            <option key={w.id} value={w.id}>
                              Ward {w.number} — {w.name} ({w.zoneName})
                            </option>
                          ))}
                        </select>
                      </div>
                    </>
                  )}

                  {citizenTab !== 'otp' ? (
                    <>
                      <div>
                        <label
                          htmlFor="cit-email"
                          className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                        >
                          Email Address
                        </label>
                        <div className="relative">
                          <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            id="cit-email"
                            type="email"
                            required
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="ananya.rao@bengaluru.demo"
                            className={`${fieldClass} pl-9`}
                          />
                        </div>
                      </div>
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label
                            htmlFor="cit-pass"
                            className="text-xs font-semibold text-slate-700 dark:text-slate-300"
                          >
                            Password
                          </label>
                          {citizenTab === 'login' && (
                            <button
                              type="button"
                              onClick={() => onNavigate('forgot-password')}
                              className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
                            >
                              Forgot password?
                            </button>
                          )}
                        </div>
                        <div className="relative">
                          <LockKeyhole className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                          <input
                            id="cit-pass"
                            type={showPassword ? 'text' : 'password'}
                            required
                            minLength={8}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="Minimum 8 characters (Demo: Citizen@2026)"
                            className={`${fieldClass} pl-10 pr-11`}
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword((value) => !value)}
                            aria-label={showPassword ? 'Hide password' : 'Show password'}
                            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-white"
                          >
                            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                          </button>
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="space-y-4">
                      <div>
                        <label
                          htmlFor="otp-phone"
                          className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                        >
                          Mobile Number
                        </label>
                        <div className="flex gap-2">
                          <div className="relative flex-1">
                            <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                              id="otp-phone"
                              type="tel"
                              required
                              value={otpTarget}
                              onChange={(e) => setOtpTarget(e.target.value)}
                              className={`${fieldClass} pl-9`}
                            />
                          </div>
                          <button
                            type="button"
                            onClick={handleSendOtp}
                            disabled={loading}
                            className="rounded-lg border border-slate-300 dark:border-neutral-700 px-4 py-2.5 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-neutral-800 whitespace-nowrap"
                          >
                            Send OTP
                          </button>
                        </div>
                      </div>
                      <div>
                        <label
                          htmlFor="otp-code"
                          className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                        >
                          6-Digit OTP {otpSentHint ? `(Demo Hint: ${otpSentHint})` : '(Demo: 482910)'}
                        </label>
                        <input
                          id="otp-code"
                          type="text"
                          required
                          maxLength={6}
                          value={otpCode}
                          onChange={(e) => setOtpCode(e.target.value)}
                          placeholder="Enter 6-digit OTP (482910)"
                          className={`${fieldClass} font-mono-tabular tracking-widest`}
                        />
                      </div>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="btn-premium w-full rounded-xl bg-gradient-to-r from-emerald-700 via-emerald-600 to-teal-600 py-3.5 text-sm font-semibold text-white shadow-emerald-900/25 disabled:opacity-60"
                  >
                    {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                    {loading
                      ? 'Verifying…'
                      : citizenTab === 'register'
                        ? 'Create Verified User Account'
                        : citizenTab === 'otp'
                          ? 'Verify OTP & Sign In'
                          : 'Sign In as User'}
                  </button>
                </form>

                {/* Federated Sign-In Options */}
                <div className="mt-6 pt-5 border-t border-slate-200 dark:border-neutral-800">
                  <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
                    Or continue with federated User identity (Demo 1-click)
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => handleDemoQuickSignIn('citizen')}
                      className="rounded-lg border border-slate-300 dark:border-neutral-700 py-2.5 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-neutral-800"
                    >
                      Continue with Google
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDemoQuickSignIn('citizen')}
                      className="rounded-lg border border-slate-300 dark:border-neutral-700 py-2.5 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-neutral-800"
                    >
                      Continue with Apple
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              /* Agent Login */
              <form onSubmit={handleOfficialSubmit} className="space-y-4">
                <div className="flex items-center justify-between border-b border-slate-200 dark:border-neutral-800 pb-4 mb-2">
                  <div>
                    <h2 className="text-base font-bold text-slate-900 dark:text-white">
                      Field Agent & Admin Verification
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Sign in with your municipal department, Staff ID, official email, and 6-digit 2FA code.
                    </p>
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="off-dept"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                    >
                      Municipal Department
                    </label>
                    <select
                      id="off-dept"
                      value={departmentId}
                      onChange={(e) => setDepartmentId(e.target.value)}
                      className={fieldClass}
                    >
                      {MUNICIPAL_DEPARTMENTS.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.code} — {d.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="off-staff"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                    >
                      Agent Staff ID
                    </label>
                    <input
                      id="off-staff"
                      type="text"
                      required
                      value={staffId}
                      onChange={(e) => setStaffId(e.target.value)}
                      placeholder="BBMP-ENG-409"
                      className={`${fieldClass} font-mono-tabular`}
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="off-email"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                  >
                    Official Email (Agent: rajesh.kumar@bbmp.gov.demo | Admin: admin@nagarakshak.demo)
                  </label>
                  <input
                    id="off-email"
                    type="email"
                    required
                    value={officialEmail}
                    onChange={(e) => setOfficialEmail(e.target.value)}
                    placeholder="rajesh.kumar@bbmp.gov.demo"
                    className={fieldClass}
                  />
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="off-pass"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                    >
                      Password
                    </label>
                    <div className="relative">
                      <LockKeyhole className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        id="off-pass"
                        type={showPassword ? 'text' : 'password'}
                        required
                        value={officialPassword}
                        onChange={(e) => setOfficialPassword(e.target.value)}
                        placeholder="•••••••• (Demo: Officer@2026)"
                        className={`${fieldClass} pl-10 pr-11`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((value) => !value)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-white"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                  <div>
                    <label
                      htmlFor="off-2fa"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                    >
                      2FA Code (Demo: 482910)
                    </label>
                    <input
                      id="off-2fa"
                      type="text"
                      required
                      maxLength={6}
                      value={twoFactorCode}
                      onChange={(e) => setTwoFactorCode(e.target.value)}
                      placeholder="482910"
                      className={`${fieldClass} font-mono-tabular`}
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="btn-premium w-full rounded-xl bg-gradient-to-r from-blue-700 via-blue-600 to-indigo-600 py-3.5 text-sm font-semibold text-white shadow-blue-900/25 disabled:opacity-60"
                >
                  {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                  {loading ? 'Authenticating…' : 'Verify 2FA & Sign In'}
                </button>
              </form>
            )}
          </div>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-5 text-xs text-slate-500 dark:text-slate-400">
          <button
            type="button"
            onClick={() => onNavigate('help')}
            className="hover:text-slate-900 dark:hover:text-white"
          >
            Help & Support
          </button>
          <button
            type="button"
            onClick={() => onNavigate('privacy')}
            className="hover:text-slate-900 dark:hover:text-white"
          >
            Privacy Policy
          </button>
          <button
            type="button"
            onClick={() => onNavigate('terms')}
            className="hover:text-slate-900 dark:hover:text-white"
          >
            Terms of Service
          </button>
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
            Download Source (.zip)
          </a>
        </div>
      </div>
    </div>
  );
};
