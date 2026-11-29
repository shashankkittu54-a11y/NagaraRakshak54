import React, { useState } from 'react';
import {
  Droplets,
  Lightbulb,
  MapPin,
  Recycle,
  ShieldAlert,
  TrafficCone,
  Trees,
  Video,
} from 'lucide-react';
import { ReportCategory } from '../types/civic';

interface CivicImageProps {
  src?: string;
  alt: string;
  category: ReportCategory;
  title: string;
  mediaType?: 'image' | 'video';
  videoDurationSec?: number;
  className?: string;
}

export const CivicImage: React.FC<CivicImageProps> = ({
  src,
  alt,
  category,
  title,
  mediaType = 'image',
  videoDurationSec,
  className = 'w-full h-64 object-cover',
}) => {
  const [failed, setFailed] = useState(false);

  const renderIllustration = () => {
    const iconMap: Record<string, React.ReactNode> = {
      'Water leakage': <Droplets className="w-10 h-10 text-blue-600 dark:text-blue-400" />,
      'Traffic issue': <TrafficCone className="w-10 h-10 text-amber-600 dark:text-amber-400" />,
      'Footpath issue': <MapPin className="w-10 h-10 text-emerald-700 dark:text-emerald-400" />,
      Streetlight: <Lightbulb className="w-10 h-10 text-amber-500" />,
      Garbage: <Recycle className="w-10 h-10 text-emerald-600" />,
      'Tree or park issue': <Trees className="w-10 h-10 text-emerald-600" />,
    };

    return (
      <div
        className={`relative flex flex-col justify-between overflow-hidden bg-gradient-to-br from-slate-100 via-emerald-50/70 to-blue-50 dark:from-neutral-900 dark:via-emerald-950/40 dark:to-slate-900 p-6 ${className}`}
        role="img"
        aria-label={alt}
      >
        <svg
          viewBox="0 0 400 180"
          className="absolute inset-0 w-full h-full opacity-20 dark:opacity-15 pointer-events-none"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path d="M0 130 Q100 95 200 125 T400 110 L400 180 L0 180 Z" fill="currentColor" className="text-emerald-700" />
          <circle cx="320" cy="48" r="28" stroke="currentColor" strokeWidth="2" fill="none" className="text-blue-600" />
          <line x1="24" y1="150" x2="376" y2="150" stroke="currentColor" strokeWidth="2" strokeDasharray="6 6" className="text-slate-500" />
        </svg>
        <div className="relative z-10 flex items-center justify-between">
          <div className="w-14 h-14 rounded-2xl bg-white/90 dark:bg-neutral-800/90 border border-slate-200/80 dark:border-neutral-700 flex items-center justify-center shadow-sm">
            {iconMap[category] ?? <ShieldAlert className="w-9 h-9 text-emerald-700 dark:text-emerald-400" />}
          </div>
          {mediaType === 'video' && (
            <span className="inline-flex items-center gap-1.5 rounded-md bg-slate-900/85 px-2.5 py-1 text-xs font-medium text-white tabular-nums">
              <Video className="w-3.5 h-3.5" />
              {videoDurationSec ? `0:${String(videoDurationSec).padStart(2, '0')} Video` : 'Video Clip'}
            </span>
          )}
        </div>
        <div className="relative z-10 mt-6">
          <p className="text-xs font-medium text-emerald-800 dark:text-emerald-300">
            CivicSight Field Record · {category}
          </p>
          <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100 line-clamp-2">
            {title}
          </p>
        </div>
      </div>
    );
  };

  if (!src || failed) {
    return renderIllustration();
  }

  return (
    <div className={`relative overflow-hidden bg-slate-100 dark:bg-neutral-900 ${className}`}>
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover"
      />
      {mediaType === 'video' && (
        <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-md bg-slate-900/85 px-2.5 py-1 text-xs font-medium text-white tabular-nums">
          <Video className="w-3.5 h-3.5" />
          {videoDurationSec ? `0:${String(videoDurationSec).padStart(2, '0')}` : 'Video'}
        </span>
      )}
    </div>
  );
};
