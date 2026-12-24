import React, { useMemo } from 'react';
import { BookOpen, Maximize2, RefreshCw } from 'lucide-react';
import type { PrayerTimings } from '../types/app';
import {
  DAYS_ID,
  formatDateKey,
  getHijriDate,
  getNextIslamicMilestone,
  getPasaran,
} from '../utils/hijriCalendar';
import {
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
  onOpenAlKahfi?: () => void;
  onOpenBedsideClock?: () => void;
}

export const HeroClockBanner: React.FC<HeroClockBannerProps> = React.memo(
  ({
    timings,
    hijriOffset,
    regionTimezoneLabel,
    weather,
    weatherLoading = false,
    onRefreshWeather,
    onOpenAlKahfi,
    onOpenBedsideClock,
  }) => {
    const now = useLiveClock(true);
    const dayKey = formatDateKey(now);

    let afterMaghrib = false;
    if (isValidHHMM(timings?.Maghrib)) {
      const [mh, mm] = timings.Maghrib.split(':').map(Number);
      if (now.getHours() * 60 + now.getMinutes() >= mh * 60 + mm) {
        afterMaghrib = true;
      }
    }

    const { hijriHero, nextMilestone, pasaranLabel } = useMemo(() => {
      const refDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const refPasaran = afterMaghrib
        ? new Date(refDate.getFullYear(), refDate.getMonth(), refDate.getDate() + 1)
        : refDate;
      return {
        hijriHero: getHijriDate(refDate, hijriOffset, afterMaghrib ? 1 : 0),
        nextMilestone: getNextIslamicMilestone(refDate, hijriOffset),
        pasaranLabel: `${DAYS_ID[refPasaran.getDay()]} ${getPasaran(refPasaran)}`,
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [dayKey, afterMaghrib, hijriOffset]);

    const isFridayDay = now.getDay() === 5 && !afterMaghrib;
    const tzLabel = regionTimezoneLabel || getTimezoneLabel();
    const clockStr = `${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes()
    ).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;

    const nowMin = now.getHours() * 60 + now.getMinutes();
    const parseMin = (hhmm?: string): number | null => {
      if (!isValidHHMM(hhmm)) return null;
      const [h, m] = hhmm.split(':').map(Number);
      return h * 60 + m;
    };
    const fajrMin = parseMin(timings?.Fajr) ?? 270;
    const sunriseMin = parseMin(timings?.Sunrise) ?? 350;
    const asrMin = parseMin(timings?.Asr) ?? 915;
    const maghribMin = parseMin(timings?.Maghrib) ?? 1080;
    const ishaMin = parseMin(timings?.Isha) ?? 1155;
    const skyPhaseClass =
      nowMin >= fajrMin && nowMin < sunriseMin + 30
        ? 'hero-sky-fajar'
        : nowMin >= sunriseMin + 30 && nowMin < asrMin + 30
          ? 'hero-sky-siang'
          : nowMin >= asrMin + 30 && nowMin < Math.min(ishaMin, maghribMin + 45)
            ? 'hero-sky-senja'
            : 'hero-sky-malam';

    return (
      <section className="hero-accent-bg relative overflow-hidden rounded-2xl text-white px-4 py-3.5 sm:px-6 sm:py-4.5 border border-emerald-500/30 shadow-sm space-y-3">
        <div
          aria-hidden="true"
          className={`hero-sky-tint pointer-events-none absolute inset-0 ${skyPhaseClass}`}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -right-20 w-56 h-56 rounded-full bg-white/10 blur-2xl"
        />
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
              {onOpenBedsideClock && (
                <button
                  type="button"
                  onClick={onOpenBedsideClock}
                  aria-label="Buka mode jam meja layar penuh"
                  title="Mode Jam Meja (Layar Penuh)"
                  className="ml-0.5 inline-flex items-center justify-center w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 text-white/90 transition-colors"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                </button>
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
              {pasaranLabel}
            </div>
          </div>
        </div>

        {/* Bottom Metadata Row: Weather + Islamic Milestone */}
        <div className="relative flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-white/15 text-xs">
          <button
            type="button"
            onClick={onRefreshWeather}
            title="Perbarui prakiraan cuaca lokasi saat ini"
            className="min-h-[34px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/15 border border-white/15 text-[11px] transition-colors shrink-0 max-w-[190px] sm:max-w-none"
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
            <span className="text-[11px] sm:text-xs font-semibold text-amber-200/95 truncate max-w-full">
              {nextMilestone}
            </span>
          )}
        </div>

        {isFridayDay && onOpenAlKahfi && (
          <div className="relative flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/15 text-xs">
            <span className="text-amber-200 font-semibold">
              Berkah Hari Jumat · Sunnah membaca QS. Al-Kahfi &amp; bershalawat
            </span>
            <button
              type="button"
              onClick={onOpenAlKahfi}
              className="min-h-[32px] px-3 py-1 rounded-lg bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Baca Al-Kahfi</span>
            </button>
          </div>
        )}
      </section>
    );
  }
);

