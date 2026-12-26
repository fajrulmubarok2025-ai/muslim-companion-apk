import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Maximize2, Minimize2, X } from 'lucide-react';
import type { IqamahOffsets, NextPrayerInfo, PrayerTimings, WajibPrayerKey } from '../types/app';
import { computeActiveIqamahWindow } from '../utils/iqamah';

interface MosqueDisplayModalProps {
  open: boolean;
  onClose: () => void;
  locationName: string;
  timezoneLabel: string;
  timings: PrayerTimings | null;
  nextPrayer: NextPrayerInfo | null;
  iqamahOffsets: IqamahOffsets;
  hijriDateText: string;
  gregorianDateText: string;
  pasaranText?: string;
}

const WISDOM_SLIDES = [
  {
    arabic: 'إِنَّ الصَّلَاةَ كَانَتْ عَلَى الْمُؤْمِنِينَ كِتَابًا مَوْقُوتًا',
    translation:
      'Sesungguhnya sholat itu adalah kewajiban yang ditentukan waktunya atas orang-orang yang beriman. (QS. An-Nisa: 103)',
  },
  {
    arabic: 'أَقْرَبُ مَا يَكُونُ الْعَبْدُ مِنْ رَبِّهِ وَهُوَ سَاجِدٌ',
    translation:
      'Keadaan paling dekat seorang hamba dengan Rabb-nya adalah ketika ia sedang bersujud. (HR. Muslim)',
  },
  {
    arabic: 'سَوُّوا صُفُوفَكُمْ فَإِنَّ تَسْوِيَةَ الصَّفِّ مِنْ تَمَامِ الصَّلَاةِ',
    translation:
      'Luruskan dan rapatkan shaf kalian, karena lurusnya shaf termasuk kesempurnaan sholat. (HR. Bukhari & Muslim)',
  },
  {
    arabic: 'حَافِظُوا عَلَى الصَّلَوَاتِ وَالصَّلَاةِ الْوُسْطَىٰ',
    translation:
      'Peliharalah semua sholat(mu), dan (peliharalah) sholat wusthaa (Ashar). (QS. Al-Baqarah: 238)',
  },
];

