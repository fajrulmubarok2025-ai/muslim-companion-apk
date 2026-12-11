import React, { useEffect, useMemo, useState } from 'react';
import {
  BellRing,
  CheckCircle2,
  Circle,
  Compass,
  Droplets,
  Flame,
  LayoutGrid,
  RefreshCw,
  Wind,
  X,
} from 'lucide-react';
import type {
  DailyIbadahState,
  PrayerTimings,
  SunnahIbadahKey,
  WajibPrayerKey,
} from '../types/app';
import { DAYS_ID, getHijriDate, getPasaran } from '../utils/hijriCalendar';
import { isNativeAndroidApk } from '../utils/notifications';
import { computeNextPrayer, getTimezoneLabel, isValidHHMM } from '../utils/prayerClock';
import { getWeeklyIbadahStats } from '../utils/storage';
import type { WeatherInfo } from '../utils/weather';
import { WeatherIcon } from './WeatherIcon';

interface RealtimeWidgetHubProps {
  locationName: string;
  regionTimezoneLabel?: string;
  hijriOffset: number;
  timings: PrayerTimings | null;
  dailyIbadah: DailyIbadahState;
  qiblaBearing: number;
  handsFreeDzikirActive?: boolean;
  weather: WeatherInfo | null;
  weatherLoading?: boolean;
  onRefreshWeather: () => void;
  onTogglePrayerDone: (key: WajibPrayerKey) => void;
  onToggleSunnahDone: (key: SunnahIbadahKey) => void;
  onOpenPushCenter: () => void;
  onSyncHomeWidget: () => void;
}

const WAJIB_LIST: Array<{ key: WajibPrayerKey; label: string }> = [
  { key: 'Fajr', label: 'Subuh' },
  { key: 'Dhuhr', label: 'Dzuhur' },
  { key: 'Asr', label: 'Ashar' },
  { key: 'Maghrib', label: 'Maghrib' },
  { key: 'Isha', label: 'Isya' },
];

const SUNNAH_LIST: Array<{ key: SunnahIbadahKey; label: string }> = [
  { key: 'dhuha', label: 'Sholat Dhuha' },
  { key: 'tahajud', label: 'Tahajud' },
  { key: 'rawatib', label: 'Sunnah Rawatib' },
];

