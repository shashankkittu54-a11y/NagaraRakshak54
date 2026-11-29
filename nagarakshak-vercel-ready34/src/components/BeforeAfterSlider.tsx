import React, { useState } from 'react';
import { MoveHorizontal } from 'lucide-react';
import { ReportCategory } from '../types/civic';
import { CivicImage } from './CivicIllustration';

interface BeforeAfterSliderProps {
  beforeUrl?: string;
  afterUrl?: string;
  category: ReportCategory;
  title: string;
}

export const BeforeAfterSlider: React.FC<BeforeAfterSliderProps> = ({
  beforeUrl,
  afterUrl,
  category,
  title,
}) => {
  const [position, setPosition] = useState(50);

  return (
    <div className="space-y-2">
      <div className="relative h-64 sm:h-72 w-full overflow-hidden rounded-xl border border-slate-200 dark:border-neutral-800 select-none">
        <div className="absolute inset-0">
          <CivicImage
            src={afterUrl}
            alt={`After resolution: ${title}`}
            category={category}
            title={`After repair: ${title}`}
            className="w-full h-full object-cover"
          />
        </div>
        <div
          className="absolute inset-0 overflow-hidden"
          style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
        >
          <CivicImage
            src={beforeUrl}
            alt={`Before resolution: ${title}`}
            category={category}
            title={`Before repair: ${title}`}
            className="w-full h-full object-cover"
          />
        </div>
        {/* Divider Handle */}
        <div
          className="absolute top-0 bottom-0 w-0.5 bg-white shadow-[0_0_8px_rgba(0,0,0,0.45)] pointer-events-none"
          style={{ left: `${position}%` }}
        >
          <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white text-slate-900 shadow-md border border-slate-200 flex items-center justify-center">
            <MoveHorizontal className="w-4 h-4" />
          </div>
        </div>
        <div className="absolute bottom-2.5 left-2.5 rounded-md bg-slate-900/80 px-2 py-0.5 text-xs font-medium text-white">
          Before
        </div>
        <div className="absolute bottom-2.5 right-2.5 rounded-md bg-emerald-800/90 px-2 py-0.5 text-xs font-medium text-white">
          After Repair
        </div>
      </div>
      <div className="flex items-center gap-3">
        <label htmlFor={`slider-${title}`} className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
          Compare Before / After
        </label>
        <input
          id={`slider-${title}`}
          type="range"
          min={5}
          max={95}
          value={position}
          onChange={(e) => setPosition(Number(e.target.value))}
          aria-label="Slide to compare before and after resolution images"
          className="w-full accent-emerald-700 cursor-pointer"
        />
      </div>
    </div>
  );
};
