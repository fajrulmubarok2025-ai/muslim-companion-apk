import React, { useEffect, useState } from 'react';
import { BookOpen, Eye, EyeOff, Moon, Move, Sun, X } from 'lucide-react';
import type { DailyWisdomEntry } from '../data/dailyWisdom';
import type { NextPrayerInfo, PrayerTimings } from '../types/app';
import { getDaysUntilRamadhan, getHijriDate } from '../utils/hijriCalendar';
import { useLiveClock } from '../utils/useLiveClock';

interface BedsideClockModalProps {
  open: boolean;
  onClose: () => void;
  timings: PrayerTimings | null;
  nextPrayer: NextPrayerInfo | null;
  hijriOffset: number;
  regionTimezoneLabel?: string;
  locationName?: string;
  currentWisdom?: DailyWisdomEntry;
}

type ClockTone = 'amber' | 'emerald' | 'dim';
type DimLevel = 0 | 0.35 | 0.6;

export const BedsideClockModal: React.FC<BedsideClockModalProps> = ({
  open,
  onClose,
  timings,
  nextPrayer,
  hijriOffset,
  regionTimezoneLabel,
  locationName,
  currentWisdom,
}) => {
  const now = useLiveClock(open);
  const [tone, setTone] = useState<ClockTone>('amber');
  const [dimLevel, setDimLevel] = useState<DimLevel>(0);
  const [showChrome, setShowChrome] = useState(true);
  const [showWisdom, setShowWisdom] = useState(true);
  const [burnInProtect, setBurnInProtect] = useState(true);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open || !('wakeLock' in navigator)) return;
    let sentinel: { release?: () => Promise<void> } | null = null;
    let cancelled = false;

    const requestLock = () => {
      if (cancelled || document.visibilityState !== 'visible') return;
      (
        navigator as unknown as {
          wakeLock?: { request: (t: string) => Promise<{ release?: () => Promise<void> }> };
        }
      ).wakeLock
        ?.request('screen')
        .then((s) => {
          if (cancelled) {
            void s.release?.();
          } else {
            sentinel = s;
          }
        })
        .catch(() => {
          // ignore if unsupported or blocked
        });
    };

    requestLock();
    document.addEventListener('visibilitychange', requestLock);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', requestLock);
      void sentinel?.release?.();
    };
  }, [open]);

  if (!open) return null;

  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const ss = String(now.getSeconds()).padStart(2, '0');
  const hijri = getHijriDate(now, hijriOffset);
  const ramadhan = getDaysUntilRamadhan(now, hijriOffset);

  // Subtle OLED burn-in drift every minute (±6px horizontal, ±4px vertical)
  const driftPhase = burnInProtect ? now.getMinutes() % 6 : 0;
  const driftOffsets = [
    'translate-x-0 translate-y-0',
    'translate-x-1 -translate-y-1',
    '-translate-x-1 translate-y-1',
    'translate-x-1.5 translate-y-0.5',
    '-translate-x-1.5 -translate-y-0.5',
    'translate-x-0 -translate-y-1',
  ];
  const driftClass = driftOffsets[driftPhase] || 'translate-x-0 translate-y-0';

  const toneColor =
    tone === 'amber'
      ? 'text-amber-300'
      : tone === 'emerald'
        ? 'text-emerald-300'
        : 'text-slate-400';
  const toneSub =
    tone === 'amber'
      ? 'text-amber-200/70'
      : tone === 'emerald'
        ? 'text-emerald-200/70'
        : 'text-slate-500';
  const barBg =
    tone === 'amber'
      ? 'bg-amber-400'
      : tone === 'emerald'
        ? 'bg-emerald-400'
        : 'bg-slate-400';
  const activePrayerBox =
    tone === 'amber'
      ? 'bg-amber-500/15 border-amber-400/50 text-amber-200'
      : tone === 'emerald'
        ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-200'
        : 'bg-white/10 border-white/25 text-slate-200';

  const countdownStr = nextPrayer
    ? (() => {
        const rem = Math.max(0, nextPrayer.remainingSeconds);
        const h = Math.floor(rem / 3600);
        const m = Math.floor((rem % 3600) / 60);
        const s = rem % 60;
        return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
      })()
    : null;

  const progressPct = nextPrayer ? Math.min(100, Math.max(0, nextPrayer.progressPercent)) : 0;
  const ramadhanLabel = ramadhan.isRamadhan
    ? `Ramadhan · Hari ke-${ramadhan.dayOfRamadhan ?? 1}${ramadhan.isLastTenNights ? ' · 10 Malam Terakhir' : ''}`
    : `${ramadhan.daysUntil} hari menuju Ramadhan`;

  const cycleDim = () => {
    setDimLevel((prev) => (prev === 0 ? 0.35 : prev === 0.35 ? 0.6 : 0));
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Mode Jam Meja & Layar Terkunci"
      onClick={() => setShowChrome((prev) => !prev)}
      className="fixed inset-0 z-50 bg-black flex flex-col justify-between p-5 sm:p-10 select-none overflow-hidden"
    >
      {/* Night dimmer scrim */}
      {dimLevel > 0 && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-10 bg-black transition-opacity duration-500"
          style={{ opacity: dimLevel }}
        />
      )}

      {/* Top controls (auto-hidable on tap) */}
      <div
        onClick={(e) => e.stopPropagation()}
        className={`relative z-20 flex flex-wrap items-center justify-between gap-2 transition-opacity duration-300 ${
          showChrome ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'amber', label: 'Hangat' },
              { id: 'emerald', label: 'Zamrud' },
              { id: 'dim', label: 'Redup' },
            ] as Array<{ id: ClockTone; label: string }>
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTone(t.id)}
              className={`min-h-[38px] px-3 rounded-xl text-xs font-semibold border transition-colors ${
                tone === t.id
                  ? 'border-white/30 bg-white/12 text-white'
                  : 'border-white/10 bg-transparent text-slate-500 hover:text-slate-300'
              }`}
            >
              {t.label}
            </button>
          ))}

          <button
            type="button"
            onClick={cycleDim}
            title="Atur kecerahan layar malam"
            className={`min-h-[38px] px-2.5 rounded-xl text-xs font-semibold border flex items-center gap-1.5 transition-colors ${
              dimLevel > 0
                ? 'border-white/30 bg-white/10 text-white'
                : 'border-white/10 text-slate-400 hover:text-slate-200'
            }`}
          >
            {dimLevel > 0 ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            <span>{dimLevel === 0 ? '100%' : dimLevel === 0.35 ? '65%' : '40%'}</span>
          </button>

          {currentWisdom && (
            <button
              type="button"
              onClick={() => setShowWisdom((v) => !v)}
              title="Tampilkan ayat/hadits pilihan"
              className={`min-h-[38px] px-2.5 rounded-xl text-xs font-semibold border flex items-center gap-1.5 transition-colors ${
                showWisdom
                  ? 'border-white/30 bg-white/10 text-white'
                  : 'border-white/10 text-slate-500 hover:text-slate-300'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Kutipan</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setBurnInProtect((v) => !v)}
            title="Geser halus pixel untuk proteksi layar OLED"
            className={`min-h-[38px] px-2.5 rounded-xl text-xs font-semibold border flex items-center gap-1.5 transition-colors ${
              burnInProtect
                ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                : 'border-white/10 text-slate-500 hover:text-slate-300'
            }`}
          >
            <Move className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Anti Burn-in</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup mode jam meja"
          className="min-h-[42px] px-3.5 rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 text-xs font-semibold flex items-center gap-1.5"
        >
          <X className="w-4 h-4" />
          <span>Tutup</span>
        </button>
      </div>

      {/* Center Live Clock & Next Prayer */}
      <div
        className={`relative text-center space-y-3 sm:space-y-4 transition-transform duration-1000 ease-out ${driftClass}`}
      >
        <div className="flex flex-col items-center gap-1.5">
          <div className={`inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold ${toneSub}`}>
            {now.getHours() >= 5 && now.getHours() < 18 ? (
              <Sun className="w-4 h-4" />
            ) : (
              <Moon className="w-4 h-4" />
            )}
            <span>
              {now.toLocaleDateString('id-ID', {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              })}
              {' · '}
              {hijri.day} {hijri.monthName} {hijri.year} H
            </span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2 text-[11px] font-semibold">
            {locationName && (
              <span className={`${toneSub}`}>{locationName.split(',')[0]}</span>
            )}
            <span className={`px-2.5 py-0.5 rounded-full border border-white/15 bg-white/5 ${toneSub}`}>
              {ramadhanLabel}
            </span>
          </div>
        </div>

        <div className={`font-mono font-extrabold tabular-nums leading-none tracking-tight ${toneColor}`}>
          <span className="text-[18vw] sm:text-[14vw] lg:text-[12vw]">
            {hh}:{mm}
          </span>
          <span className="text-[6.5vw] sm:text-[4.8vw] font-bold text-rose-400 ml-0.5">.{ss}</span>
        </div>

        {regionTimezoneLabel && (
          <div className={`text-xs uppercase tracking-[0.25em] font-bold ${toneSub}`}>
            {regionTimezoneLabel}
          </div>
        )}

        {nextPrayer && countdownStr && (
          <div className={`pt-2 sm:pt-3 space-y-2 max-w-sm mx-auto ${toneColor}`}>
            <div className={`text-xs uppercase tracking-wider font-semibold ${toneSub}`}>
              Menuju {nextPrayer.label} ({nextPrayer.timeStr})
            </div>
            <div className="font-mono text-2xl sm:text-3xl font-bold tabular-nums">
              {countdownStr}
            </div>
            <div className="w-full h-1 rounded-full bg-white/10 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-700 ${barBg}`}
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        )}

        {showWisdom && currentWisdom && (
          <div className="max-w-lg mx-auto pt-2 sm:pt-3 px-3 space-y-1.5">
            {currentWisdom.arabic && (
              <p
                dir="rtl"
                lang="ar"
                className={`arab-font text-base sm:text-lg leading-[1.9] line-clamp-1 opacity-85 ${toneColor}`}
              >
                {currentWisdom.arabic}
              </p>
            )}
            <p className={`text-xs sm:text-sm leading-relaxed line-clamp-2 ${toneSub}`}>
              &ldquo;{currentWisdom.translation}&rdquo;
            </p>
            <p className={`text-[10px] font-semibold uppercase tracking-wider opacity-75 ${toneSub}`}>
              {currentWisdom.source}
            </p>
          </div>
        )}
      </div>

      {/* Bottom 6-time bar with active highlight + hint */}
      <div className="relative space-y-2.5">
        <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 text-xs tabular-nums">
          {timings &&
            (
              [
                { k: 'Imsak', l: 'Imsak' },
                { k: 'Fajr', l: 'Subuh' },
                { k: 'Dhuhr', l: 'Dzuhur' },
                { k: 'Asr', l: 'Ashar' },
                { k: 'Maghrib', l: 'Maghrib' },
                { k: 'Isha', l: 'Isya' },
              ] as const
            ).map((p) => {
              const isNext = nextPrayer?.key === p.k;
              return (
                <div
                  key={p.k}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border transition-colors ${
                    isNext ? activePrayerBox : 'border-transparent'
                  }`}
                >
                  <span className={isNext ? 'font-bold' : toneSub}>{p.l}</span>
                  <span className={`font-mono font-bold ${isNext ? '' : toneColor}`}>
                    {timings[p.k]}
                  </span>
                </div>
              );
            })}
        </div>
        {showChrome && (
          <p className={`text-center text-[10px] opacity-60 ${toneSub}`}>
            Ketuk layar untuk menyembunyikan tombol · Layar dijaga tetap menyala · Di APK tersedia sebagai Screensaver AMOLED saat mengisi daya
          </p>
        )}
      </div>
    </div>
  );
};
