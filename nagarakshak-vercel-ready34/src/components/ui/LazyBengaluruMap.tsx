import React, { lazy, Suspense } from 'react';
import { MapProviderId } from '../../services/mapProvider';
import { CivicReport } from '../../types/civic';
import { Skeleton } from './Premium';

const BengaluruMap = lazy(() =>
  import('../BengaluruMap').then((module) => ({ default: module.BengaluruMap }))
);

interface LazyBengaluruMapProps {
  reports: CivicReport[];
  onSelectReport: (report: CivicReport) => void;
  compact?: boolean;
  providerId?: MapProviderId;
  onChangeProvider?: (id: MapProviderId) => void;
}

const MapFallback: React.FC<{ compact?: boolean }> = ({ compact }) => (
  <div
    className={`overflow-hidden rounded-[22px] border border-slate-200/80 bg-white/70 dark:border-white/10 dark:bg-white/5 ${
      compact ? 'h-[340px] sm:h-[420px]' : 'h-[460px] lg:h-[560px]'
    }`}
    aria-label="Loading interactive map"
  >
    <div className="flex h-14 items-center gap-3 border-b border-slate-200/70 px-4 dark:border-white/10">
      <Skeleton className="h-9 w-64" />
      <Skeleton className="h-9 w-28" />
      <Skeleton className="ml-auto h-9 w-24" />
    </div>
    <div className="relative h-[calc(100%-3.5rem)]">
      <Skeleton className="h-full w-full rounded-none" />
      <div className="absolute inset-0 grid-overlay opacity-40" />
    </div>
  </div>
);

export const LazyBengaluruMap: React.FC<LazyBengaluruMapProps> = (props) => (
  <Suspense fallback={<MapFallback compact={props.compact} />}>
    <BengaluruMap {...props} />
  </Suspense>
);
