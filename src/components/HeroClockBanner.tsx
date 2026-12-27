import React, { useMemo } from 'react';
import { motion } from 'motion/react';
import { Maximize2, RefreshCw } from 'lucide-react';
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

    const tzLabel = regionTimezoneLabel || getTimezoneLabel();
    const hmStr = `${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes()
    ).padStart(2, '0')}`;
    const secStr = String(now.getSeconds()).padStart(2, '0');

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
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
        className="hero-accent-bg relative overflow-hidden rounded-2xl text-white px-4 py-4 sm:px-6 sm:py-5 border border-emerald-500/25 shadow-sm space-y-3.5"
      >
        <div
          aria-hidden="true"
          className={`hero-sky-tint pointer-events-none absolute inset-0 ${skyPhaseClass}`}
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
        <div className="relative flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-baseline font-mono tabular-nums tracking-tight leading-none">
                <span className="text-3xl sm:text-4xl font-extrabold">{hmStr}</span>
                <span className="text-base sm:text-lg font-medium text-emerald-100/70 ml-0.5">
                  :{secStr}
                </span>
              </span>
              {tzLabel && (
                <span className="text-xs font-semibold text-emerald-100/85 tracking-wide">
                  {tzLabel}
                </span>
              )}
              {onOpenBedsideClock && (
                <motion.button
                  whileTap={{ scale: 0.94 }}
                  type="button"
                  onClick={onOpenBedsideClock}
                  aria-label="Buka mode jam meja layar penuh"
                  title="Mode Jam Meja (Layar Penuh)"
                  className="ml-0.5 inline-flex items-center justify-center min-w-[34px] min-h-[34px] rounded-lg bg-white/10 hover:bg-white/20 text-white/90 transition-colors shrink-0"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                </motion.button>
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
            <div className="text-[11px] sm:text-xs text-emerald-200/85 font-medium">
              {afterMaghrib ? 'Malam Hijriah' : 'Kalender Hijriah'}
            </div>
            <div className="text-sm sm:text-base font-bold text-amber-200 tabular-nums mt-0.5">
              {hijriHero.day} {hijriHero.monthName} {hijriHero.year} H
            </div>
            <div className="text-[11px] sm:text-xs text-emerald-100/85 mt-0.5">
              {pasaranLabel}
            </div>
          </div>
        </div>

        {/* Bottom Unified Metadata Row: Weather (Single Source) + Islamic Milestone */}
        <div className="relative flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-white/15 text-xs">
          <button
            type="button"
            onClick={onRefreshWeather}
            title="Perbarui prakiraan cuaca lokasi saat ini"
            className="min-h-[36px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/18 text-xs transition-colors shrink-0 max-w-full whitespace-nowrap"
          >
            {weather ? (
              <>
                <WeatherIcon kind={weather.kind} className="w-3.5 h-3.5 shrink-0" />
                <span className="font-bold tabular-nums text-white shrink-0">{weather.tempC}°C</span>
                <span className="text-emerald-50 truncate">{weather.description}</span>
                <span className="hidden sm:inline text-emerald-200/80 tabular-nums">
                  · {weather.humidity}% · {weather.windKmh} km/j
                </span>
              </>
            ) : (
              <span className="text-emerald-100 truncate">
                {weatherLoading ? 'Memuat cuaca...' : 'Cuaca'}
              </span>
            )}
            <RefreshCw
              className={`w-3 h-3 text-emerald-200/85 shrink-0 ${
                weatherLoading ? 'animate-spin' : ''
              }`}
              aria-hidden="true"
            />
          </button>

          {nextMilestone && (
            <span className="text-xs font-medium text-amber-200/95 truncate max-w-full">
              {nextMilestone}
            </span>
          )}
        </div>
      </motion.section>
    );
  }
);

