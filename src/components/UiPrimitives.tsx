import React from 'react';

export const PanelSkeleton: React.FC<{ rows?: number }> = ({ rows = 4 }) => (
  <div
    className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4"
    aria-busy="true"
    aria-label="Memuat tampilan"
  >
    <div className="flex items-center justify-between gap-3">
      <div className="skeleton-shimmer h-6 w-44 rounded-lg" />
      <div className="skeleton-shimmer h-9 w-24 rounded-xl" />
    </div>
    <div className="space-y-2.5">
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className={`skeleton-shimmer h-14 rounded-xl ${i === rows - 1 ? 'w-3/4' : 'w-full'}`}
        />
      ))}
    </div>
  </div>
);

export const AyatListSkeleton: React.FC<{ count?: number }> = ({ count = 4 }) => (
  <div className="space-y-3" aria-busy="true" aria-label="Memuat ayat Al-Qur'an">
    <div className="skeleton-shimmer h-20 w-full rounded-xl" />
    {Array.from({ length: count }).map((_, i) => (
      <div
        key={i}
        className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 space-y-3"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="skeleton-shimmer h-4 w-20 rounded-md" />
          <div className="skeleton-shimmer h-7 w-36 rounded-lg" />
        </div>
        <div className="skeleton-shimmer h-8 w-5/6 ml-auto rounded-lg" />
        <div className="skeleton-shimmer h-4 w-full rounded-md" />
        <div className="skeleton-shimmer h-4 w-2/3 rounded-md" />
      </div>
    ))}
  </div>
);

interface EmptyStateIslamicProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  compact?: boolean;
}

export const EmptyStateIslamic: React.FC<EmptyStateIslamicProps> = ({
  title,
  description,
  actionLabel,
  onAction,
  compact = false,
}) => (
  <div
    className={`flex flex-col items-center justify-center text-center rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/40 ${
      compact ? 'px-4 py-6 gap-2' : 'px-6 py-10 gap-3'
    }`}
  >
    <svg
      viewBox="0 0 80 80"
      className={`${compact ? 'w-11 h-11' : 'w-14 h-14'} text-emerald-600/75 dark:text-emerald-400/70`}
      fill="none"
      aria-hidden="true"
    >
      <g stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
        <rect x="20" y="20" width="40" height="40" rx="4" />
        <rect x="20" y="20" width="40" height="40" rx="4" transform="rotate(45 40 40)" />
        <circle cx="40" cy="40" r="11" strokeWidth="1.5" />
        <path d="M40 34a6 6 0 1 0 4.5 9.9A4.8 4.8 0 0 1 40 34Z" fill="currentColor" stroke="none" />
      </g>
    </svg>
    <div className="space-y-1 max-w-xs">
      <div className={`${compact ? 'text-xs' : 'text-sm'} font-bold text-slate-800 dark:text-slate-100`}>
        {title}
      </div>
      <p className={`${compact ? 'text-[11px]' : 'text-xs'} text-slate-500 dark:text-slate-400 leading-relaxed`}>
        {description}
      </p>
    </div>
    {actionLabel && onAction && (
      <button
        type="button"
        onClick={onAction}
        className="mt-1 min-h-[38px] px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors"
      >
        {actionLabel}
      </button>
    )}
  </div>
);

interface MiniProgressRingProps {
  progress: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
  sublabel?: string;
  ariaLabel?: string;
}

export const MiniProgressRing: React.FC<MiniProgressRingProps> = ({
  progress,
  size = 44,
  strokeWidth = 4,
  label,
  sublabel,
  ariaLabel,
}) => {
  const clamped = Math.max(0, Math.min(100, Number.isFinite(progress) ? progress : 0));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (clamped / 100) * circumference;
  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
      role="img"
      aria-label={ariaLabel || `Progres ${Math.round(clamped)} persen`}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-slate-200 dark:text-slate-800"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--accent-primary)"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          style={{ transition: 'stroke-dashoffset 0.55s cubic-bezier(0.22, 1, 0.36, 1)' }}
        />
      </svg>
      {(label || sublabel) && (
        <div className="absolute inset-0 flex flex-col items-center justify-center leading-none pointer-events-none">
          {label && (
            <span className="text-[11px] font-extrabold tabular-nums text-slate-900 dark:text-slate-100">
              {label}
            </span>
          )}
          {sublabel && (
            <span className="text-[8px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 mt-0.5">
              {sublabel}
            </span>
          )}
        </div>
      )}
    </div>
  );
};

