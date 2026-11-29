import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Copy,
  FileSearch,
  Hammer,
  PackageOpen,
  RotateCcw,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { ReportSeverity, ReportStatus, RewardStatus } from '../types/civic';

export const StatusLabel: React.FC<{ status: ReportStatus }> = ({ status }) => {
  const styles: Record<ReportStatus, { cls: string; icon: React.ReactNode }> = {
    Submitted: {
      cls: 'text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-neutral-800',
      icon: <Clock className="w-3.5 h-3.5" />,
    },
    'Under Review': {
      cls: 'text-blue-800 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60',
      icon: <FileSearch className="w-3.5 h-3.5" />,
    },
    Verified: {
      cls: 'text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60',
      icon: <ShieldCheck className="w-3.5 h-3.5" />,
    },
    Assigned: {
      cls: 'text-indigo-800 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60',
      icon: <ShieldCheck className="w-3.5 h-3.5" />,
    },
    'Work in Progress': {
      cls: 'text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60',
      icon: <Hammer className="w-3.5 h-3.5" />,
    },
    'Awaiting Materials': {
      cls: 'text-orange-800 dark:text-orange-300 bg-orange-50 dark:bg-orange-950/60',
      icon: <PackageOpen className="w-3.5 h-3.5" />,
    },
    Resolved: {
      cls: 'text-emerald-900 dark:text-emerald-200 bg-emerald-100 dark:bg-emerald-900/50',
      icon: <CheckCircle2 className="w-3.5 h-3.5" />,
    },
    Reopened: {
      cls: 'text-rose-800 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/60',
      icon: <RotateCcw className="w-3.5 h-3.5" />,
    },
    Rejected: {
      cls: 'text-red-800 dark:text-red-300 bg-red-50 dark:bg-red-950/60',
      icon: <XCircle className="w-3.5 h-3.5" />,
    },
    Duplicate: {
      cls: 'text-slate-700 dark:text-slate-300 bg-slate-200/80 dark:bg-neutral-800',
      icon: <Copy className="w-3.5 h-3.5" />,
    },
  };

  const s = styles[status];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-medium whitespace-nowrap shrink-0 ${s.cls}`}>
      {s.icon}
      <span>{status}</span>
    </span>
  );
};

export const SeverityText: React.FC<{ severity: ReportSeverity }> = ({ severity }) => {
  const color =
    severity === 'Critical'
      ? 'text-red-700 dark:text-red-400 font-semibold'
      : severity === 'High'
        ? 'text-amber-700 dark:text-amber-400 font-semibold'
        : severity === 'Medium'
          ? 'text-blue-700 dark:text-blue-400 font-medium'
          : 'text-slate-600 dark:text-slate-400';

  return (
    <span className={`inline-flex items-center gap-1 text-xs whitespace-nowrap ${color}`}>
      {severity === 'Critical' && <AlertTriangle className="w-3.5 h-3.5" />}
      <span>{severity} Priority</span>
    </span>
  );
};

export const RewardStatusText: React.FC<{ status: RewardStatus }> = ({ status }) => {
  const cls =
    status === 'Paid' || status === 'Approved'
      ? 'text-emerald-700 dark:text-emerald-400'
      : status === 'Processing' || status === 'Pending verification'
        ? 'text-amber-700 dark:text-amber-400'
        : 'text-red-700 dark:text-red-400';

  return <span className={`text-xs font-semibold whitespace-nowrap ${cls}`}>{status}</span>;
};
