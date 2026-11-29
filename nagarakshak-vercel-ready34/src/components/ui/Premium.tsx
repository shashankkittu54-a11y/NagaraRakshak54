import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  AnimatePresence,
  animate,
  motion,
  useInView,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useTransform,
} from 'motion/react';
import { CheckCircle2, CircleAlert, Info, X } from 'lucide-react';

/* ── Scroll reveal ─────────────────────────────────────────── */
interface RevealProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  y?: number;
  x?: number;
  once?: boolean;
}

export const Reveal: React.FC<RevealProps> = ({
  children,
  className,
  delay = 0,
  y = 26,
  x = 0,
  once = true,
}) => {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y, x }}
      whileInView={reduce ? undefined : { opacity: 1, y: 0, x: 0 }}
      viewport={{ once, amount: 0.16, margin: '0px 0px -40px 0px' }}
      transition={{ duration: 0.72, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
};

interface StaggerProps {
  children: React.ReactNode;
  className?: string;
  gap?: number;
  once?: boolean;
}

export const Stagger: React.FC<StaggerProps> = ({ children, className, gap = 0.08, once = true }) => {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : 'hidden'}
      whileInView={reduce ? undefined : 'show'}
      viewport={{ once, amount: 0.12 }}
      variants={{
        hidden: {},
        show: { transition: { staggerChildren: gap } },
      }}
    >
      {children}
    </motion.div>
  );
};

export const StaggerItem: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className,
}) => {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      variants={{
        hidden: reduce ? {} : { opacity: 0, y: 22, scale: 0.985 },
        show: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] } },
      }}
    >
      {children}
    </motion.div>
  );
};

/* ── Animated counters ─────────────────────────────────────── */
interface CountUpProps {
  value: number;
  duration?: number;
  className?: string;
  format?: (value: number) => string;
}

const defaultCountFormat = (n: number) => Math.round(n).toLocaleString();

export const CountUp: React.FC<CountUpProps> = ({
  value,
  duration = 1.4,
  className,
  format = defaultCountFormat,
}) => {
  const ref = useRef<HTMLSpanElement | null>(null);
  const inView = useInView(ref, { once: true, amount: 0.5 });
  const reduce = useReducedMotion();
  const motionValue = useMotionValue(0);
  const [display, setDisplay] = useState(() => format(0));
  // Keep the formatter in a ref so an inline callback from a parent does not
  // re-trigger the animation effect on every render (infinite update loop).
  const formatRef = useRef(format);
  formatRef.current = format;

  useEffect(() => {
    if (!inView) return;
    if (reduce) {
      setDisplay(formatRef.current(value));
      return;
    }
    const controls = animate(motionValue, value, {
      duration,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (latest) => setDisplay(formatRef.current(latest)),
    });
    return () => controls.stop();
  }, [inView, value, duration, reduce, motionValue]);

  return (
    <span ref={ref} className={className}>
      {display}
    </span>
  );
};

/* ── Premium button with ripple + magnetic feel ───────────── */
type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'blue';

interface PremiumButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  icon?: React.ReactNode;
  fullWidth?: boolean;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-gradient-to-r from-emerald-700 via-emerald-600 to-teal-600 text-white shadow-emerald-900/25 hover:shadow-emerald-700/40',
  secondary:
    'border border-slate-300 dark:border-neutral-700 bg-white/80 dark:bg-neutral-900/70 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-neutral-800',
  ghost: 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-neutral-800',
  danger: 'bg-gradient-to-r from-rose-600 to-red-600 text-white shadow-rose-900/25',
  blue: 'bg-gradient-to-r from-blue-700 via-blue-600 to-indigo-600 text-white shadow-blue-900/25',
};

