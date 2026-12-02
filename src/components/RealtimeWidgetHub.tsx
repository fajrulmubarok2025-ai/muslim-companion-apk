import React, { useEffect, useState } from 'react';
import {
  BellRing,
  CheckCircle2,
  Circle,
  Compass,
  Droplets,
  LayoutGrid,
  RefreshCw,
  Wind,
  X,
} from 'lucide-react';
import type {
  DailyIbadahState,
  PrayerTimings,
  WajibPrayerKey,
} from '../types/app';
import { isNativeAndroidApk } from '../utils/notifications';
import { computeNextPrayer } from '../utils/prayerClock';
import type { WeatherInfo } from '../utils/weather';
import { WeatherIcon } from './WeatherIcon';

interface RealtimeWidgetHubProps {
  locationName: string;
  regionTimezoneLabel?: string;
  hijriText: string;
  timings: PrayerTimings | null;
  dailyIbadah: DailyIbadahState;
  qiblaBearing: number;
  handsFreeDzikirActive?: boolean;
  weather: WeatherInfo | null;
  weatherLoading?: boolean;
  onRefreshWeather: () => void;
  onTogglePrayerDone: (key: WajibPrayerKey) => void;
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

export const RealtimeWidgetHub: React.FC<RealtimeWidgetHubProps> = React.memo(
  ({
    locationName,
    regionTimezoneLabel,
    hijriText,
    timings,
    dailyIbadah,
    qiblaBearing,
    handsFreeDzikirActive = false,
    weather,
    weatherLoading = false,
    onRefreshWeather,
    onTogglePrayerDone,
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

    const weatherPreviewText = weather
      ? `Cuaca: ${weather.tempC}°C · ${weather.description} · Lembap ${weather.humidity}%`
      : 'Cuaca: Memuat kondisi sekitar...';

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

        {/* 5 Wajib Prayer Completion Quick Toggle */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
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
        </div>

        {/* Home Screen Widget Preview & Sync Modal */}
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

              {/* Live 4x2 Android Home Widget Preview (Synced with widget_prayer_home.xml) */}
              <div className="rounded-2xl bg-gradient-to-br from-emerald-950 via-slate-900 to-[#090f1d] border border-emerald-700/40 p-3.5 text-white space-y-2.5 shadow-lg">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 space-y-0.5">
                    <div className="text-xs font-bold text-emerald-50 truncate">
                      {locationName}
                      {regionTimezoneLabel ? ` · ${regionTimezoneLabel}` : ''}
                    </div>
                    <div className="text-[11px] text-emerald-300 truncate">{hijriText}</div>
                    <div className="text-[11px] text-sky-200 truncate flex items-center gap-1.5">
                      {weather && <WeatherIcon kind={weather.kind} className="w-3.5 h-3.5 shrink-0" />}
                      <span className="truncate tabular-nums">{weatherPreviewText}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onRefreshWeather}
                    className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 border border-emerald-400/25 text-[10px] font-bold text-emerald-50 shrink-0"
                  >
                    Segarkan
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white/10 border border-emerald-400/25">
                  <span className="text-xs font-bold text-emerald-100">
                    {nextPrayer ? `Berikutnya: ${nextPrayer.label}` : 'Jadwal Sholat Hari Ini'}
                  </span>
                  <span className="text-sm font-extrabold tabular-nums text-amber-200">
                    {nextPrayer ? nextPrayer.timeStr : '--:--'}
                  </span>
                </div>

                <div className="grid grid-cols-5 gap-1">
                  {WAJIB_LIST.map((w) => {
                    const active = nextPrayer?.key === w.key;
                    return (
                      <div
                        key={w.key}
                        className={`rounded-lg py-1.5 px-1 text-center border ${
                          active
                            ? 'bg-emerald-600/85 border-emerald-400 text-white'
                            : 'bg-white/10 border-emerald-400/20 text-slate-200'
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
                  Cara menampilkan di layar depan HP Android (setelah terpasang sebagai APK):
                </p>
                <ol className="list-decimal list-inside space-y-1">
                  <li>Tekan dan tahan area kosong di layar depan (Home Screen) HP Android.</li>
                  <li>Pilih menu <strong>Widget</strong> lalu cari <strong>Muslim Companion</strong>.</li>
                  <li>Seret widget <strong>Jadwal Sholat</strong> (kini lengkap dengan info cuaca) ke layar depan.</li>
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
                  {inApk ? 'Sinkronkan ke Widget Layar Depan' : 'Sinkronkan Jadwal & Cuaca Widget'}
                </span>
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }
);