export const RealtimeWidgetHub: React.FC<RealtimeWidgetHubProps> = React.memo(
  ({
    locationName,
    regionTimezoneLabel,
    hijriOffset,
    timings,
    dailyIbadah,
    qiblaBearing,
    handsFreeDzikirActive = false,
    weather,
    weatherLoading = false,
    onRefreshWeather,
    onTogglePrayerDone,
    onToggleSunnahDone,
    onOpenPushCenter,
    onSyncHomeWidget,
  }) => {
    const [widgetModalOpen, setWidgetModalOpen] = useState(false);
    const [now, setNow] = useState(() => new Date());

    useEffect(() => {
      const id = window.setInterval(() => setNow(new Date()), 1000);
      const onVis = () => {
        if (document.visibilityState === 'visible') setNow(new Date());
      };
      document.addEventListener('visibilitychange', onVis);
      return () => {
        window.clearInterval(id);
        document.removeEventListener('visibilitychange', onVis);
      };
    }, []);

    const nextPrayer = computeNextPrayer(timings, now);
    const completedCount = WAJIB_LIST.filter((w) => dailyIbadah.prayersDone[w.key]).length;
    const pct = nextPrayer ? Math.min(100, Math.max(0, nextPrayer.progressPercent)) : 0;
    const radius = 34;
    const circumference = 2 * Math.PI * radius;
    const dashOffset = circumference - (pct / 100) * circumference;
    const inApk = isNativeAndroidApk();

    const weeklyStats = useMemo(() => getWeeklyIbadahStats(dailyIbadah), [dailyIbadah]);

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
    const tzLabel = regionTimezoneLabel || getTimezoneLabel();
    const clockStr = `${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes()
    ).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;

    return (
      <div className="h-full rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 flex flex-col justify-between gap-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Pelacakan Real-Time · Ibadah &amp; Cuaca
            </p>
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 mt-0.5 truncate">
              {nextPrayer
                ? `Menuju ${nextPrayer.label} (${nextPrayer.timeStr})`
                : 'Memuat jadwal sholat'}
            </h3>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setWidgetModalOpen(true)}
              className="min-h-[44px] px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs font-semibold flex items-center gap-1.5 hover:bg-slate-200 dark:hover:bg-slate-700 active:scale-95 transition-all whitespace-nowrap"
            >
              <LayoutGrid className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>Widget Depan</span>
            </button>
            <button
              type="button"
              onClick={onOpenPushCenter}
              className="min-h-[44px] px-3.5 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/70 text-xs font-semibold flex items-center gap-1.5 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 active:scale-95 transition-all whitespace-nowrap"
            >
              <BellRing className="w-4 h-4" />
              <span>Push Instan</span>
            </button>
          </div>
        </div>

        {/* Countdown Progress Ring + Metadata */}
        <div className="flex items-center gap-4">
          <div className="relative w-20 h-20 shrink-0 flex items-center justify-center">
            <svg className="w-20 h-20 -rotate-90" viewBox="0 0 84 84" aria-hidden="true">
              <circle
                cx="42"
                cy="42"
                r={radius}
                fill="none"
                stroke="currentColor"
                strokeWidth="7"
                className="text-slate-200 dark:text-slate-800"
              />
              <circle
                cx="42"
                cy="42"
                r={radius}
                fill="none"
                stroke="currentColor"
                strokeWidth="7"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className="text-emerald-600 dark:text-emerald-400 transition-all duration-500"
              />
            </svg>
            <span className="absolute text-sm font-bold tabular-nums text-slate-900 dark:text-slate-100">
              {Math.round(pct)}%
            </span>
          </div>

          <div className="flex-1 min-w-0 space-y-1">
            <div className="text-2xl font-extrabold tabular-nums text-emerald-700 dark:text-emerald-400 tracking-tight">
              {nextPrayer ? nextPrayer.countdown : '--:--:--'}
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              {nextPrayer
                ? `Sejak ${nextPrayer.prevLabel} ${nextPrayer.prevTimeStr} · Sholat selesai ${completedCount}/5`
                : 'Menghitung interval waktu sholat'}
            </p>
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500 dark:text-slate-400 pt-0.5">
              <span className="tabular-nums">
                Dzikir: {dailyIbadah.dzikirToday}x
                {handsFreeDzikirActive ? ' · Sensor Aktif' : ''}
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Compass className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                Kiblat {qiblaBearing.toFixed(1)}°
              </span>
            </div>
          </div>
        </div>

        {/* Live Weather Strip */}
        <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/90 dark:border-slate-700/70 px-3.5 py-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-slate-900 dark:bg-slate-950 flex items-center justify-center shrink-0">
              {weather ? (
                <WeatherIcon kind={weather.kind} className="w-5 h-5" />
              ) : (
                <RefreshCw
                  className={`w-4 h-4 text-slate-300 ${weatherLoading ? 'animate-spin' : ''}`}
                />
              )}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-slate-100">
                {weather ? (
                  <>
                    <span className="text-sm font-extrabold tabular-nums">{weather.tempC}°C</span>
                    <span>{weather.description}</span>
                    <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 hidden sm:inline tabular-nums">
                      (Terasa {weather.feelsLikeC}°C)
                    </span>
                  </>
                ) : (
                  <span>{weatherLoading ? 'Mengambil prakiraan cuaca...' : 'Cuaca belum dimuat'}</span>
                )}
              </div>
              {weather && (
                <div className="flex flex-wrap items-center gap-x-2.5 text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                  <span className="inline-flex items-center gap-1">
                    <Droplets className="w-3 h-3 text-sky-500" />
                    Lembap {weather.humidity}%
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1">
                    <Wind className="w-3 h-3 text-teal-500" />
                    Angin {weather.windKmh} km/j
                  </span>
                </div>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onRefreshWeather}
            disabled={weatherLoading}
            aria-label="Segarkan data cuaca"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0 active:scale-95 transition-all"
          >
            <RefreshCw className={`w-4 h-4 ${weatherLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        {/* 5 Wajib Prayer Completion Quick Toggle + Sunnah & Weekly Streak */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
          <div className="grid grid-cols-5 gap-1.5">
            {WAJIB_LIST.map((item) => {
              const done = dailyIbadah.prayersDone[item.key];
              const timeVal = timings?.[item.key] || '--:--';
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => onTogglePrayerDone(item.key)}
                  className={`min-h-[50px] px-1.5 py-2 rounded-xl border text-center flex flex-col items-center justify-center gap-0.5 active:scale-95 transition-all ${
                    done
                      ? 'bg-emerald-600 text-white border-emerald-600 dark:bg-emerald-600 dark:border-emerald-500'
                      : 'bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-1 text-[11px] font-semibold">
                    {done ? (
                      <CheckCircle2 className="w-3 h-3 shrink-0" />
                    ) : (
                      <Circle className="w-3 h-3 shrink-0 opacity-60" />
                    )}
                    <span className="truncate">{item.label}</span>
                  </div>
                  <span
                    className={`text-[10px] tabular-nums ${
                      done ? 'text-emerald-100' : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {timeVal}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Sunnah Quick Toggles */}
          <div className="flex flex-wrap items-center gap-1.5">
            {SUNNAH_LIST.map((s) => {
              const active = Boolean(dailyIbadah.sunnahDone?.[s.key]);
              return (
                <button
                  key={s.key}
                  type="button"
                  onClick={() => onToggleSunnahDone(s.key)}
                  className={`flex-1 min-w-[96px] min-h-[36px] px-2.5 py-1 rounded-lg border text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                    active
                      ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-400 text-amber-800 dark:text-amber-300'
                      : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {active ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                  ) : (
                    <Circle className="w-3.5 h-3.5 opacity-50 shrink-0" />
                  )}
                  <span className="truncate">{s.label}</span>
                </button>
              );
            })}
          </div>

          {/* 7-Day Worship Streak Strip */}
          <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800/80 text-[11px]">
            <div className="flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-300 shrink-0">
              <Flame
                className={`w-3.5 h-3.5 ${
                  weeklyStats.streakDays > 0 ? 'text-amber-500' : 'text-slate-400'
                }`}
              />
              <span className="tabular-nums">
                Streak: {weeklyStats.streakDays} hari
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              {weeklyStats.days.map((d) => (
                <div key={d.dateKey} className="flex flex-col items-center gap-0.5" title={`${d.shortLabel}: ${d.wajibCount}/5 sholat`}>
                  <div className="w-4 h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        d.wajibCount === 5
                          ? 'bg-emerald-500'
                          : d.wajibCount > 0
                            ? 'bg-amber-400'
                            : 'bg-transparent'
                      }`}
                      style={{ width: `${(d.wajibCount / 5) * 100}%` }}
                    />
                  </div>
                  <span
                    className={`text-[9px] tabular-nums ${
                      d.isToday
                        ? 'font-bold text-emerald-700 dark:text-emerald-400'
                        : 'text-slate-400 dark:text-slate-500'
                    }`}
                  >
                    {d.shortLabel}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Home Screen Widget Preview & Sync Modal (Matched to Dashboard Hero + 5 Prayers) */}
        {widgetModalOpen && (
          <div
            className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Widget Layar Depan HP"
            onClick={() => setWidgetModalOpen(false)}
          >
            <div
              className="w-full sm:max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-t-3xl sm:rounded-2xl p-5 space-y-4 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <LayoutGrid className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                  <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                    Widget Layar Depan (Home Screen)
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setWidgetModalOpen(false)}
                  aria-label="Tutup widget depan"
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Dashboard-Grade Home Screen Widget Preview */}
              <div className="rounded-2xl bg-gradient-to-br from-emerald-800 via-teal-800 to-emerald-950 border border-emerald-500/35 p-4 text-white space-y-2.5 shadow-lg">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-2xl font-extrabold tabular-nums tracking-tight leading-none">
                        {clockStr}
                      </span>
                      {tzLabel && (
                        <span className="text-[11px] font-bold text-emerald-200/90">
                          {tzLabel}
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-emerald-50 font-medium mt-1 truncate">
                      {now.toLocaleDateString('id-ID', {
                        weekday: 'long',
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric',
                      })}
                    </div>
                    <div className="text-[10px] text-emerald-200/90 truncate">{locationName}</div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="text-[10px] text-emerald-200/85">
                      {afterMaghrib ? 'Malam Hijriah' : 'Kalender Hijriah'}
                    </div>
                    <div className="text-xs font-extrabold text-amber-200 tabular-nums">
                      {hijriHero.day} {hijriHero.monthName} {hijriHero.year} H
                    </div>
                    <div className="text-[10px] text-emerald-100/90">
                      {DAYS_ID[refPasaranDate.getDay()]} {getPasaran(refPasaranDate)}
                    </div>
                  </div>
                </div>

                <div className="border-t border-white/15 pt-2 flex items-center justify-between gap-2 text-[11px]">
                  <button
                    type="button"
                    onClick={onRefreshWeather}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/20 border border-white/20 text-[11px] font-semibold transition-colors max-w-[175px]"
                  >
                    {weather ? (
                      <>
                        <WeatherIcon kind={weather.kind} className="w-3.5 h-3.5 shrink-0" />
                        <span className="font-bold tabular-nums shrink-0">{weather.tempC}°C</span>
                        <span className="text-emerald-100 truncate">{weather.description}</span>
                      </>
                    ) : (
                      <span className="text-emerald-100">Cuaca · Segarkan</span>
                    )}
                    <RefreshCw
                      className={`w-3 h-3 text-emerald-200 shrink-0 ${
                        weatherLoading ? 'animate-spin' : ''
                      }`}
                    />
                  </button>

                  <span className="font-bold text-amber-200 tabular-nums shrink-0">
                    {nextPrayer ? `${nextPrayer.label} ${nextPrayer.timeStr}` : 'Hari Ini'}
                  </span>
                </div>

                <div className="grid grid-cols-5 gap-1 pt-0.5">
                  {WAJIB_LIST.map((w) => {
                    const active = nextPrayer?.key === w.key;
                    return (
                      <div
                        key={w.key}
                        className={`rounded-lg py-1.5 px-1 text-center border ${
                          active
                            ? 'bg-emerald-600/90 border-emerald-300 text-white'
                            : 'bg-white/10 border-emerald-400/25 text-emerald-50'
                        }`}
                      >
                        <div className="text-[10px] opacity-85">{w.label}</div>
                        <div className="text-[11px] font-bold tabular-nums mt-0.5">
                          {timings?.[w.key] || '--:--'}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="text-xs text-slate-600 dark:text-slate-300 space-y-1.5 leading-relaxed">
                <p className="font-semibold text-slate-900 dark:text-slate-100">
                  Cara memasang widget di layar depan HP Android:
                </p>
                <ol className="list-decimal list-inside space-y-1">
                  <li>Tekan dan tahan area kosong di layar depan (Home Screen) HP Android.</li>
                  <li>Pilih menu <strong>Widget</strong> lalu cari <strong>Muslim Companion</strong>.</li>
                  <li>Seret widget <strong>Jadwal Sholat, Jam &amp; Cuaca</strong> ke layar depan.</li>
                </ol>
              </div>

              <button
                type="button"
                onClick={() => {
                  onSyncHomeWidget();
                  if (inApk) setWidgetModalOpen(false);
                }}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold flex items-center justify-center gap-2"
              >
                <RefreshCw className="w-4 h-4" />
                <span>
                  {inApk ? 'Sinkronkan ke Widget Layar Depan' : 'Sinkronkan Jam, Cuaca & Widget'}
                </span>
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }
);
