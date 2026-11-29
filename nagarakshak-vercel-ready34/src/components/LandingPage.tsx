import React, { lazy, Suspense, useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Award,
  Camera,
  CheckCircle2,
  ChevronDown,
  Eye,
  Globe,
  Layers3,
  MapPin,
  Moon,
  Navigation2,
  Route,
  Shield,
  Sparkles,
  Sun,
  Users,
} from 'lucide-react';
import { motion, useInView, useMotionValueEvent, useReducedMotion, useScroll, useTransform } from 'motion/react';
import {
  HERO_CITY_IMAGE,
  PLATFORM_DEMO_STATS,
  SAMPLE_TESTIMONIALS,
} from '../data/bengaluruData';
import { LANGUAGES, t } from '../i18n/translations';
import { CivicReport, LanguageCode, ScreenRoute } from '../types/civic';
import { Logo } from './Logo';
import { PWAInstallButton } from './PWAInstallButton';
import {
  CountUp,
  PremiumButton,
  Reveal,
  SectionHeading,
  Stagger,
  StaggerItem,
} from './ui/Premium';
import { LazyBengaluruMap } from './ui/LazyBengaluruMap';

const CivicCityScene = lazy(() => import('./three/CivicCityScene'));

interface LandingPageProps {
  reports: CivicReport[];
  lang: LanguageCode;
  onChangeLang: (lang: LanguageCode) => void;
  darkMode: boolean;
  onToggleDark: () => void;
  onNavigate: (route: ScreenRoute, report?: CivicReport) => void;
}

