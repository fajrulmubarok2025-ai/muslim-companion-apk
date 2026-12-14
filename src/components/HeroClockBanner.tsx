import React from 'react';
import { RefreshCw } from 'lucide-react';
import type { PrayerTimings } from '../types/app';
import {
  DAYS_ID,
  getHijriDate,
  getNextIslamicMilestone,
  getPasaran,
} from '../utils/hijriCalendar';
import {
  computeNextPrayer,
  getTimezoneLabel,
  isValidHHMM,
} from '../utils/prayerClock';
import { useLiveClock } from '../utils/useLiveClock';
import type { WeatherInfo } from '../utils/weather';
import { WeatherIcon } from './WeatherIcon';

interface HeroClockBannerProps {
  timings: PrayerTimings | null;
  hijriOffset: number;
  regionTimezoneLabel?: string;
  weather: WeatherInfo | null;
  weatherLoading?: boolean;
  onRefreshWeather: () => void;
}

export const HeroClockBanner: React.FC<HeroClockBannerProps> = React.memo(
  ({
    timings,
    hijriOffset,
    regionTimezoneLabel,
    weather,
    weatherLoading = false,
    onRefreshWeather,
  }) => {
    const now = useLiveClock(true);

    let afterMaghrib = false;
    if (isValidHHMM(timings?.Maghrib)) {
      const [mh, mm] = timings.Maghrib.split(':').map(Number);
      if (now.getHours() * 60 + now.getMinutes() >= mh * 60 + mm) {
        afterMaghrib = true;
      }
    }

    const hijriHero = getHijriDate(now, hijriOffset, afterMaghrib ? 1 : 0);
    const refPasaranDate = afterMaghrib
      ? new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
      : now;
    const nextMilestone = getNextIslamicMilestone(now, hijriOffset);
    const nextPrayer = computeNextPrayer(timings, now);
    const tzLabel = regionTimezoneLabel || getTimezoneLabel();
    const clockStr = `${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes()
    ).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;

    return (
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-800 via-teal-800 to-emerald-950 dark:from-emerald-900 dark:via-teal-950 dark:to-slate-950 text-white px-4 py-3.5 sm:px-6 sm:py-4.5 border border-emerald-600/35 shadow-sm space-y-3">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -right-20 w-56 h-56 rounded-full bg-emerald-400/10 blur-2xl"
        />
        {/* Subtle 8-point Islamic geometric lattice accent */}
        <svg
          aria-hidden="true"
          viewBox="0 0 160 160"
          className="pointer-events-none absolute -right-4 -bottom-6 w-36 h-36 sm:w-44 sm:h-44 text-white/[0.06]"
          fill="none"
        >
          <g stroke="currentColor" strokeWidth="1.2">
            <rect x="35" y="35" width="90" height="90" rx="2" />
            <rect x="35" y="35" width="90" height="90" rx="2" transform="rotate(45 80 80)" />
            <circle cx="80" cy="80" r="32" />
            <circle cx="80" cy="80" r="62" strokeDasharray="3 4" />
          </g>
        </svg>

        {/* Top Row: Live Digital Clock + Date (Left) | Hijri + Pasaran (Right) */}
        <div className="relative flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-baseline gap-2">
              <span className="font-mono text-3xl sm:text-4xl font-extrabold tabular-nums tracking-tight leading-none">
                {clockStr}
              </span>
              {tzLabel && (
                <span className="text-[11px] sm:text-xs font-bold text-emerald-200/90 tracking-wider uppercase">
                  {tzLabel}
                </span>
              )}
            </div>
            <div className="text-xs sm:text-sm text-emerald-100/95 mt-1.5 font-medium truncate">
              {now.toLocaleDateString('id-ID', {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              })}
            </div>
          </div>

          <div className="text-right shrink-0">
            <div className="text-[10px] sm:text-[11px] uppercase tracking-wider text-emerald-200/80 font-semibold">
              {afterMaghrib ? 'Malam Hijriah' : 'Kalender Hijriah'}
            </div>
            <div className="text-xs sm:text-base font-extrabold text-amber-200 tabular-nums mt-0.5">
              {hijriHero.day} {hijriHero.monthName} {hijriHero.year} H
            </div>
            <div className="text-[11px] sm:text-xs text-emerald-100/90 mt-0.5">
              {DAYS_ID[refPasaranDate.getDay()]} {getPasaran(refPasaranDate)}
            </div>
          </div>
        </div>

        {/* Bottom Metadata Row: Weather + Milestone + Next Prayer Countdown */}
        <div className="relative flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-white/15 text-xs">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onRefreshWeather}
              title="Perbarui prakiraan cuaca lokasi saat ini"
              className="min-h-[34px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/15 border border-white/15 text-[11px] transition-colors shrink-0 max-w-[170px] sm:max-w-none"
            >
              {weather ? (
                <>
                  <WeatherIcon kind={weather.kind} className="w-3.5 h-3.5 shrink-0" />
                  <span className="font-bold tabular-nums text-white shrink-0">{weather.tempC}°C</span>
                  <span className="text-emerald-100 truncate">{weather.description}</span>
                </>
              ) : (
                <span className="text-emerald-100 truncate">
                  {weatherLoading ? 'Cuaca...' : 'Cuaca'}
                </span>
              )}
              <RefreshCw
                className={`w-3 h-3 text-emerald-200/80 shrink-0 ${
                  weatherLoading ? 'animate-spin' : ''
                }`}
                aria-hidden="true"
              />
            </button>
            {nextMilestone && (
              <span className="text-emerald-100/85 truncate hidden md:inline">
                · {nextMilestone}
              </span>
            )}
          </div>

          <span className="font-mono font-bold text-amber-200 tabular-nums shrink-0 truncate">
            {nextPrayer
              ? `${nextPrayer.label} ${nextPrayer.timeStr} (${nextPrayer.countdown})`
              : 'Memuat...'}
          </span>
        </div>
      </section>
    );
  }
);