export const PremiumButton: React.FC<PremiumButtonProps> = ({
  variant = 'primary',
  icon,
  fullWidth,
  className = '',
  children,
  onMouseMove,
  onClick,
  ...rest
}) => {
  const ref = useRef<HTMLButtonElement | null>(null);
  const timer = useRef<number | undefined>(undefined);

  const handleMove = (event: React.MouseEvent<HTMLButtonElement>) => {
    const el = ref.current;
    if (el) {
      const rect = el.getBoundingClientRect();
      el.style.setProperty('--ripple-x', `${event.clientX - rect.left}px`);
      el.style.setProperty('--ripple-y', `${event.clientY - rect.top}px`);
    }
    onMouseMove?.(event);
  };

  const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    const el = ref.current;
    if (el) {
      el.classList.add('rippling');
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => el.classList.remove('rippling'), 420);
    }
    onClick?.(event);
  };

  useEffect(() => () => window.clearTimeout(timer.current), []);

  return (
    <button
      ref={ref}
      type={rest.type ?? 'button'}
      onMouseMove={handleMove}
      onClick={handleClick}
      className={`btn-premium inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-55 ${VARIANT_CLASSES[variant]} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...rest}
    >
      {icon}
      {children}
    </button>
  );
};

/* ── Section heading ───────────────────────────────────────── */
interface SectionHeadingProps {
  eyebrow?: string;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  align?: 'left' | 'center';
  className?: string;
}

export const SectionHeading: React.FC<SectionHeadingProps> = ({
  eyebrow,
  title,
  subtitle,
  align = 'left',
  className = '',
}) => (
  <Reveal className={`${align === 'center' ? 'mx-auto text-center' : ''} max-w-3xl ${className}`}>
    {eyebrow && (
      <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-emerald-700 dark:text-emerald-400">
        {eyebrow}
      </p>
    )}
    <h2 className="mt-3 text-3xl sm:text-4xl lg:text-[2.65rem] font-extrabold leading-[1.12] tracking-[-0.03em] text-slate-900 dark:text-white text-balance">
      {title}
    </h2>
    {subtitle && (
      <p className={`mt-4 text-sm sm:text-base leading-relaxed text-slate-600 dark:text-slate-400 ${align === 'center' ? 'mx-auto' : ''}`}>
        {subtitle}
      </p>
    )}
  </Reveal>
);

/* ── Skeleton ──────────────────────────────────────────────── */
export const Skeleton: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`skeleton rounded-lg ${className}`} aria-hidden="true" />
);

export const ReportCardSkeleton: React.FC = () => (
  <div className="premium-card rounded-2xl overflow-hidden">
    <Skeleton className="h-40 w-full rounded-none" />
    <div className="p-5 space-y-3">
      <Skeleton className="h-3 w-24" />
      <Skeleton className="h-4 w-4/5" />
      <Skeleton className="h-3 w-full" />
      <Skeleton className="h-3 w-2/3" />
      <div className="flex gap-2 pt-2">
        <Skeleton className="h-8 w-20" />
        <Skeleton className="h-8 w-20" />
      </div>
    </div>
  </div>
);

/* ── Toasts ────────────────────────────────────────────────── */
type ToastTone = 'success' | 'error' | 'info';
interface Toast {
  id: number;
  message: string;
  tone: ToastTone;
}

interface ToastContextValue {
  pushToast: (message: string, tone?: ToastTone) => void;
}

const ToastContext = createContext<ToastContextValue>({ pushToast: () => undefined });

export const useToast = () => useContext(ToastContext);

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const idRef = useRef(0);

  const pushToast = useCallback((message: string, tone: ToastTone = 'success') => {
    const id = ++idRef.current;
    setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
    window.setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 4200);
  }, []);

  const value = useMemo(() => ({ pushToast }), [pushToast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        className="pointer-events-none fixed right-3 top-3 z-[100] flex w-[min(92vw,360px)] flex-col gap-2 sm:right-6 sm:top-6"
        aria-live="polite"
      >
        <AnimatePresence initial={false}>
          {toasts.map((toast) => {
            const Icon = toast.tone === 'success' ? CheckCircle2 : toast.tone === 'error' ? CircleAlert : Info;
            return (
              <motion.div
                key={toast.id}
                layout
                initial={{ opacity: 0, x: 40, scale: 0.96 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, x: 40, scale: 0.94 }}
                transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                className="glass-panel pointer-events-auto flex items-start gap-3 rounded-2xl p-3.5"
                role="status"
              >
                <span
                  className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                    toast.tone === 'success'
                      ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300'
                      : toast.tone === 'error'
                        ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300'
                        : 'bg-sky-100 text-sky-700 dark:bg-sky-950/70 dark:text-sky-300'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <p className="flex-1 text-sm font-medium leading-snug text-slate-800 dark:text-slate-100">
                  {toast.message}
                </p>
                <button
                  type="button"
                  aria-label="Dismiss notification"
                  onClick={() => setToasts((prev) => prev.filter((t) => t.id !== toast.id))}
                  className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-neutral-800"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
};

/* ── Parallax helper ───────────────────────────────────────── */
export const useParallax = (distance = 40) => {
  const reduce = useReducedMotion();
  const { scrollY } = useScroll();
  return useTransform(scrollY, [0, 900], [0, reduce ? 0 : distance]);
};