function useWebGLSupport() {
  const [supported, setSupported] = useState<boolean | null>(null);
  useEffect(() => {
    try {
      const canvas = document.createElement('canvas');
      setSupported(Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl')));
    } catch {
      setSupported(false);
    }
  }, []);
  return supported;
}

const HOW_STEPS = [
  {
    icon: MapPin,
    title: '01. Spot a problem',
    desc: 'Notice a pothole, blocked drain, broken streetlight, or illegal dumping anywhere in Bengaluru.',
  },
  {
    icon: Camera,
    title: '02. Upload photo or video',
    desc: 'Capture directly via CivicSight camera or attach media with built-in AI quality & category assist.',
  },
  {
    icon: Navigation2,
    title: '03. Add location & details',
    desc: 'Pin exact GPS coordinates or choose your BBMP ward, severity, and privacy mask if residential.',
  },
  {
    icon: Shield,
    title: '04. Municipal teams take action',
    desc: 'Verified reports route to the responsible department (BBMP, BESCOM, BWSSB, or BTP).',
  },
  {
    icon: Route,
    title: '05. Track the solution',
    desc: 'Follow public officer updates, estimated completion dates, and before-and-after photo evidence.',
  },
  {
    icon: Award,
    title: '06. Confirm & earn Impact Rewards',
    desc: 'Confirm completed work to close the ticket and earn points, badges, or eligible civic perks.',
  },
];

const WHY_POINTS = [
  'Transparent complaint tracking with full status audit history',
  'Location-based reporting across all Bengaluru wards & zones',
  'Faster municipal response with automatic department routing',
  'Community verification & duplicate grouping to reduce backlog',
  'Policy-governed Impact Rewards for verified civic contributions',
  'Data-driven hotspot heatmaps for citywide infrastructure planning',
];

export const LandingPage: React.FC<LandingPageProps> = ({
  reports,
  lang,
  onChangeLang,
  darkMode,
  onToggleDark,
  onNavigate,
}) => {
  const reduce = useReducedMotion();
  const webgl = useWebGLSupport();
  const { scrollY } = useScroll();
  const [scrolled, setScrolled] = useState(false);
  const heroVisualRef = useRef<HTMLDivElement | null>(null);
  const heroVisible = useInView(heroVisualRef, { once: false, amount: 0.2 });
  const heroY = useTransform(scrollY, [0, 700], [0, reduce ? 0 : 34]);
  const skylineY = useTransform(scrollY, [0, 600], [0, reduce ? 0 : 18]);

  useMotionValueEvent(scrollY, 'change', (latest) => setScrolled(latest > 24));

  const renderScene = webgl === true && heroVisible;

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#f7faf9] text-slate-900 dark:bg-[#070b12] dark:text-slate-100">
      {/* ── Transforming sticky nav ───────────────────────────── */}
      <motion.header
        initial={false}
        animate={{
          boxShadow: scrolled ? '0 14px 34px -24px rgba(8,47,73,.55)' : '0 0 0 rgba(0,0,0,0)',
          backgroundColor: scrolled
            ? darkMode
              ? 'rgba(7, 11, 18, 0.88)'
              : 'rgba(255, 255, 255, 0.88)'
            : darkMode
              ? 'rgba(7, 11, 18, 0.62)'
              : 'rgba(255, 255, 255, 0.62)',
        }}
        transition={{ duration: 0.35 }}
        className="sticky top-0 z-40 border-b border-slate-200/70 backdrop-blur-2xl dark:border-white/10"
      >
        <div className="mx-auto flex h-[68px] max-w-7xl items-center justify-between gap-6 px-4 sm:px-6">
          <a
            href="#top"
            onClick={(event) => {
              event.preventDefault();
              window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
            }}
            className="shrink-0"
            aria-label="NagaraRakshak home"
          >
            <Logo size="md" />
          </a>

          <nav aria-label="Primary navigation" className="hidden items-center gap-1 rounded-full border border-slate-200/70 bg-white/50 p-1 text-sm font-medium text-slate-600 md:flex dark:border-white/10 dark:bg-white/5 dark:text-slate-300">
            {[
              { href: '#how-it-works', label: t(lang, 'howItWorks') },
              { href: '#pillars', label: t(lang, 'civicSight') },
              { href: '#live-map', label: t(lang, 'resolvedBengaluru') },
              { href: '#testimonials', label: t(lang, 'impactRewards') },
            ].map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="nav-pill rounded-full px-4 py-2 hover:bg-emerald-50 hover:text-emerald-800 dark:hover:bg-emerald-900/30 dark:hover:text-emerald-300"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={onToggleDark}
              aria-label={`${darkMode ? 'Switch to light' : 'Switch to dark'} mode`}
              className="hidden h-10 w-10 items-center justify-center rounded-xl border border-slate-200/80 bg-white/70 text-slate-600 transition hover:scale-105 hover:bg-white sm:flex dark:border-white/10 dark:bg-white/5 dark:text-slate-300"
            >
              {darkMode ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
            </button>
            <PremiumButton
              onClick={() => onNavigate('civicsight-create')}
              className="min-h-[42px] px-4 py-2 text-xs"
              icon={<Camera className="h-4 w-4" />}
            >
              {t(lang, 'reportProblem')}
            </PremiumButton>
          </div>
        </div>
      </motion.header>

      {/* ── Hero ─────────────────────────────────────────────── */}
      <section id="top" className="hero-mesh relative overflow-hidden border-b border-slate-200/70 dark:border-white/5">
        <motion.div style={{ y: skylineY }} className="grid-overlay pointer-events-none absolute inset-0" aria-hidden="true" />
        <div className="pointer-events-none absolute -left-40 top-10 h-80 w-80 rounded-full bg-emerald-300/20 blur-3xl dark:bg-emerald-500/10" />
        <div className="pointer-events-none absolute -right-32 bottom-0 h-96 w-96 rounded-full bg-sky-300/20 blur-3xl dark:bg-sky-500/10" />

        <div className="relative mx-auto max-w-7xl px-4 pb-12 pt-14 sm:px-6 lg:pb-20 lg:pt-20">
          <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-14">
            <div className="lg:col-span-6">
              <Reveal>
                <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200/80 bg-emerald-50/80 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-emerald-800 backdrop-blur dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-300">
                  <Sparkles className="h-3.5 w-3.5" />
                  Bengaluru Civic Intelligence · {t(lang, 'tagline')}
                </div>
              </Reveal>

              <Reveal delay={0.08}>
                <h1 className="mt-5 text-[2.6rem] font-extrabold leading-[1.06] tracking-[-0.04em] text-slate-950 sm:text-6xl lg:text-[4rem] dark:text-white text-balance">
                  {t(lang, 'heroTitle')}
                </h1>
              </Reveal>

              <Reveal delay={0.16}>
                <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-300">
                  {t(lang, 'heroSubtitle')}
                </p>
              </Reveal>

              <Reveal delay={0.24}>
                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <PremiumButton
                    onClick={() => onNavigate('civicsight-create')}
                    icon={<Camera className="h-4 w-4" />}
                  >
                    {t(lang, 'reportProblem')}
                  </PremiumButton>
                  <PremiumButton
                    variant="secondary"
                    onClick={() => onNavigate('discover')}
                    icon={<Eye className="h-4 w-4 text-blue-600 dark:text-blue-400" />}
                  >
                    {t(lang, 'exploreIssues')}
                  </PremiumButton>
                </div>
              </Reveal>

              <Reveal delay={0.32}>
                <div className="mt-4 flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => onNavigate('citizen-home')}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-blue-200/80 bg-blue-50/70 px-4 py-2 text-xs font-semibold text-blue-800 transition hover:-translate-y-0.5 hover:bg-blue-100 dark:border-blue-900/70 dark:bg-blue-950/40 dark:text-blue-300 dark:hover:bg-blue-950/70"
                  >
                    <span>User Home</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('agents-directory')}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200/80 bg-white/60 px-4 py-2 text-xs font-semibold text-slate-700 transition hover:-translate-y-0.5 hover:bg-white dark:border-white/10 dark:bg-white/5 dark:text-slate-300"
                  >
                    <Shield className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" />
                    <span>Agent Accounts</span>
                  </button>
                  <PWAInstallButton variant="subtle" />
                </div>
              </Reveal>
            </div>

            {/* Real 3D hero with image fallback */}
            <motion.div
              ref={heroVisualRef}
              style={{ y: heroY }}
              initial={reduce ? false : { opacity: 0, scale: 0.96, y: 28 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
              className="relative lg:col-span-6"
            >
              <div className="glass-panel relative h-[360px] overflow-hidden rounded-[28px] p-2 sm:h-[460px] lg:h-[520px]">
                <div className="relative h-full w-full overflow-hidden rounded-[22px] bg-slate-950">
                  <img
                    src={HERO_CITY_IMAGE}
                    alt="Tree-lined Bengaluru civic avenue with Vidhana Soudha in the golden hour distance"
                    referrerPolicy="no-referrer"
                    loading="eager"
                    className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ${renderScene ? 'opacity-25' : 'opacity-100'}`}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/25 to-transparent" />

                  {renderScene ? (
                    <Suspense fallback={null}>
                      <div className="absolute inset-0">
                        <CivicCityScene />
                      </div>
                    </Suspense>
                  ) : (
                    <div className="absolute inset-0 grid-overlay opacity-60" aria-hidden="true" />
                  )}

                  <div className="pointer-events-none absolute inset-0 rounded-[22px] ring-1 ring-inset ring-white/10" />

                  <button
                    type="button"
                    onClick={() => onNavigate('issue-detail', reports[0])}
                    className="animate-float-pin absolute left-4 top-4 max-w-[210px] rounded-2xl border border-white/60 bg-white/90 p-3 text-left shadow-xl backdrop-blur-xl transition hover:scale-[1.03] sm:left-6 sm:top-6 dark:border-white/10 dark:bg-neutral-900/85"
                  >
                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-amber-700 dark:text-amber-400">
                      <MapPin className="h-3.5 w-3.5 shrink-0" />
                      <span>Indiranagar · Ward 80</span>
                    </div>
                    <p className="mt-1 truncate text-xs font-semibold text-slate-900 dark:text-white">
                      Pothole crew on site
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => onNavigate('resolved')}
                    style={{ animationDelay: '1.2s' }}
                    className="animate-float-pin absolute right-4 top-16 hidden max-w-[210px] rounded-2xl border border-white/60 bg-white/90 p-3 text-left shadow-xl backdrop-blur-xl transition hover:scale-[1.03] sm:block sm:right-6 dark:border-white/10 dark:bg-neutral-900/85"
                  >
                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                      <span>HSR Layout · Resolved</span>
                    </div>
                    <p className="mt-1 truncate text-xs font-semibold text-slate-900 dark:text-white">
                      Storm drain & road fixed
                    </p>
                  </button>

                  <div className="absolute inset-x-4 bottom-4 flex items-end justify-between gap-4 text-white sm:inset-x-6 sm:bottom-6">
                    <div>
                      <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
                        <Layers3 className="h-3.5 w-3.5" /> CivicSight Verified Feed
                      </p>
                      <p className="mt-1 text-sm font-semibold">198 BBMP Wards · Real-Time Audit Timeline</p>
                      {renderScene && (
                        <p className="mt-1 text-[10px] text-white/60">Interactive 3D city model · move your pointer</p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigate('citizen-home')}
                      className="shrink-0 rounded-xl bg-white px-3.5 py-2 text-xs font-bold text-slate-900 shadow-lg transition hover:-translate-y-0.5 hover:bg-slate-100"
                    >
                      Open User Home
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>

          {/* Metrics strip */}
          <Reveal delay={0.1} className="mt-12 border-t border-slate-200/80 pt-8 dark:border-white/10">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
                Citywide Impact Snapshot · Demo Metrics (Ready for BBMP API Sync)
              </p>
              <button
                type="button"
                onClick={() => document.getElementById('how-it-works')?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' })}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
              >
                Explore the workflow <ChevronDown className="h-3.5 w-3.5" />
              </button>
            </div>
            <Stagger className="grid grid-cols-2 gap-5 lg:grid-cols-4">
              {[
                { value: PLATFORM_DEMO_STATS.problemsReported, label: 'Problems Reported (Demo)', tone: 'text-slate-950 dark:text-white' },
                { value: PLATFORM_DEMO_STATS.problemsResolved, label: 'Problems Resolved (Demo)', tone: 'text-emerald-700 dark:text-emerald-400' },
                { value: PLATFORM_DEMO_STATS.activeCitizens, label: 'Active Bengaluru Citizens', tone: 'text-blue-700 dark:text-blue-400' },
                { value: PLATFORM_DEMO_STATS.rewardsDistributed, label: 'Impact Rewards Issued', tone: 'text-amber-600 dark:text-amber-400' },
              ].map((metric) => (
                <StaggerItem key={metric.label}>
                  <div className="premium-card rounded-2xl p-4 sm:p-5">
                    <CountUp
                      value={metric.value}
                      className={`block text-3xl font-extrabold tracking-tight sm:text-4xl ${metric.tone}`}
                    />
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{metric.label}</p>
                  </div>
                </StaggerItem>
              ))}
            </Stagger>
          </Reveal>
        </div>
      </section>

      {/* ── How it works ─────────────────────────────────────── */}
      <section id="how-it-works" className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <SectionHeading
          eyebrow="The workflow"
          title={<>How NagaraRakshak Turns <span className="gradient-text">Reports Into Repairs</span></>}
          subtitle="Every CivicSight submission receives a unique complaint ID and moves through a transparent, auditable municipal workflow."
        />
        <Stagger className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3" gap={0.07}>
          {HOW_STEPS.map(({ icon: Icon, title, desc }) => (
            <StaggerItem key={title}>
              <div className="premium-card group h-full rounded-[22px] p-6">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-100 to-sky-100 text-emerald-700 transition group-hover:scale-110 dark:from-emerald-950/60 dark:to-sky-950/60 dark:text-emerald-300">
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="mt-5 text-base font-bold text-slate-900 dark:text-white">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{desc}</p>
              </div>
            </StaggerItem>
          ))}
        </Stagger>
      </section>

      {/* ── Why / pillars ────────────────────────────────────── */}
      <section id="pillars" className="border-y border-slate-200/70 bg-white/60 py-20 dark:border-white/5 dark:bg-white/[0.02]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-5">
              <SectionHeading
                eyebrow="Built for accountability"
                title={<>Why Bengaluru Chooses <span className="gradient-text">NagaraRakshak</span></>}
                subtitle="Designed for clarity and accountability — combining neighborhood participation with structured municipal operations."
              />
              <Stagger className="mt-8 space-y-3" gap={0.06}>
                {WHY_POINTS.map((point) => (
                  <StaggerItem key={point}>
                    <div className="flex items-start gap-3 rounded-xl border border-transparent px-3 py-2 transition hover:border-emerald-100 hover:bg-emerald-50/50 dark:hover:border-emerald-900/40 dark:hover:bg-emerald-950/20">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-950/60">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" />
                      </span>
                      <span className="text-sm text-slate-700 dark:text-slate-300">{point}</span>
                    </div>
                  </StaggerItem>
                ))}
              </Stagger>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
              <Reveal className="premium-card sm:col-span-2 flex flex-col justify-between rounded-[24px] p-6">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-blue-700 dark:text-blue-400">Section 01 · CivicSight</p>
                  <h3 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">CivicSight — Active Reported Problems</h3>
                  <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    Browse live neighborhood reports in a clean visual feed or ward map, back issues affecting your street, and track official responses.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('discover')}
                  className="mt-6 inline-flex w-fit items-center gap-1.5 text-sm font-bold text-emerald-700 transition hover:gap-2.5 dark:text-emerald-400"
                >
                  <span>Open CivicSight Feed</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </Reveal>

              <Reveal delay={0.08} className="premium-card rounded-[24px] p-6">
                <Award className="h-6 w-6 text-amber-600 dark:text-amber-400" />
                <h3 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">Impact Rewards</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  Earn civic points, badges, certificates, and eligible partner perks when your reports lead to verified city improvements.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('rewards')}
                  className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 transition hover:gap-2.5 dark:text-emerald-400"
                >
                  <span>Explore Rewards</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </Reveal>

              <Reveal delay={0.16} className="premium-card rounded-[24px] p-6">
                <Users className="h-6 w-6 text-emerald-700 dark:text-emerald-400" />
                <h3 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">Resolved Bengaluru</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  Inspect before-and-after repair evidence, rate municipal work quality, and confirm or reopen unresolved tickets.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('resolved')}
                  className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 transition hover:gap-2.5 dark:text-emerald-400"
                >
                  <span>See Before & After</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </Reveal>
            </div>
          </div>
        </div>
      </section>

      {/* ── Real interactive map preview ─────────────────────── */}
      <section id="live-map" className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <SectionHeading
            eyebrow="Live city view"
            title={<>Bengaluru Ward & <span className="gradient-text">Hotspot Preview</span></>}
            subtitle="Click any ward cluster or complaint pin to inspect live status, evidence, and department assignment."
          />
          <PremiumButton
            variant="secondary"
            onClick={() => onNavigate('map')}
            className="px-4 py-2.5 text-xs"
            icon={<MapPin className="h-4 w-4" />}
          >
            Open Fullscreen Map
          </PremiumButton>
        </div>
        <Reveal>
          <LazyBengaluruMap
            reports={reports}
            compact
            onSelectReport={(report) => onNavigate('issue-detail', report)}
          />
        </Reveal>
      </section>

      {/* ── Testimonials ─────────────────────────────────────── */}
      <section id="testimonials" className="border-t border-slate-200/70 bg-white/60 py-20 dark:border-white/5 dark:bg-white/[0.02]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <SectionHeading
            eyebrow="Community voice"
            title={<>Voices Across <span className="gradient-text">Bengaluru Wards</span></>}
            subtitle={
              <span className="text-amber-700 dark:text-amber-400">
                Sample Content Notice: The testimonials below are illustrative demo examples until live citizen reviews are published.
              </span>
            }
          />
          <Stagger className="mt-10 grid gap-6 md:grid-cols-3" gap={0.09}>
            {SAMPLE_TESTIMONIALS.map((item) => (
              <StaggerItem key={item.id}>
                <figure className="premium-card flex h-full flex-col justify-between rounded-[24px] p-6">
                  <blockquote className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                    “{item.quote}”
                  </blockquote>
                  <figcaption className="mt-6 border-t border-slate-100 pt-4 dark:border-white/10">
                    <p className="text-sm font-bold text-slate-900 dark:text-white">{item.name}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{item.role}</p>
                    <p className="mt-1 text-[11px] font-medium text-slate-400 dark:text-slate-500">{item.sampleLabel}</p>
                  </figcaption>
                </figure>
              </StaggerItem>
            ))}
          </Stagger>
        </div>
      </section>

      {/* ── Footer ───────────────────────────────────────────── */}
      <footer className="border-t border-slate-200/70 bg-[#f1f6f4] py-12 dark:border-white/5 dark:bg-[#05080e]">
        <div className="mx-auto flex max-w-7xl flex-col gap-8 px-4 sm:px-6 md:flex-row md:items-start md:justify-between">
          <div>
            <Logo size="sm" />
            <p className="mt-3 max-w-md text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              See It. Report It. Solve It. · Bengaluru Civic Reporting & Municipal Transparency Platform (Demo Build)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-slate-600 dark:text-slate-400">
            <button type="button" onClick={() => onNavigate('help')} className="hover:text-slate-950 dark:hover:text-white">Help & Support</button>
            <button type="button" onClick={() => onNavigate('privacy')} className="hover:text-slate-950 dark:hover:text-white">Privacy Policy</button>
            <button type="button" onClick={() => onNavigate('terms')} className="hover:text-slate-950 dark:hover:text-white">Terms of Service</button>
            <a href="/nagarakshak-codebase.txt" download="nagarakshak-codebase.txt" className="font-semibold text-emerald-700 hover:underline dark:text-emerald-400">Download for AI (.txt)</a>
            <a href="/nagarakshak-source.zip" download="nagarakshak-source.zip" className="font-semibold text-blue-700 hover:underline dark:text-blue-400">Download Source (.zip)</a>

            <div className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2 py-1.5 dark:border-white/10 dark:bg-white/5">
              <Globe className="h-3.5 w-3.5" />
              <select
                value={lang}
                onChange={(event) => onChangeLang(event.target.value as LanguageCode)}
                aria-label="Select display language"
                className="bg-transparent text-xs font-medium focus:outline-none"
              >
                {LANGUAGES.map((language) => (
                  <option key={language.code} value={language.code} className="dark:bg-neutral-900">
                    {language.nativeLabel}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={onToggleDark}
              aria-label={`${darkMode ? 'Switch to light' : 'Switch to dark'} mode`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 hover:bg-slate-50 dark:border-white/10 dark:bg-white/5 dark:hover:bg-white/10"
            >
              {darkMode ? <Sun className="h-3.5 w-3.5 text-amber-400" /> : <Moon className="h-3.5 w-3.5" />}
              <span>{darkMode ? 'Light' : 'Dark'}</span>
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