function formatSeconds(totalSec: number): string {
  const s = Math.max(0, Math.floor(totalSec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export const MosqueDisplayModal: React.FC<MosqueDisplayModalProps> = ({
  open,
  onClose,
  locationName,
  timezoneLabel,
  timings,
  nextPrayer,
  iqamahOffsets,
  hijriDateText,
  gregorianDateText,
  pasaranText,
}) => {
  const [now, setNow] = useState<Date>(() => new Date());
  const [slideIdx, setSlideIdx] = useState<number>(0);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const wakeLockRef = useRef<{ release?: () => Promise<void> } | null>(null);

  useEffect(() => {
    if (!open) return;
    let active = true;
    const reqWake = async () => {
      try {
        const nav = navigator as unknown as {
          wakeLock?: { request: (type: 'screen') => Promise<{ release?: () => Promise<void> }> };
        };
        if (nav.wakeLock) {
          const sentinel = await nav.wakeLock.request('screen');
          if (active) wakeLockRef.current = sentinel;
          else await sentinel.release?.();
        }
      } catch {
        // ignore
      }
    };
    reqWake();

    const clockId = window.setInterval(() => setNow(new Date()), 1000);
    const slideId = window.setInterval(() => {
      setSlideIdx((i) => (i + 1) % WISDOM_SLIDES.length);
    }, 12000);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    window.addEventListener('keydown', onKey);
    document.addEventListener('fullscreenchange', onFsChange);

    return () => {
      active = false;
      window.clearInterval(clockId);
      window.clearInterval(slideId);
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('fullscreenchange', onFsChange);
      wakeLockRef.current?.release?.().catch(() => undefined);
      wakeLockRef.current = null;
      if (document.fullscreenElement) {
        document.exitFullscreen?.().catch(() => undefined);
      }
    };
  }, [open, onClose]);

  const activeIqamah = useMemo(
    () => computeActiveIqamahWindow(timings, iqamahOffsets, now),
    [timings, iqamahOffsets, now]
  );

  if (!open) return null;

  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const ss = String(now.getSeconds()).padStart(2, '0');

  const cards: Array<{ key: WajibPrayerKey | 'Imsak'; label: string; time: string }> = [
    { key: 'Imsak', label: 'IMSAK', time: timings?.Imsak || '--:--' },
    { key: 'Fajr', label: 'SUBUH', time: timings?.Fajr || '--:--' },
    { key: 'Dhuhr', label: 'DZUHUR', time: timings?.Dhuhr || '--:--' },
    { key: 'Asr', label: 'ASHAR', time: timings?.Asr || '--:--' },
    { key: 'Maghrib', label: 'MAGHRIB', time: timings?.Maghrib || '--:--' },
    { key: 'Isha', label: 'ISYA', time: timings?.Isha || '--:--' },
  ];

  const slide = WISDOM_SLIDES[slideIdx];

  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await document.documentElement.requestFullscreen();
      }
    } catch {
      // ignore unsupported fullscreen in iframe
    }
  };

  return (
    <div
      className="fixed inset-0 z-[120] flex flex-col justify-between overflow-y-auto bg-slate-950 px-5 py-5 text-white sm:px-8 sm:py-6"
      role="dialog"
      aria-modal="true"
      aria-label="Mode Papan Jadwal Sholat Masjid"
    >
      {/* Ambient top hairline */}
      <div className="pointer-events-none fixed inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-500 via-amber-300 to-emerald-500" />

      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-emerald-300">
            Jadwal Sholat Masjid
          </p>
          <h2 className="truncate text-lg font-bold tracking-tight text-white sm:text-2xl">
            {locationName || 'Lokasi Saat Ini'}
          </h2>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right">
            <p className="text-xs font-semibold text-amber-200 sm:text-sm">{hijriDateText}</p>
            <p className="text-[11px] text-slate-300 sm:text-xs">
              {gregorianDateText}
              {pasaranText ? ` · ${pasaranText}` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={toggleFullscreen}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-slate-200 transition hover:bg-white/15"
            aria-label={isFullscreen ? 'Keluar layar penuh' : 'Layar penuh'}
          >
            {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-slate-200 transition hover:bg-white/15"
            aria-label="Tutup mode masjid"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Hero Clock + Live Countdown / Iqamah Takeover */}
      <main className="my-6 flex flex-col items-center justify-center gap-5 text-center sm:flex-row sm:justify-around sm:gap-8">
        <div className="flex items-baseline gap-2">
          <span className="text-6xl font-extrabold tracking-tight text-white tabular-nums sm:text-8xl lg:text-9xl">
            {hh}:{mm}
          </span>
          <div className="flex flex-col items-start">
            <span className="text-2xl font-bold text-emerald-300 tabular-nums sm:text-4xl">
              {ss}
            </span>
            <span className="text-xs font-bold uppercase tracking-widest text-slate-400">
              {timezoneLabel || 'WIB'}
            </span>
          </div>
        </div>

        <div
          className={`w-full max-w-sm rounded-3xl border px-6 py-5 text-center sm:w-auto sm:min-w-[290px] ${
            activeIqamah
              ? 'border-amber-300/60 bg-amber-400/15'
              : 'border-emerald-400/40 bg-emerald-500/10'
          }`}
        >
          {activeIqamah ? (
            <>
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-amber-200">
                Menuju Iqamah {activeIqamah.label}
              </p>
              <p className="mt-1.5 text-5xl font-extrabold tracking-tight text-amber-300 tabular-nums sm:text-6xl">
                {formatSeconds(activeIqamah.remainingSeconds)}
              </p>
              <p className="mt-1 text-xs text-amber-100/80">
                Iqamah pukul {activeIqamah.iqamahTimeStr} · Luruskan &amp; rapatkan shaf
              </p>
            </>
          ) : (
            <>
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-emerald-300">
                Menuju {nextPrayer?.label || 'Sholat Berikutnya'}
              </p>
              <p className="mt-1.5 text-4xl font-extrabold tracking-tight text-white tabular-nums sm:text-5xl">
                {nextPrayer?.countdown || '--:--:--'}
              </p>
              <p className="mt-1 text-xs text-slate-300 tabular-nums">
                Waktu {nextPrayer?.label || '--'} pukul {nextPrayer?.timeStr || '--:--'}
              </p>
            </>
          )}
        </div>
      </main>

      {/* 6 Horizontal Prayer Cards */}
      <section className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6 sm:gap-3">
        {cards.map((card) => {
          const isIqamahActive = activeIqamah?.key === card.key;
          const isNext = !activeIqamah && nextPrayer?.key === card.key;
          return (
            <div
              key={card.key}
              className={`flex flex-col items-center justify-center rounded-2xl border px-3 py-4 text-center transition ${
                isIqamahActive
                  ? 'border-amber-300 bg-amber-400/20 shadow-lg shadow-amber-950/40'
                  : isNext
                    ? 'border-emerald-400 bg-emerald-500/20 shadow-lg shadow-emerald-950/40'
                    : 'border-white/10 bg-white/[0.04]'
              }`}
            >
              <span
                className={`text-xs font-bold tracking-[0.16em] ${
                  isIqamahActive ? 'text-amber-200' : isNext ? 'text-emerald-200' : 'text-slate-400'
                }`}
              >
                {card.label}
              </span>
              <span
                className={`mt-1.5 text-3xl font-extrabold tabular-nums sm:text-4xl ${
                  isIqamahActive ? 'text-amber-300' : isNext ? 'text-white' : 'text-slate-100'
                }`}
              >
                {card.time}
              </span>
              {isIqamahActive && (
                <span className="mt-1 text-[10px] font-bold uppercase tracking-wider text-amber-200">
                  Iqamah
                </span>
              )}
              {isNext && (
                <span className="mt-1 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                  Berikutnya
                </span>
              )}
            </div>
          );
        })}
      </section>

      {/* Rotating Wisdom Footer */}
      <footer className="mt-5 rounded-2xl border border-white/10 bg-white/[0.03] px-5 py-4 text-center">
        <p className="font-arabic text-xl leading-loose text-amber-200 sm:text-2xl" dir="rtl">
          {slide.arabic}
        </p>
        <p className="mx-auto mt-1 max-w-3xl text-xs leading-relaxed text-slate-300 sm:text-sm">
          {slide.translation}
        </p>
      </footer>
    </div>
  );
};
