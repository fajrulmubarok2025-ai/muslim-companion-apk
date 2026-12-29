import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  AlignCenter,
  AlignLeft,
  BellRing,
  BookOpen,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Circle,
  Compass,
  Copy,
  Download,
  Flame,
  Globe2,
  ImageDown,
  ImagePlus,
  LayoutGrid,
  Loader2,
  Minus,
  Monitor,
  Moon,
  Navigation,
  Pin,
  Plus,
  RefreshCw,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Timer,
  Trash2,
  Volume2,
  VolumeX,
  Wallpaper,
  X,
} from 'lucide-react';
import type { DailyWisdomEntry } from '../data/dailyWisdom';
import { ASMAUL_HUSNA_LIST } from '../data/extraGuides';
import {
  FAMILY_CITY_PRESETS,
  REGIONAL_LANGUAGE_LABELS,
  getRegionalGreeting,
  getRegionalWisdomNote,
  speakIndonesianOrNative,
  stopSpeechPlayback,
} from '../data/regionalWisdom';
import type {
  DailyIbadahState,
  FamilyCityConfig,
  IqamahOffsets,
  LockscreenSafeZonePreset,
  LockscreenWallpaperConfig,
  LockscreenWallpaperLayout,
  LockscreenWallpaperScene,
  LockscreenWallpaperStatus,
  LockscreenWallpaperTarget,
  LockscreenWisdomConfig,
  PrayerTimings,
  QadhaPuasaTracker,
  QadhaSholatCounts,
  RegionalLanguage,
  SpeechRateOption,
  SunnahIbadahKey,
  WajibPrayerKey,
  WidgetDisplayPrefs,
  WidgetFontScale,
  WidgetStylePreset,
  WidgetThemeMode,
} from '../types/app';
import {
  DAYS_ID,
  getDaysUntilRamadhan,
  getFastingAndIslamicStatus,
  getHijriDate,
  getPasaran,
} from '../utils/hijriCalendar';
import { computeActiveIqamahWindow, computeWeeklyInsight } from '../utils/iqamah';
import { renderLockscreenWallpaperCanvas } from '../utils/lockscreenWallpaper';
import {
  type BgLocationDiagnostics,
  copyTextSafe,
  getNativeBgLocationDiagnostics,
  isNativeAndroidApk,
  openAndroidBatterySettings,
  openNativeLiveWallpaperPicker,
  pinNativeAndroidWidget,
  requestNativeBackgroundLocationPermission,
  testNativeLockscreenWallpaperRestore,
  triggerNativeBgLocationSyncNow,
} from '../utils/notifications';
import { computeNextPrayer, getTimezoneLabel, isValidHHMM } from '../utils/prayerClock';
import { triggerHaptic } from '../utils/haptics';
import {
  DEFAULT_IQAMAH_OFFSETS,
  DEFAULT_WIDGET_DISPLAY_PREFS,
  getMonthlyIbadahStats,
  getWeeklyIbadahStats,
} from '../utils/storage';
import { useLiveClock } from '../utils/useLiveClock';
import type { WeatherInfo } from '../utils/weather';
import { IbadahShareCard } from './IbadahShareCard';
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
  widgetTheme: WidgetThemeMode;
  onChangeWidgetTheme: (theme: WidgetThemeMode) => void;
  onRefreshWeather: () => void;
  onTogglePrayerDone: (key: WajibPrayerKey) => void;
  onToggleSunnahDone: (key: SunnahIbadahKey) => void;
  qadhaTracker: QadhaPuasaTracker;
  onChangeQadha: (next: QadhaPuasaTracker) => void;
  onOpenPushCenter: () => void;
  onSyncHomeWidget: () => void;
  wisdomConfig: LockscreenWisdomConfig;
  currentWisdom: DailyWisdomEntry;
  onCycleWisdom: () => void;
  onCopyWisdom: () => void;
  onOpenWisdomSurah: (surahNum: number, ayatNum?: number) => void;
  lockscreenWallpaper: LockscreenWallpaperConfig;
  customLockscreenPhoto: string;
  wallpaperStatus?: LockscreenWallpaperStatus | null;
  onUpdateLockscreenWallpaper: (patch: Partial<LockscreenWallpaperConfig>) => void;
  onChangeCustomLockscreenPhoto: (dataUrl: string) => void;
  onApplyLockscreenWallpaperNow: () => void;
  openWallpaperToken?: number;
  widgetDisplayPrefs?: WidgetDisplayPrefs;
  onChangeWidgetDisplayPrefs?: (patch: Partial<WidgetDisplayPrefs>) => void;
  qiblaDistanceKm?: number;
  isSafar?: boolean;
  lastSurahName?: string;
  lockscreenSlideshowPhotos?: string[];
  onChangeLockscreenSlideshowPhotos?: (photos: string[]) => void;
  onUpdateWisdomConfig?: (patch: Partial<LockscreenWisdomConfig>) => void;
  onOpenQuickAction?: (action: 'tasbih' | 'dzikir' | 'quran' | 'masjid') => void;
  familyCity?: FamilyCityConfig;
  onChangeFamilyCity?: (city: FamilyCityConfig) => void;
  familyCities?: FamilyCityConfig[];
  onChangeFamilyCities?: (cities: FamilyCityConfig[]) => void;
  iqamahOffsets?: IqamahOffsets;
  onOpenPrayerFocus?: () => void;
  onOpenMosqueDisplay?: () => void;
  qadhaSholat?: QadhaSholatCounts;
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
  { key: 'rawatib', label: 'Rawatib' },
  { key: 'sedekah', label: 'Sedekah Harian' },
];

const WIDGET_THEME_OPTIONS: Array<{
  id: WidgetThemeMode;
  label: string;
  containerClass: string;
  cellActiveClass: string;
  cellIdleClass: string;
  accentTextClass: string;
  subTextClass: string;
}> = [
  {
    id: 'emerald',
    label: 'Emerald',
    containerClass:
      'bg-gradient-to-br from-emerald-800 via-teal-800 to-emerald-950 border-emerald-500/35 text-white',
    cellActiveClass: 'bg-emerald-600/90 border-emerald-300 text-white',
    cellIdleClass: 'bg-white/10 border-emerald-400/25 text-emerald-50',
    accentTextClass: 'text-amber-200',
    subTextClass: 'text-emerald-100/90',
  },
  {
    id: 'dark',
    label: 'Gelap',
    containerClass:
      'bg-gradient-to-br from-slate-900 via-slate-900 to-slate-950 border-slate-700 text-slate-100',
    cellActiveClass: 'bg-emerald-700/80 border-emerald-400/70 text-white',
    cellIdleClass: 'bg-slate-800/80 border-slate-700 text-slate-200',
    accentTextClass: 'text-emerald-300',
    subTextClass: 'text-slate-300',
  },
  {
    id: 'glass',
    label: 'Transparan',
    containerClass:
      'bg-slate-900/55 backdrop-blur-md border-white/25 text-white',
    cellActiveClass: 'bg-emerald-500/45 border-emerald-200/70 text-white',
    cellIdleClass: 'bg-white/10 border-white/20 text-white/90',
    accentTextClass: 'text-amber-200',
    subTextClass: 'text-white/80',
  },
  {
    id: 'dynamic',
    label: 'Material You',
    containerClass:
      'bg-gradient-to-br from-teal-900 via-cyan-900 to-slate-900 border-cyan-300/35 text-cyan-50',
    cellActiveClass: 'bg-cyan-400/30 border-cyan-200 text-white',
    cellIdleClass: 'bg-white/10 border-cyan-200/20 text-cyan-50',
    accentTextClass: 'text-cyan-200',
    subTextClass: 'text-cyan-100/80',
  },
];

const CAL_DAY_HEADERS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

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
    widgetTheme,
    onChangeWidgetTheme,
    onRefreshWeather,
    onTogglePrayerDone,
    onToggleSunnahDone,
    qadhaTracker,
    onChangeQadha,
    onOpenPushCenter,
    onSyncHomeWidget,
    wisdomConfig,
    currentWisdom,
    onCycleWisdom,
    onCopyWisdom,
    onOpenWisdomSurah,
    lockscreenWallpaper,
    customLockscreenPhoto,
    wallpaperStatus = null,
    onUpdateLockscreenWallpaper,
    onChangeCustomLockscreenPhoto,
    onApplyLockscreenWallpaperNow,
    openWallpaperToken = 0,
    widgetDisplayPrefs,
    onChangeWidgetDisplayPrefs,
    qiblaDistanceKm = 0,
    isSafar = false,
    lastSurahName = 'Al-Fatihah',
    lockscreenSlideshowPhotos = [],
    onChangeLockscreenSlideshowPhotos,
    onUpdateWisdomConfig,
    onOpenQuickAction,
    familyCity,
    onChangeFamilyCity,
    familyCities,
    onChangeFamilyCities,
    iqamahOffsets,
    onOpenPrayerFocus,
    onOpenMosqueDisplay,
    qadhaSholat,
  }) => {
    const [widgetModalOpen, setWidgetModalOpen] = useState(false);
    const [studioTab, setStudioTab] = useState<'widgets' | 'wallpaper'>('widgets');
    const [widgetSizePreview, setWidgetSizePreview] = useState<WidgetStylePreset>('4x3');
    const [asmaulIdx, setAsmaulIdx] = useState(0);
    const [previewDzikirDelta, setPreviewDzikirDelta] = useState(0);
    const [pinFeedback, setPinFeedback] = useState<string | null>(null);
    const [compactTrackers, setCompactTrackers] = useState<boolean>(() => {
      try {
        return localStorage.getItem('compactHomeTrackers') === 'true';
      } catch {
        return false;
      }
    });
    const toggleCompactTrackers = () => {
      setCompactTrackers((prev) => {
        const next = !prev;
        try {
          localStorage.setItem('compactHomeTrackers', String(next));
        } catch {
          // ignore
        }
        triggerHaptic('toggle');
        return next;
      });
    };
    const [isSpeakingWisdom, setIsSpeakingWisdom] = useState(false);
    const [simulateSystemClock, setSimulateSystemClock] = useState(true);
    const [downloadingWallpaper, setDownloadingWallpaper] = useState(false);
    const [applyingState, setApplyingState] = useState<'idle' | 'applying' | 'done'>('idle');
    const [restoreTestMsg, setRestoreTestMsg] = useState<{ ok: boolean; text: string } | null>(null);
    const [oemGuideOpen, setOemGuideOpen] = useState(false);
    const [bgLocDiag, setBgLocDiag] = useState<BgLocationDiagnostics | null>(null);
    const [syncingBgLoc, setSyncingBgLoc] = useState(false);
    const wallpaperCanvasRef = useRef<HTMLCanvasElement | null>(null);
    const customImgCacheRef = useRef<HTMLImageElement | null>(null);
    const photoInputRef = useRef<HTMLInputElement | null>(null);
    const slideshowInputRef = useRef<HTMLInputElement | null>(null);
    const [monthlyModalOpen, setMonthlyModalOpen] = useState(false);
    const [copiedReport, setCopiedReport] = useState(false);
    const [reportCursor, setReportCursor] = useState(() => {
      const d = new Date();
      return { year: d.getFullYear(), month: d.getMonth() };
    });

    const displayPrefs: WidgetDisplayPrefs = widgetDisplayPrefs || DEFAULT_WIDGET_DISPLAY_PREFS;
    const regionalLang: RegionalLanguage = displayPrefs.regionalLanguage || 'id';
    const speechRate: SpeechRateOption = displayPrefs.speechRate === 0.8 || displayPrefs.speechRate === 1.2 ? displayPrefs.speechRate : 1;
    const highContrast = Boolean(displayPrefs.highContrast);
    const fallbackFamilyCity: FamilyCityConfig = familyCity || FAMILY_CITY_PRESETS[FAMILY_CITY_PRESETS.length - 2];
    const activeFamilyCities: FamilyCityConfig[] = useMemo(() => {
      if (familyCities && familyCities.length > 0) return familyCities.slice(0, 3);
      return [fallbackFamilyCity];
    }, [familyCities, fallbackFamilyCity]);
    const fontScaleMultiplier =
      displayPrefs.fontScale === 'xlarge' ? 1.15 : displayPrefs.fontScale === 'large' ? 1.07 : 1;

    const now = useLiveClock(true);

    const familyCitiesPreview = useMemo(() => {
      const start = new Date(now.getFullYear(), 0, 0);
      const dayOfYear = Math.floor((now.getTime() - start.getTime()) / 86_400_000);
      const rad = Math.PI / 180;
      const deg = 180 / Math.PI;
      const g = ((2 * Math.PI) / 365) * (dayOfYear - 1);
      const eq =
        229.18 *
        (0.000075 +
          0.001868 * Math.cos(g) -
          0.032077 * Math.sin(g) -
          0.014615 * Math.cos(2 * g) -
          0.040849 * Math.sin(2 * g));
      const dec =
        0.006918 -
        0.399912 * Math.cos(g) +
        0.070257 * Math.sin(g) -
        0.006758 * Math.cos(2 * g) +
        0.000907 * Math.sin(2 * g) -
        0.002697 * Math.cos(3 * g) +
        0.00148 * Math.sin(3 * g);
      const utcMin = now.getUTCHours() * 60 + now.getUTCMinutes();
      const fmt = (m: number) => {
        const w = ((Math.round(m) % 1440) + 1440) % 1440;
        return `${String(Math.floor(w / 60)).padStart(2, '0')}:${String(w % 60).padStart(2, '0')}`;
      };
      return activeFamilyCities.map((city) => {
        const tz = city.timezoneLabel || 'WIB';
        const tzOffsetHours = tz === 'AST' ? 3 : tz === 'WIT' ? 9 : tz === 'WITA' ? 8 : 7;
        const latR = city.lat * rad;
        const noon = 720 - 4 * city.lon - eq + tzOffsetHours * 60;
        const ha = (alt: number) => {
          const c = (Math.sin(alt * rad) - Math.sin(latR) * Math.sin(dec)) / (Math.cos(latR) * Math.cos(dec));
          return Math.acos(Math.max(-1, Math.min(1, c))) * deg * 4;
        };
        const asrAlt = Math.atan(1 / (1 + Math.tan(Math.abs(latR - dec)))) * deg;
        const ihtiyat = tz === 'AST' ? 0 : 2;
        const slots: Array<{ label: string; min: number }> = [
          { label: 'Subuh', min: noon - ha(-20) + ihtiyat },
          { label: 'Dzuhur', min: noon + ihtiyat },
          { label: 'Ashar', min: noon + ha(asrAlt) + ihtiyat },
          { label: 'Maghrib', min: noon + ha(-0.833) + ihtiyat },
          { label: 'Isya', min: noon + ha(-18) + ihtiyat },
        ];
        const remoteCurMin = ((utcMin + tzOffsetHours * 60) % 1440 + 1440) % 1440;
        const found = slots.find((s) => ((Math.round(s.min) % 1440) + 1440) % 1440 > remoteCurMin) || slots[0];
        return { city, label: found.label, timeStr: fmt(found.min), tz };
      });
    }, [activeFamilyCities, now]);

    useEffect(() => {
      if (openWallpaperToken > 0) {
        setStudioTab('wallpaper');
        setWidgetModalOpen(true);
      }
    }, [openWallpaperToken]);

    const nextPrayer = computeNextPrayer(timings, now);
    const activeIqamah = useMemo(
      () => computeActiveIqamahWindow(timings, iqamahOffsets || DEFAULT_IQAMAH_OFFSETS, now),
      [timings, iqamahOffsets, now]
    );
    const activeIqamahStr = activeIqamah
      ? `${String(Math.floor(activeIqamah.remainingSeconds / 60)).padStart(2, '0')}:${String(activeIqamah.remainingSeconds % 60).padStart(2, '0')}`
      : null;
    const completedCount = WAJIB_LIST.filter((w) => dailyIbadah.prayersDone[w.key]).length;
    const pct = nextPrayer ? Math.min(100, Math.max(0, nextPrayer.progressPercent)) : 0;
    const radius = 34;
    const circumference = 2 * Math.PI * radius;
    const dashOffset = circumference - (pct / 100) * circumference;
    const inApk = isNativeAndroidApk();

    const weeklyStats = useMemo(() => getWeeklyIbadahStats(dailyIbadah), [dailyIbadah]);
    const weeklyInsight = useMemo(
      () =>
        computeWeeklyInsight(
          weeklyStats.days.map((d) => ({ label: d.shortLabel, wajibCount: d.wajibCount }))
        ),
      [weeklyStats.days]
    );
    const monthlyStats = useMemo(
      () =>
        monthlyModalOpen
          ? getMonthlyIbadahStats(dailyIbadah, reportCursor.year, reportCursor.month)
          : null,
      [dailyIbadah, monthlyModalOpen, reportCursor.month, reportCursor.year]
    );

    const activeThemeMeta =
      WIDGET_THEME_OPTIONS.find((t) => t.id === widgetTheme) || WIDGET_THEME_OPTIONS[0];

    let afterMaghrib = false;
    if (isValidHHMM(timings?.Maghrib)) {
      const [mh, mm] = timings.Maghrib.split(':').map(Number);
      if (now.getHours() * 60 + now.getMinutes() >= mh * 60 + mm) {
        afterMaghrib = true;
      }
    }
    let afterIsya = false;
    if (isValidHHMM(timings?.Isha)) {
      const [ih, im] = timings.Isha.split(':').map(Number);
      if (now.getHours() * 60 + now.getMinutes() >= ih * 60 + im) {
        afterIsya = true;
      }
    }
    const dayKey = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}`;
    const {
      hijriHero,
      pasaranLabel,
      shortGregLabel,
      ramadhanBadgeText,
      todayFastingLabel,
      tomorrowFastingLabel,
      ramadhanInfo,
    } = useMemo(() => {
      const refDate = afterMaghrib
        ? new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
        : now;
      const tmrDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      const ram = getDaysUntilRamadhan(now, hijriOffset);
      const todayFast = getFastingAndIslamicStatus(now, getHijriDate(now, hijriOffset)).items;
      const tmrFast = getFastingAndIslamicStatus(
        tmrDate,
        getHijriDate(tmrDate, hijriOffset)
      ).items.filter((x) => x.type !== 'haram');
      return {
        hijriHero: getHijriDate(now, hijriOffset, afterMaghrib ? 1 : 0),
        pasaranLabel: `${DAYS_ID[refDate.getDay()]} ${getPasaran(refDate)}`,
        shortGregLabel: now.toLocaleDateString('id-ID', {
          weekday: 'short',
          day: 'numeric',
          month: 'short',
        }),
        ramadhanBadgeText: ram.isRamadhan
          ? `Ramadhan · Hari ke-${ram.dayOfRamadhan ?? 1}${ram.isLastTenNights ? ' ★' : ''}`
          : `${ram.daysUntil} hari menuju Ramadhan`,
        todayFastingLabel:
          todayFast.length > 0 ? todayFast[0].label : ram.isRamadhan ? 'Puasa Ramadhan' : 'Jadwal Puasa',
        tomorrowFastingLabel: tmrFast.length > 0 ? tmrFast[0].label : '',
        ramadhanInfo: ram,
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [dayKey, afterMaghrib, hijriOffset]);

    const fastingCountdown = useMemo(() => {
      const nowSec = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
      const parseSec = (hhmm?: string): number | null => {
        if (!isValidHHMM(hhmm)) return null;
        const [h, m] = hhmm.split(':').map(Number);
        return h * 3600 + m * 60;
      };
      const imsakSec = parseSec(timings?.Imsak);
      const maghribSec = parseSec(timings?.Maghrib);
      if (imsakSec !== null && maghribSec !== null) {
        let targetLabel = 'Buka Puasa (Maghrib)';
        let rem = 0;
        let prog = 0;
        if (nowSec >= imsakSec && nowSec < maghribSec) {
          targetLabel = 'Menuju Buka (Maghrib)';
          rem = maghribSec - nowSec;
          prog = Math.round(((nowSec - imsakSec) / Math.max(1, maghribSec - imsakSec)) * 100);
        } else {
          targetLabel = 'Menuju Imsak';
          const totalNight = 86400 - maghribSec + imsakSec;
          rem = nowSec >= maghribSec ? 86400 - nowSec + imsakSec : imsakSec - nowSec;
          const elapsed = nowSec >= maghribSec ? nowSec - maghribSec : 86400 - maghribSec + nowSec;
          prog = Math.round((elapsed / Math.max(1, totalNight)) * 100);
        }
        const h = Math.floor(rem / 3600);
        const m = Math.floor((rem % 3600) / 60);
        const s = rem % 60;
        return {
          targetLabel,
          countdown: `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`,
          progress: Math.min(100, Math.max(0, prog)),
        };
      }
      return { targetLabel: 'Menuju Imsak / Buka', countdown: '--:--:--', progress: 0 };
    }, [now, timings?.Imsak, timings?.Maghrib]);

    const weatherTextForCanvas = weather ? `${weather.tempC}°C ${weather.description}` : '';
    const tzLabel = regionTimezoneLabel || getTimezoneLabel();
    const hh = String(now.getHours()).padStart(2, '0');
    const mn = String(now.getMinutes()).padStart(2, '0');
    const ss = String(now.getSeconds()).padStart(2, '0');
    const clockStr = `${hh}:${mn}:${ss}`;
    const compactClockStr = `${hh}:${mn}`;
    const hijriFullLabel = `${hijriHero.day} ${hijriHero.monthName} ${hijriHero.year} H`;

    useEffect(() => {
      if (!customLockscreenPhoto) {
        customImgCacheRef.current = null;
        return;
      }
      const img = new Image();
      img.onload = () => {
        customImgCacheRef.current = img;
      };
      img.src = customLockscreenPhoto;
    }, [customLockscreenPhoto]);

    useEffect(() => {
      if (!widgetModalOpen || studioTab !== 'wallpaper' || !wallpaperCanvasRef.current) return;
      const canvas = wallpaperCanvasRef.current;
      const reducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

      const drawFrame = (animTimeSec: number) => {
        void renderLockscreenWallpaperCanvas(canvas, {
          width: 540,
          height: 1140,
          config: lockscreenWallpaper,
          timings,
          nextPrayerKey: nextPrayer?.key ?? null,
          wisdom: currentWisdom,
          hijriLabel: hijriFullLabel,
          gregorianLabel: shortGregLabel,
          locationName,
          ramadhanBadgeText,
          clockStr: compactClockStr,
          customPhotoDataUrl: customLockscreenPhoto || undefined,
          customPhotoImg: customImgCacheRef.current,
          includeSimulatedClock: simulateSystemClock,
          animTimeSec,
          weatherText: weatherTextForCanvas,
          isAfterIsya: afterIsya,
          tomorrowFastingLabel,
        });
      };

      drawFrame(reducedMotion ? 0 : 0.01);
      if (reducedMotion) return;

      let rafId = 0;
      let startMs = performance.now();
      let lastDrawMs = 0;
      const tick = (nowMs: number) => {
        // Throttled ~24fps for smooth ambient animation without heating phone
        if (nowMs - lastDrawMs >= 40) {
          lastDrawMs = nowMs;
          const elapsedSec = (nowMs - startMs) / 1000;
          drawFrame(elapsedSec);
        }
        rafId = window.requestAnimationFrame(tick);
      };
      rafId = window.requestAnimationFrame(tick);
      return () => {
        window.cancelAnimationFrame(rafId);
      };
    }, [
      widgetModalOpen,
      studioTab,
      lockscreenWallpaper,
      timings,
      nextPrayer?.key,
      currentWisdom,
      hijriFullLabel,
      shortGregLabel,
      locationName,
      ramadhanBadgeText,
      compactClockStr,
      customLockscreenPhoto,
      simulateSystemClock,
      weatherTextForCanvas,
      afterIsya,
      tomorrowFastingLabel,
    ]);

    useEffect(() => {
      if (applyingState !== 'applying') return;
      if (wallpaperStatus?.status === 'applied' || wallpaperStatus?.status === 'restored') {
        setApplyingState('done');
        const id = window.setTimeout(() => setApplyingState('idle'), 2200);
        return () => window.clearTimeout(id);
      }
      if (wallpaperStatus?.status === 'blocked' || wallpaperStatus?.status === 'error') {
        setApplyingState('idle');
      }
    }, [applyingState, wallpaperStatus?.appliedAt, wallpaperStatus?.status]);

    useEffect(() => {
      if (!isNativeAndroidApk() || !widgetModalOpen || studioTab !== 'wallpaper') return;
      const refreshDiag = () => setBgLocDiag(getNativeBgLocationDiagnostics());
      refreshDiag();
      const onDiag = () => {
        refreshDiag();
        setSyncingBgLoc(false);
      };
      window.addEventListener('androidBgLocationDiagnostics', onDiag);
      window.addEventListener('androidAppResumed', refreshDiag);
      return () => {
        window.removeEventListener('androidBgLocationDiagnostics', onDiag);
        window.removeEventListener('androidAppResumed', refreshDiag);
      };
    }, [studioTab, widgetModalOpen]);

    const formatAppliedTime = (ms: number) => {
      if (!ms || ms <= 0) return 'Belum pernah';
      try {
        return new Date(ms).toLocaleTimeString('id-ID', {
          hour: '2-digit',
          minute: '2-digit',
        });
      } catch {
        return '';
      }
    };

    const handleDownloadWallpaperPng = async () => {
      setDownloadingWallpaper(true);
      try {
        const exportCanvas = document.createElement('canvas');
        await renderLockscreenWallpaperCanvas(exportCanvas, {
          width: 1080,
          height: 2280,
          config: lockscreenWallpaper,
          timings,
          nextPrayerKey: nextPrayer?.key ?? null,
          wisdom: currentWisdom,
          hijriLabel: hijriFullLabel,
          gregorianLabel: shortGregLabel,
          locationName,
          ramadhanBadgeText,
          clockStr: compactClockStr,
          customPhotoDataUrl: customLockscreenPhoto || undefined,
          includeSimulatedClock: false,
          weatherText: weatherTextForCanvas,
          isAfterIsya: afterIsya,
          tomorrowFastingLabel,
        });
        await new Promise<void>((resolve) => {
          exportCanvas.toBlob((blob) => {
            if (blob) {
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = `wallpaper-lockscreen-sholat.png`;
              a.click();
              window.setTimeout(() => URL.revokeObjectURL(url), 1500);
            }
            resolve();
          }, 'image/png');
        });
      } finally {
        setDownloadingWallpaper(false);
      }
    };

    const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const srcUrl = typeof reader.result === 'string' ? reader.result : '';
        if (!srcUrl) return;
        const img = new Image();
        img.onload = () => {
          const maxSide = 1280;
          const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
          const cw = Math.max(1, Math.round(img.width * scale));
          const ch = Math.max(1, Math.round(img.height * scale));
          const c = document.createElement('canvas');
          c.width = cw;
          c.height = ch;
          const ctx = c.getContext('2d');
          if (!ctx) return;
          ctx.drawImage(img, 0, 0, cw, ch);
          const compressed = c.toDataURL('image/jpeg', 0.85);
          onChangeCustomLockscreenPhoto(compressed);
        };
        img.src = srcUrl;
      };
      reader.readAsDataURL(file);
    };

    const handleSlideshowUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = Array.from(e.target.files || []);
      e.target.value = '';
      if (!files.length || !onChangeLockscreenSlideshowPhotos) return;
      const remainingSlots = Math.max(0, 5 - lockscreenSlideshowPhotos.length);
      const selected = files.slice(0, remainingSlots);
      if (!selected.length) return;
      void Promise.all(
        selected.map(
          (file) =>
            new Promise<string | null>((resolve) => {
              const reader = new FileReader();
              reader.onload = () => {
                const srcUrl = typeof reader.result === 'string' ? reader.result : '';
                if (!srcUrl) return resolve(null);
                const img = new Image();
                img.onload = () => {
                  const maxSide = 960;
                  const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
                  const cw = Math.max(1, Math.round(img.width * scale));
                  const ch = Math.max(1, Math.round(img.height * scale));
                  const c = document.createElement('canvas');
                  c.width = cw;
                  c.height = ch;
                  const ctx = c.getContext('2d');
                  if (!ctx) return resolve(null);
                  ctx.drawImage(img, 0, 0, cw, ch);
                  resolve(c.toDataURL('image/jpeg', 0.72));
                };
                img.onerror = () => resolve(null);
                img.src = srcUrl;
              };
              reader.onerror = () => resolve(null);
              reader.readAsDataURL(file);
            })
        )
      ).then((results) => {
        const valid = results.filter((u): u is string => Boolean(u));
        if (valid.length) {
          onChangeLockscreenSlideshowPhotos([...lockscreenSlideshowPhotos, ...valid].slice(0, 5));
        }
      });
    };

    const shiftReportMonth = (delta: number) => {
      setReportCursor((prev) => {
        const d = new Date(prev.year, prev.month + delta, 1);
        return { year: d.getFullYear(), month: d.getMonth() };
      });
    };

    const canAdvanceReportMonth = (() => {
      const today = new Date();
      return (
        reportCursor.year < today.getFullYear() ||
        (reportCursor.year === today.getFullYear() && reportCursor.month < today.getMonth())
      );
    })();

    return (
      <div className="h-full rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 flex flex-col gap-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Ibadah &amp; Widget Hari Ini
            </p>
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 mt-0.5 truncate">
              {activeIqamah
                ? `Iqamah ${activeIqamah.label} (${activeIqamah.iqamahTimeStr})`
                : nextPrayer
                  ? `Menuju ${nextPrayer.label} (${nextPrayer.timeStr})`
                  : 'Memuat jadwal sholat'}
            </h3>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <motion.button
              whileTap={{ scale: 0.96 }}
              type="button"
              onClick={() => setWidgetModalOpen(true)}
              className="min-h-[40px] px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-semibold flex items-center gap-1.5 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0"
            >
              <LayoutGrid className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>Widget Depan</span>
            </motion.button>
            <motion.button
              whileTap={{ scale: 0.96 }}
              type="button"
              onClick={onOpenPushCenter}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-xs font-semibold flex items-center gap-1.5 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 transition-colors whitespace-nowrap shrink-0"
            >
              <BellRing className="w-4 h-4" />
              <span>Notifikasi</span>
            </motion.button>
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
              <motion.circle
                cx="42"
                cy="42"
                r={radius}
                fill="none"
                stroke="currentColor"
                strokeWidth="7"
                strokeLinecap="round"
                strokeDasharray={circumference}
                animate={{ strokeDashoffset: dashOffset }}
                transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                className={
                  activeIqamah
                    ? 'text-amber-500 dark:text-amber-400'
                    : 'text-emerald-600 dark:text-emerald-400'
                }
              />
            </svg>
            <span className="absolute text-sm font-bold tabular-nums text-slate-900 dark:text-slate-100">
              {Math.round(pct)}%
            </span>
          </div>

          <div className="flex-1 min-w-0 space-y-1">
            <div className="font-mono text-2xl sm:text-3xl font-extrabold tabular-nums text-emerald-700 dark:text-emerald-400 tracking-tight">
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

        {/* 5 Wajib Prayer Completion Quick Toggle + Sunnah & Weekly Streak */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
          <div className="grid grid-cols-5 gap-1.5">
            {WAJIB_LIST.map((item) => {
              const done = dailyIbadah.prayersDone[item.key];
              const timeVal = timings?.[item.key] || '--:--';
              return (
                <motion.button
                  key={item.key}
                  whileTap={{ scale: 0.94 }}
                  type="button"
                  onClick={() => onTogglePrayerDone(item.key)}
                  className={`min-h-[52px] px-1.5 py-2 rounded-xl border text-center flex flex-col items-center justify-center gap-0.5 transition-colors ${
                    done
                      ? 'bg-emerald-600 text-white border-emerald-600 dark:bg-emerald-600 dark:border-emerald-500'
                      : 'bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 border-slate-200/80 dark:border-slate-700/80 hover:bg-slate-100 dark:hover:bg-slate-800'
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
                </motion.button>
              );
            })}
          </div>

          <div className="flex items-center justify-between gap-2 pt-0.5">
            <button
              type="button"
              onClick={toggleCompactTrackers}
              aria-expanded={!compactTrackers}
              className="min-h-[34px] -ml-1.5 px-2 rounded-lg text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <motion.span
                animate={{ rotate: compactTrackers ? -90 : 0 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                className="inline-flex"
              >
                <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
              </motion.span>
              <span>{compactTrackers ? 'Tampilkan detail' : 'Ringkas beranda'}</span>
            </button>
            {compactTrackers && (
              <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums truncate">
                Streak {weeklyStats.streakDays} hr
                {qadhaTracker.remaining > 0 ? ` · Qadha ${qadhaTracker.remaining}` : ''}
              </span>
            )}
          </div>

          <AnimatePresence initial={false}>
            {!compactTrackers && (
              <motion.div
                key="secondary-home-trackers"
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                className="space-y-3"
              >
          {/* Sunnah Quick Toggles */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
            {SUNNAH_LIST.map((s) => {
              const active = Boolean(dailyIbadah.sunnahDone?.[s.key]);
              return (
                <button
                  key={s.key}
                  type="button"
                  onClick={() => onToggleSunnahDone(s.key)}
                  className={`min-h-[36px] px-2 py-1 rounded-lg border text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors ${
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

          {/* Qadha Puasa Debt Tracker (Clean hairline row, no nested box) */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-slate-100 dark:border-slate-800/70 text-xs">
            <div className="min-w-0">
              <span className="font-semibold text-slate-700 dark:text-slate-300">
                Qadha Puasa ·{' '}
                <span className="tabular-nums font-bold text-emerald-700 dark:text-emerald-400">
                  {qadhaTracker.remaining > 0 ? `Sisa ${qadhaTracker.remaining} hari` : 'Lunas'}
                </span>
              </span>
              {qadhaTracker.completed > 0 && (
                <span className="text-slate-500 dark:text-slate-400 tabular-nums ml-1.5">
                  ({qadhaTracker.completed} dibayar)
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                disabled={qadhaTracker.remaining <= 0}
                onClick={() =>
                  onChangeQadha({
                    remaining: Math.max(0, qadhaTracker.remaining - 1),
                    completed: qadhaTracker.completed + 1,
                    updatedAt: Date.now(),
                  })
                }
                className="min-h-[32px] px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white text-[11px] font-semibold inline-flex items-center gap-1 transition-colors whitespace-nowrap"
              >
                <Minus className="w-3 h-3" />
                <span>Bayar 1</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  onChangeQadha({
                    ...qadhaTracker,
                    remaining: qadhaTracker.remaining + 1,
                    updatedAt: Date.now(),
                  })
                }
                aria-label="Tambah hutang qadha puasa"
                className="min-h-[32px] px-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-semibold inline-flex items-center gap-0.5 transition-colors whitespace-nowrap"
              >
                <Plus className="w-3 h-3" />
                <span>1</span>
              </button>
            </div>
          </div>

          {/* 7-Day Worship Streak Strip + Monthly Report Button */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800/80 text-[11px]">
            <div className="flex items-center gap-2 shrink-0">
              <div className="flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-300">
                <Flame
                  className={`w-3.5 h-3.5 ${
                    weeklyStats.streakDays > 0 ? 'text-amber-500' : 'text-slate-400'
                  }`}
                />
                <span className="tabular-nums">
                  Streak: {weeklyStats.streakDays} hari
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  const nowD = new Date();
                  setReportCursor({ year: nowD.getFullYear(), month: nowD.getMonth() });
                  setMonthlyModalOpen(true);
                }}
                className="min-h-[32px] px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-emerald-700 dark:text-emerald-400 border border-slate-200 dark:border-slate-700 text-[11px] font-semibold inline-flex items-center gap-1 transition-colors"
              >
                <CalendarDays className="w-3 h-3" />
                <span>Laporan Bulanan</span>
              </button>
            </div>
            <div className="flex items-center gap-1.5">
              {weeklyStats.days.map((d) => (
                <div
                  key={d.dateKey}
                  className="flex flex-col items-center gap-0.5"
                  title={`${d.shortLabel}: ${d.wajibCount}/5 sholat`}
                >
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

          {/* Evaluasi Mingguan Otomatis + Aksi Fokus & Layar Masjid (Clean hairline section) */}
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800/70 space-y-2.5">
            <div className="flex items-baseline justify-between gap-2">
              <div className="min-w-0">
                <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  {weeklyInsight.headline}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug mt-0.5">
                  {weeklyInsight.advice}
                </div>
              </div>
              <span className="text-xs font-bold tabular-nums text-emerald-700 dark:text-emerald-400 whitespace-nowrap shrink-0">
                {weeklyInsight.totalDone}/{weeklyInsight.totalPossible} · {weeklyInsight.pct}%
              </span>
            </div>

            {(onOpenPrayerFocus || onOpenMosqueDisplay) && (
              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                {onOpenPrayerFocus && (
                  <motion.button
                    whileTap={{ scale: 0.96 }}
                    type="button"
                    onClick={onOpenPrayerFocus}
                    className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
                  >
                    <Timer className="w-3.5 h-3.5" />
                    <span>Mulai Sholat &amp; Dzikir</span>
                  </motion.button>
                )}
                {onOpenMosqueDisplay && (
                  <motion.button
                    whileTap={{ scale: 0.96 }}
                    type="button"
                    onClick={onOpenMosqueDisplay}
                    className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
                  >
                    <Monitor className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>Layar Masjid</span>
                  </motion.button>
                )}
              </div>
            )}
          </div>

          {/* Daily Rotating Ayat & Hadith Pilihan (Synced with Android Lock Screen) */}
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
            <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-emerald-50/85 via-teal-50/40 to-slate-50/60 dark:from-emerald-950/40 dark:via-slate-900/80 dark:to-slate-900/60 p-3.5 sm:p-4 space-y-2.5">
              {/* Subtle Islamic geometric lattice watermark */}
              <svg
                aria-hidden="true"
                viewBox="0 0 160 160"
                className="pointer-events-none absolute -right-6 -bottom-6 w-32 h-32 text-emerald-700/[0.06] dark:text-emerald-300/[0.07]"
                fill="none"
              >
                <g stroke="currentColor" strokeWidth="1.2">
                  <rect x="35" y="35" width="90" height="90" rx="2" />
                  <rect x="35" y="35" width="90" height="90" rx="2" transform="rotate(45 80 80)" />
                  <circle cx="80" cy="80" r="32" />
                  <circle cx="80" cy="80" r="62" strokeDasharray="3 4" />
                </g>
              </svg>

              <div className="relative flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-400 min-w-0">
                  <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 shrink-0 fill-current" aria-hidden="true">
                    <path d="M13.8 3.2A8.8 8.8 0 1 0 20.2 17.9 7.2 7.2 0 0 1 13.8 3.2Z" />
                    <path d="M17.5 5.2l.7 1.9 1.9.7-1.9.7-.7 1.9-.7-1.9-1.9-.7 1.9-.7Z" />
                  </svg>
                  <span>{currentWisdom.kind === 'ayat' ? 'Ayat Pilihan' : 'Hadits Pilihan'}</span>
                  <span aria-hidden="true" className="text-slate-400">·</span>
                  <span className="text-slate-700 dark:text-slate-200 font-semibold truncate">
                    {currentWisdom.source}
                  </span>
                </div>
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                  Tiap {wisdomConfig.intervalHours >= 24 ? '24 jam' : `${wisdomConfig.intervalHours} jam`}
                </span>
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={`${currentWisdom.kind}-${currentWisdom.source}`}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                  className="space-y-2"
                >
                  <p
                    dir="rtl"
                    lang="ar"
                    className="relative arab-font text-xl sm:text-2xl leading-[2.1] text-right text-slate-900 dark:text-slate-50 font-semibold"
                  >
                    {currentWisdom.arabic}
                  </p>

                  <p className="relative text-xs sm:text-[13px] text-slate-700 dark:text-slate-300 leading-relaxed">
                    &ldquo;{currentWisdom.translation}&rdquo;
                  </p>
                </motion.div>
              </AnimatePresence>

              <p className="relative text-[11px] text-emerald-800/85 dark:text-emerald-300/85 leading-snug italic">
                {getRegionalGreeting(regionalLang, now.getHours())} · {getRegionalWisdomNote(regionalLang, now.getDate())}
              </p>

              <div className="relative flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('tap');
                      onCycleWisdom();
                    }}
                    className="min-h-[36px] px-2.5 py-1.5 rounded-lg bg-white/80 dark:bg-slate-800/80 hover:bg-white dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                  >
                    <RefreshCw className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>Ganti</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('tap');
                      onCopyWisdom();
                    }}
                    className="min-h-[36px] px-2.5 py-1.5 rounded-lg bg-white/80 dark:bg-slate-800/80 hover:bg-white dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                  >
                    <Copy className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                    <span>Salin</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (isSpeakingWisdom) {
                        stopSpeechPlayback();
                        setIsSpeakingWisdom(false);
                      } else {
                        const ok = speakIndonesianOrNative(
                          `${currentWisdom.kind === 'ayat' ? 'Ayat pilihan' : 'Hadits pilihan'}, ${currentWisdom.source}. ${currentWisdom.translation}`,
                          speechRate
                        );
                        setIsSpeakingWisdom(ok);
                        if (ok) {
                          window.setTimeout(() => setIsSpeakingWisdom(false), 9000);
                        }
                      }
                    }}
                    className={`min-h-[36px] px-2.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                      isSpeakingWisdom
                        ? 'bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300'
                        : 'bg-white/80 dark:bg-slate-800/80 hover:bg-white dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {isSpeakingWisdom ? (
                      <VolumeX className="w-3.5 h-3.5" />
                    ) : (
                      <Volume2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    )}
                    <span>{isSpeakingWisdom ? 'Stop' : 'Dengar'}</span>
                  </button>
                  {currentWisdom.surahNum ? (
                    <button
                      type="button"
                      onClick={() => onOpenWisdomSurah(currentWisdom.surahNum!, currentWisdom.ayatNum)}
                      className="min-h-[36px] px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>Buka Surah</span>
                    </button>
                  ) : null}
                </div>

                <button
                  type="button"
                  onClick={onOpenPushCenter}
                  className="text-[11px] font-medium text-emerald-700 dark:text-emerald-300 hover:underline whitespace-nowrap"
                >
                  Layar terkunci: {wisdomConfig.enabled ? 'Aktif' : 'Nonaktif'}
                </button>
              </div>
            </div>
          </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Home Screen Widget Suite & Lockscreen Wallpaper Studio Modal */}
        <AnimatePresence>
        {widgetModalOpen && (
          <motion.div
            key="studio-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Studio Widget & Wallpaper Layar Kunci"
            onClick={() => setWidgetModalOpen(false)}
          >
            <motion.div
              key="studio-sheet"
              initial={{ opacity: 0, y: 36, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 32, scale: 0.98 }}
              transition={{ type: 'spring', damping: 28, stiffness: 320 }}
              className="w-full sm:max-w-lg max-h-[90vh] overflow-y-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-t-3xl sm:rounded-2xl p-5 pt-3 sm:pt-5 space-y-4 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="sm:hidden flex justify-center -mt-0.5">
                <span className="w-10 h-1.5 rounded-full bg-slate-300 dark:bg-slate-700" aria-hidden="true" />
              </div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <motion.div
                    key={studioTab}
                    initial={{ rotate: -12, scale: 0.85, opacity: 0 }}
                    animate={{ rotate: 0, scale: 1, opacity: 1 }}
                    transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                  >
                    {studioTab === 'wallpaper' ? (
                      <Wallpaper className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    ) : (
                      <LayoutGrid className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    )}
                  </motion.div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 truncate">
                    {studioTab === 'wallpaper'
                      ? 'Wallpaper Layar Kunci Otomatis'
                      : 'Koleksi Widget Layar Depan'}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setWidgetModalOpen(false)}
                  aria-label="Tutup studio widget"
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Studio Mode Tabs with sliding indicator */}
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => setStudioTab('widgets')}
                  className={`relative min-h-[40px] px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
                    studioTab === 'widgets'
                      ? 'text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {studioTab === 'widgets' && (
                    <motion.span
                      layoutId="studio-tab-active"
                      transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                      className="absolute inset-0 rounded-lg bg-emerald-600 shadow-xs"
                    />
                  )}
                  <LayoutGrid className="w-3.5 h-3.5 relative z-10" />
                  <span className="relative z-10">Widget Layar Utama</span>
                </button>
                <button
                  type="button"
                  onClick={() => setStudioTab('wallpaper')}
                  className={`relative min-h-[40px] px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
                    studioTab === 'wallpaper'
                      ? 'text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {studioTab === 'wallpaper' && (
                    <motion.span
                      layoutId="studio-tab-active"
                      transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                      className="absolute inset-0 rounded-lg bg-emerald-600 shadow-xs"
                    />
                  )}
                  <Wallpaper className="w-3.5 h-3.5 relative z-10" />
                  <span className="relative z-10">Wallpaper Layar Kunci</span>
                </button>
              </div>

              <AnimatePresence mode="wait">
              {studioTab === 'widgets' ? (
                <motion.div
                  key="studio-widgets-tab"
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 12 }}
                  transition={{ duration: 0.18 }}
                  className="space-y-4"
                >
                  {/* 10-Preset Selector Grid */}
                  <div className="space-y-2.5">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
                      {(
                        [
                          { id: '4x3', label: 'Lengkap 4x3' },
                          { id: '4x1', label: 'Ringkas 4x1' },
                          { id: 'timeline', label: 'Timeline 4x2' },
                          { id: 'horizon', label: 'Horizon 2x2' },
                          { id: 'ramadhan', label: 'Ramadhan' },
                          { id: 'qibla', label: 'Kiblat/Safar' },
                          { id: 'quick', label: 'Pintasan' },
                          { id: 'family', label: 'Kota Keluarga' },
                          { id: 'khatam', label: 'Khatam' },
                          { id: 'asmaul', label: 'Asmaul 2x2' },
                          { id: 'streak', label: 'Streak +1' },
                          { id: 'wisdom', label: 'Ayat/Hadits' },
                        ] as Array<{ id: WidgetStylePreset; label: string }>
                      ).map((preset) => {
                        const active = widgetSizePreview === preset.id;
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => {
                              setWidgetSizePreview(preset.id);
                              setPinFeedback(null);
                            }}
                            className={`relative min-h-[34px] px-1.5 rounded-lg text-[11px] font-bold transition-colors truncate whitespace-nowrap ${
                              active
                                ? 'text-white'
                                : 'text-slate-600 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-700/60'
                            }`}
                          >
                            {active && (
                              <motion.span
                                layoutId="widget-preset-active"
                                transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                                className="absolute inset-0 rounded-lg bg-emerald-600 shadow-xs"
                              />
                            )}
                            <span className="relative z-10">{preset.label}</span>
                          </button>
                        );
                      })}
                    </div>

                    {widgetSizePreview !== 'wisdom' && (
                      <div className="space-y-1.5">
                        <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                          Tema Latar Widget:
                        </span>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                          {WIDGET_THEME_OPTIONS.map((t) => (
                            <motion.button
                              key={t.id}
                              whileTap={{ scale: 0.96 }}
                              type="button"
                              onClick={() => onChangeWidgetTheme(t.id)}
                              className={`min-h-[36px] px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-colors whitespace-nowrap ${
                                widgetTheme === t.id
                                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                                  : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                              }`}
                            >
                              {t.label}
                            </motion.button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Display Customization Controls */}
                    {onChangeWidgetDisplayPrefs && widgetSizePreview !== 'wisdom' && (
                      <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/70 p-3 space-y-2.5">
                        <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-700 dark:text-slate-200">
                          <SlidersHorizontal className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                          <span>Kustomisasi Tampilan Widget</span>
                        </div>
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-400">
                            <span>Transparansi Latar</span>
                            <span className="tabular-nums font-semibold">
                              {Math.round(displayPrefs.opacity * 100)}%
                            </span>
                          </div>
                          <input
                            type="range"
                            min={0.25}
                            max={1}
                            step={0.05}
                            value={displayPrefs.opacity}
                            onChange={(e) =>
                              onChangeWidgetDisplayPrefs({ opacity: Number(e.target.value) })
                            }
                            className="w-full accent-emerald-600"
                          />
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[11px] text-slate-600 dark:text-slate-300">
                            Ukuran Teks:
                          </span>
                          <div className="grid grid-cols-3 gap-1">
                            {(
                              [
                                { id: 'normal', label: 'Normal' },
                                { id: 'large', label: 'Besar' },
                                { id: 'xlarge', label: 'Ekstra' },
                              ] as Array<{ id: WidgetFontScale; label: string }>
                            ).map((sc) => (
                              <button
                                key={sc.id}
                                type="button"
                                onClick={() => onChangeWidgetDisplayPrefs({ fontScale: sc.id })}
                                className={`min-h-[30px] px-2.5 rounded-lg border text-[11px] font-semibold transition-colors whitespace-nowrap ${
                                  displayPrefs.fontScale === sc.id
                                    ? 'bg-emerald-600 text-white border-emerald-600'
                                    : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                                }`}
                              >
                                {sc.label}
                              </button>
                            ))}
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-2 pt-0.5 text-[11px] text-slate-700 dark:text-slate-300">
                          <label className="inline-flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={displayPrefs.showWeather}
                              onChange={(e) =>
                                onChangeWidgetDisplayPrefs({ showWeather: e.target.checked })
                              }
                              className="w-4 h-4 accent-emerald-600"
                            />
                            <span>Tampilkan Cuaca</span>
                          </label>
                          <label className="inline-flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={displayPrefs.showPasaran}
                              onChange={(e) =>
                                onChangeWidgetDisplayPrefs({ showPasaran: e.target.checked })
                              }
                              className="w-4 h-4 accent-emerald-600"
                            />
                            <span>Pasaran Jawa</span>
                          </label>
                          <label className="inline-flex items-center gap-2 cursor-pointer col-span-2">
                            <input
                              type="checkbox"
                              checked={highContrast}
                              onChange={(e) =>
                                onChangeWidgetDisplayPrefs({ highContrast: e.target.checked })
                              }
                              className="w-4 h-4 accent-amber-500"
                            />
                            <span>Kontras Tinggi Lansia (Hitam Pekat &amp; Bingkai Emas)</span>
                          </label>
                        </div>
                        <div className="space-y-1.5 pt-1 border-t border-slate-200/70 dark:border-slate-700/60">
                          <span className="block text-[11px] text-slate-600 dark:text-slate-300">
                            Bahasa Sapaan &amp; Hikmah:
                          </span>
                          <div className="grid grid-cols-3 gap-1">
                            {(['id', 'jw', 'su', 'ms', 'bnj', 'bug'] as RegionalLanguage[]).map((lang) => (
                              <button
                                key={lang}
                                type="button"
                                onClick={() =>
                                  onChangeWidgetDisplayPrefs({ regionalLanguage: lang })
                                }
                                className={`min-h-[30px] px-2 rounded-lg border text-[11px] font-semibold transition-colors whitespace-nowrap ${
                                  regionalLang === lang
                                    ? 'bg-emerald-600 text-white border-emerald-600'
                                    : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                                }`}
                              >
                                {REGIONAL_LANGUAGE_LABELS[lang]}
                              </button>
                            ))}
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-200/70 dark:border-slate-700/60">
                          <span className="text-[11px] text-slate-600 dark:text-slate-300">
                            Kecepatan Suara (TTS):
                          </span>
                          <div className="flex items-center gap-1">
                            {([0.8, 1, 1.2] as SpeechRateOption[]).map((r) => (
                              <button
                                key={r}
                                type="button"
                                onClick={() => onChangeWidgetDisplayPrefs({ speechRate: r })}
                                className={`min-h-[28px] px-2.5 rounded-lg border text-[11px] font-semibold tabular-nums whitespace-nowrap transition-colors ${
                                  speechRate === r
                                    ? 'bg-emerald-600 text-white border-emerald-600'
                                    : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                                }`}
                              >
                                {r}x
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Interactive Realistic Preview Frame */}
                  <div
                    className={
                      widgetTheme === 'glass' || widgetTheme === 'dynamic'
                        ? 'p-2.5 rounded-2xl bg-gradient-to-br from-sky-700 via-teal-700 to-amber-700'
                        : ''
                    }
                  >
                    <AnimatePresence mode="wait">
                      <motion.div
                        key={widgetSizePreview}
                        initial={{ opacity: 0, y: 10, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -8, scale: 0.98 }}
                        transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                        style={{ opacity: widgetSizePreview === 'wisdom' ? 1 : displayPrefs.opacity }}
                      >
                    {widgetSizePreview === '4x3' && (
                      <div
                        className={`rounded-2xl border p-4 space-y-2.5 shadow-lg transition-colors ${activeThemeMeta.containerClass}`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-baseline gap-1.5">
                              <span className="inline-flex items-baseline tabular-nums tracking-tight leading-none">
                                <span
                                  className="text-2xl font-extrabold"
                                  style={{ fontSize: `${Math.round(24 * fontScaleMultiplier)}px` }}
                                >
                                  {clockStr.slice(0, 5)}
                                </span>
                                <span
                                  className="font-bold text-rose-400 ml-0.5"
                                  style={{ fontSize: `${Math.round(12 * fontScaleMultiplier)}px` }}
                                >
                                  .{clockStr.slice(6)}
                                </span>
                              </span>
                              {tzLabel && (
                                <span className={`text-[11px] font-bold ${activeThemeMeta.subTextClass}`}>
                                  {tzLabel}
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] font-medium mt-1 truncate">
                              {now.toLocaleDateString('id-ID', {
                                weekday: 'long',
                                day: 'numeric',
                                month: 'long',
                                year: 'numeric',
                              })}
                            </div>
                            <div className={`text-[10px] truncate ${activeThemeMeta.subTextClass}`}>
                              {locationName} · Sinkron {compactClockStr}
                            </div>
                          </div>

                          <div className="text-right shrink-0">
                            <div className={`text-[10px] ${activeThemeMeta.subTextClass}`}>
                              {afterMaghrib ? 'Malam Hijriah' : 'Kalender Hijriah'}
                            </div>
                            <div className={`text-xs font-extrabold tabular-nums ${activeThemeMeta.accentTextClass}`}>
                              {hijriFullLabel}
                            </div>
                            {displayPrefs.showPasaran && (
                              <div className={`text-[10px] ${activeThemeMeta.subTextClass}`}>
                                {pasaranLabel}
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="border-t border-white/15 pt-2 space-y-1.5">
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            {displayPrefs.showWeather ? (
                              <button
                                type="button"
                                onClick={onRefreshWeather}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/20 border border-white/20 text-[11px] font-semibold transition-colors max-w-[175px]"
                              >
                                {weather ? (
                                  <>
                                    <WeatherIcon kind={weather.kind} className="w-3.5 h-3.5 shrink-0" />
                                    <span className="font-bold tabular-nums shrink-0">{weather.tempC}°C</span>
                                    <span className="truncate">{weather.description}</span>
                                  </>
                                ) : (
                                  <span>Cuaca · Segarkan</span>
                                )}
                                <RefreshCw
                                  className={`w-3 h-3 shrink-0 ${weatherLoading ? 'animate-spin' : ''}`}
                                />
                              </button>
                            ) : (
                              <span className={`text-[10px] font-medium ${activeThemeMeta.subTextClass}`}>
                                {nextPrayer ? `Hitung mundur aktif` : 'Hari Ini'}
                              </span>
                            )}

                            <span className={`font-bold tabular-nums shrink-0 ${activeIqamah ? 'text-amber-300' : activeThemeMeta.accentTextClass}`}>
                              {activeIqamah
                                ? `Iqamah ${activeIqamah.label} · ${activeIqamahStr}`
                                : nextPrayer
                                  ? `${nextPrayer.label} · ${nextPrayer.countdown}`
                                  : 'Hari Ini'}
                            </span>
                          </div>
                          <div className="w-full h-1.5 rounded-full bg-white/15 overflow-hidden">
                            <motion.div
                              className="h-full rounded-full bg-amber-300"
                              animate={{ width: `${Math.round(pct)}%` }}
                              transition={{ duration: 0.45, ease: 'easeOut' }}
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-5 gap-1 pt-0.5">
                          {WAJIB_LIST.map((w) => {
                            const active = nextPrayer?.key === w.key;
                            return (
                              <div
                                key={w.key}
                                className={`rounded-lg py-1.5 px-1 text-center border transition-colors ${
                                  active ? activeThemeMeta.cellActiveClass : activeThemeMeta.cellIdleClass
                                }`}
                              >
                                <div className="text-[10px] opacity-85">{w.label}</div>
                                <div
                                  className="text-[11px] font-bold tabular-nums mt-0.5"
                                  style={{ fontSize: `${Math.round(11 * fontScaleMultiplier)}px` }}
                                >
                                  {timings?.[w.key] || '--:--'}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {widgetSizePreview === '4x1' && (
                      <div
                        className={`rounded-2xl border px-3.5 py-3 space-y-2 shadow-lg transition-colors ${activeThemeMeta.containerClass}`}
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="min-w-0 shrink-0">
                            <div className="flex items-baseline gap-1">
                              <span className="inline-flex items-baseline tabular-nums tracking-tight leading-none">
                                <span
                                  className="text-xl font-extrabold"
                                  style={{ fontSize: `${Math.round(20 * fontScaleMultiplier)}px` }}
                                >
                                  {clockStr.slice(0, 5)}
                                </span>
                                <span
                                  className="font-bold text-rose-400 ml-0.5"
                                  style={{ fontSize: `${Math.round(11 * fontScaleMultiplier)}px` }}
                                >
                                  .{clockStr.slice(6)}
                                </span>
                              </span>
                              {tzLabel && (
                                <span className={`text-[10px] font-bold ${activeThemeMeta.subTextClass}`}>
                                  {tzLabel}
                                </span>
                              )}
                            </div>
                            <div className={`text-[10px] truncate max-w-[115px] mt-1 ${activeThemeMeta.subTextClass}`}>
                              {locationName}
                            </div>
                          </div>

                          <div className="flex-1 min-w-0 border-l border-white/15 pl-3">
                            <div className={`text-[11px] font-extrabold tabular-nums truncate ${activeThemeMeta.accentTextClass}`}>
                              {nextPrayer
                                ? `${nextPrayer.label} ${nextPrayer.timeStr} · ${nextPrayer.countdown}`
                                : 'Jadwal Sholat'}
                            </div>
                            <div className={`text-[10px] truncate mt-0.5 ${activeThemeMeta.subTextClass}`}>
                              {hijriFullLabel}
                              {displayPrefs.showPasaran ? ` · ${pasaranLabel}` : ''}
                            </div>
                          </div>

                          {displayPrefs.showWeather && weather && (
                            <div className="shrink-0 text-right">
                              <div className="text-xs font-extrabold tabular-nums">{weather.tempC}°C</div>
                            </div>
                          )}
                        </div>
                        <div className="w-full h-1 rounded-full bg-white/15 overflow-hidden">
                          <motion.div
                            className="h-full rounded-full bg-amber-300"
                            animate={{ width: `${Math.round(pct)}%` }}
                            transition={{ duration: 0.45, ease: 'easeOut' }}
                          />
                        </div>
                      </div>
                    )}

                    {widgetSizePreview === 'timeline' && (
                      <div
                        className={`rounded-2xl border text-white p-4 space-y-3 shadow-lg transition-colors ${
                          widgetTheme === 'emerald'
                            ? activeThemeMeta.containerClass
                            : widgetTheme === 'glass'
                              ? activeThemeMeta.containerClass
                              : 'border-slate-700/80 bg-gradient-to-br from-slate-900 via-[#1f2942] to-[#3c2d42]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-baseline gap-2">
                              <span className="text-base font-extrabold">
                                {activeIqamah
                                  ? `Iqamah ${activeIqamah.label}`
                                  : nextPrayer
                                    ? nextPrayer.label
                                    : 'Jadwal Sholat'}
                              </span>
                              <span className="text-sm font-bold text-amber-200 tabular-nums">
                                {activeIqamah ? activeIqamah.iqamahTimeStr : nextPrayer?.timeStr || '--:--'}
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-200/85 truncate">
                              {locationName} · {hijriFullLabel}
                            </div>
                          </div>
                          <div className={`px-2.5 py-1 rounded-lg border text-xs font-extrabold tabular-nums shrink-0 ${activeIqamah ? 'bg-amber-400/25 border-amber-300/60 text-amber-200' : 'bg-white/15 border-white/20'}`}>
                            {activeIqamah ? activeIqamahStr : nextPrayer ? nextPrayer.countdown : '--:--:--'}
                          </div>
                        </div>

                        <div className="w-full h-1.5 rounded-full bg-white/15 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-amber-300 transition-all duration-500"
                            style={{ width: `${Math.round(pct)}%` }}
                          />
                        </div>

                        <div className="grid grid-cols-5 gap-1.5">
                          {WAJIB_LIST.map((w) => {
                            const active = nextPrayer?.key === w.key;
                            return (
                              <div
                                key={w.key}
                                className={`rounded-xl py-2 px-1 text-center border transition-colors ${
                                  active
                                    ? 'bg-emerald-600/90 border-emerald-300 text-white'
                                    : 'bg-slate-900/45 border-white/10 text-slate-200'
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
                    )}

                    {widgetSizePreview === 'horizon' && (
                      <div className="flex justify-center">
                        <div
                          className={`relative overflow-hidden w-52 h-52 rounded-3xl border text-white p-4 flex flex-col justify-between shadow-xl transition-colors ${
                            widgetTheme === 'emerald'
                              ? 'border-emerald-300/35 bg-gradient-to-b from-emerald-800 via-teal-800 to-emerald-950'
                              : widgetTheme === 'glass'
                                ? 'border-white/25 bg-slate-900/60 backdrop-blur-md'
                                : 'border-amber-300/30 bg-gradient-to-b from-[#1e2b4b] via-[#8c5460] to-[#342126]'
                          }`}
                        >
                          <svg
                            viewBox="0 0 200 100"
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-x-0 bottom-7 w-full opacity-55"
                            fill="none"
                          >
                            <path
                              d="M0 78 Q100 12 200 78"
                              stroke="rgba(253,230,138,0.85)"
                              strokeWidth="2"
                            />
                            <circle cx="100" cy="45" r="5" fill="#FDE68A" />
                          </svg>

                          <div className="relative flex items-start justify-between gap-2">
                            <div>
                              <div className="text-sm font-extrabold leading-tight">
                                {activeIqamah
                                  ? `Iqamah ${activeIqamah.label}`
                                  : nextPrayer
                                    ? nextPrayer.label
                                    : 'Sholat Berikutnya'}
                              </div>
                              <div className="text-base font-extrabold text-amber-200 tabular-nums mt-0.5">
                                {activeIqamah ? activeIqamahStr : nextPrayer ? nextPrayer.countdown : '--:--:--'}
                              </div>
                            </div>
                            <span className="text-[10px] font-bold text-amber-100/90 uppercase">
                              {tzLabel || 'WIB'}
                            </span>
                          </div>

                          <div className="relative space-y-1.5">
                            <div className="text-3xl font-extrabold tabular-nums tracking-tight leading-none">
                              {nextPrayer?.timeStr || '--:--'}
                            </div>
                            <div className="w-full h-1 rounded-full bg-white/20 overflow-hidden">
                              <div
                                className="h-full rounded-full bg-amber-300 transition-all duration-500"
                                style={{ width: `${Math.round(pct)}%` }}
                              />
                            </div>
                            <div className="text-[10px] text-amber-100/85 truncate">
                              {hijriFullLabel}
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {widgetSizePreview === 'asmaul' && (() => {
                      const entry = ASMAUL_HUSNA_LIST[asmaulIdx % ASMAUL_HUSNA_LIST.length];
                      return (
                        <div className="flex justify-center">
                          <div
                            className={`w-52 h-52 rounded-3xl border p-4 flex flex-col justify-between shadow-xl ${activeThemeMeta.containerClass}`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className={`text-[10px] font-bold ${activeThemeMeta.subTextClass}`}>
                                Asmaul Husna #{entry.no}
                              </span>
                              <button
                                type="button"
                                onClick={() => setAsmaulIdx((i) => (i + 1) % ASMAUL_HUSNA_LIST.length)}
                                className="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-[10px] font-bold text-white transition-colors"
                              >
                                Ganti
                              </button>
                            </div>
                            <div className="text-center space-y-1 my-auto">
                              <div dir="rtl" lang="ar" className="arab-font text-3xl font-bold text-white leading-normal">
                                {entry.arab}
                              </div>
                              <div className={`text-xs font-extrabold ${activeThemeMeta.accentTextClass}`}>
                                {entry.latin}
                              </div>
                              <div className={`text-[11px] leading-snug ${activeThemeMeta.subTextClass}`}>
                                {entry.arti}
                              </div>
                            </div>
                            <div className="text-[9px] text-center opacity-70">
                              99 Nama Allah · Ketuk Ganti
                            </div>
                          </div>
                        </div>
                      );
                    })()}

                    {widgetSizePreview === 'streak' && (
                      <div
                        className={`rounded-2xl border p-4 space-y-3 shadow-lg ${
                          widgetTheme === 'emerald'
                            ? activeThemeMeta.containerClass
                            : widgetTheme === 'glass'
                              ? activeThemeMeta.containerClass
                              : 'bg-gradient-to-br from-slate-900 via-slate-900 to-slate-950 border-slate-700 text-white'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-sm font-extrabold tabular-nums">
                              Streak: {weeklyStats.streakDays} hari
                            </div>
                            <div className="text-[11px] text-slate-300/90 truncate">
                              Konsistensi sholat 7 hari terakhir
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setPreviewDzikirDelta((n) => n + 1)}
                            className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white text-xs font-bold tabular-nums shrink-0 transition-all"
                          >
                            Dzikir: {dailyIbadah.dzikirToday + previewDzikirDelta} (+1)
                          </button>
                        </div>

                        <div className="border-t border-white/15 pt-2.5 grid grid-cols-7 gap-1.5">
                          {weeklyStats.days.map((d) => {
                            const done = d.wajibCount >= 5;
                            return (
                              <div key={d.dateKey} className="flex flex-col items-center gap-1">
                                <div
                                  className={`w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold border ${
                                    done
                                      ? 'bg-emerald-500 border-emerald-300 text-white'
                                      : 'bg-white/10 border-white/25 text-slate-200'
                                  }`}
                                >
                                  {done ? <Check className="w-3.5 h-3.5" /> : d.wajibCount}
                                </div>
                                <span
                                  className={`text-[9px] ${
                                    d.isToday ? 'text-emerald-300 font-bold' : 'text-slate-300'
                                  }`}
                                >
                                  {d.isToday ? 'Hari Ini' : d.shortLabel}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {widgetSizePreview === 'ramadhan' && (
                      <div className="rounded-2xl border border-amber-300/35 bg-gradient-to-br from-indigo-950 via-purple-950 to-slate-950 text-white p-4 space-y-3 shadow-xl">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 text-[11px] font-bold text-amber-200">
                              <Moon className="w-3.5 h-3.5" />
                              <span className="truncate">{todayFastingLabel}</span>
                            </div>
                            <div className="text-xs text-purple-100/85 mt-0.5 truncate">
                              {ramadhanInfo.isRamadhan
                                ? `Ramadhan Hari ke-${ramadhanInfo.dayOfRamadhan ?? 1}`
                                : `${ramadhanInfo.daysUntil} hari menuju Ramadhan`}
                            </div>
                          </div>
                          <span className="text-[10px] font-bold text-amber-200 tabular-nums whitespace-nowrap">
                            {hijriFullLabel}
                          </span>
                        </div>
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="text-[11px] text-purple-100/80">
                            {fastingCountdown.targetLabel}
                          </span>
                          <span className="font-mono text-2xl font-extrabold text-amber-200 tabular-nums">
                            {fastingCountdown.countdown}
                          </span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-white/15 overflow-hidden">
                          <motion.div
                            className="h-full rounded-full bg-amber-300"
                            animate={{ width: `${fastingCountdown.progress}%` }}
                            transition={{ duration: 0.45, ease: 'easeOut' }}
                          />
                        </div>
                        <div className="grid grid-cols-3 gap-1.5 text-center">
                          {[
                            { label: 'Imsak', time: timings?.Imsak || '--:--' },
                            { label: 'Subuh', time: timings?.Fajr || '--:--' },
                            { label: 'Buka', time: timings?.Maghrib || '--:--' },
                          ].map((cell) => (
                            <div key={cell.label} className="rounded-lg bg-white/10 border border-white/15 py-1.5">
                              <div className="text-[10px] text-purple-100/80">{cell.label}</div>
                              <div className="text-xs font-extrabold tabular-nums mt-0.5">{cell.time}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {widgetSizePreview === 'qibla' && (
                      <div className="flex justify-center">
                        <div className="w-56 rounded-3xl border border-teal-300/35 bg-gradient-to-br from-teal-950 via-emerald-950 to-slate-950 text-white p-4 flex flex-col items-center gap-2.5 shadow-xl">
                          <div className="w-full flex items-center justify-between text-[10px] font-bold text-teal-200">
                            <span>Arah Kiblat</span>
                            <span className={isSafar ? 'text-amber-300' : 'text-emerald-200'}>
                              {isSafar ? 'Mode Safar' : 'Mukim'}
                            </span>
                          </div>
                          <div className="relative w-20 h-20 rounded-full border-2 border-teal-300/40 bg-white/5 flex items-center justify-center">
                            <span className="absolute top-1 text-[9px] font-bold text-teal-200/80">U</span>
                            <motion.div
                              animate={{ rotate: qiblaBearing }}
                              transition={{ type: 'spring', stiffness: 120, damping: 16 }}
                              className="w-full h-full flex items-center justify-center"
                            >
                              <Navigation className="w-8 h-8 text-amber-300 fill-amber-300/30" />
                            </motion.div>
                          </div>
                          <div className="text-center space-y-0.5">
                            <div className="text-2xl font-extrabold tabular-nums leading-none">
                              {qiblaBearing.toFixed(1)}°
                            </div>
                            <div className="text-[11px] text-teal-100/80 tabular-nums">
                              {qiblaDistanceKm > 0
                                ? `${Math.round(qiblaDistanceKm).toLocaleString('id-ID')} km ke Ka'bah`
                                : locationName}
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {widgetSizePreview === 'quick' && (
                      <div className="rounded-2xl border border-slate-700 bg-gradient-to-br from-slate-900 via-emerald-950/60 to-slate-950 text-white p-4 space-y-2.5 shadow-xl">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-bold text-emerald-300">Pintasan Ibadah Cepat</span>
                          <span className="text-[10px] text-slate-300 truncate max-w-[140px]">
                            {lastSurahName}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                          {(
                            [
                              { id: 'tasbih', label: 'Tasbih', sub: `${dailyIbadah.dzikirToday}x`, Icon: Sparkles },
                              { id: 'dzikir', label: 'Dzikir', sub: 'Pagi/Petang', Icon: Moon },
                              { id: 'quran', label: 'Al-Qur\'an', sub: lastSurahName, Icon: BookOpen },
                              { id: 'masjid', label: 'Masjid', sub: 'Terdekat', Icon: Compass },
                            ] as const
                          ).map(({ id, label, sub, Icon }) => (
                            <motion.button
                              key={id}
                              whileTap={{ scale: 0.94 }}
                              type="button"
                              onClick={() => onOpenQuickAction?.(id)}
                              className="rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 p-2.5 text-center flex flex-col items-center gap-1 transition-colors"
                            >
                              <Icon className="w-4 h-4 text-emerald-300" />
                              <span className="text-[11px] font-bold">{label}</span>
                              <span className="text-[9px] text-slate-300 truncate max-w-full">{sub}</span>
                            </motion.button>
                          ))}
                        </div>
                      </div>
                    )}

                    {widgetSizePreview === 'family' && (
                      <div
                        className={`rounded-2xl border p-4 space-y-3 shadow-lg ${
                          highContrast
                            ? 'bg-black border-2 border-amber-300 text-white'
                            : 'bg-gradient-to-br from-slate-900 via-slate-900 to-slate-950 border-slate-700 text-white'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                            <Globe2 className="w-3.5 h-3.5" />
                            Kota Keluarga ({activeFamilyCities.length}/3)
                          </span>
                          {(onChangeFamilyCities || onChangeFamilyCity) && activeFamilyCities.length < 3 && (
                            <select
                              value=""
                              onChange={(e) => {
                                const preset = FAMILY_CITY_PRESETS.find((c) => c.name === e.target.value);
                                if (!preset) return;
                                if (activeFamilyCities.some((c) => c.name === preset.name)) return;
                                const next = [...activeFamilyCities, preset].slice(0, 3);
                                if (onChangeFamilyCities) onChangeFamilyCities(next);
                                else if (onChangeFamilyCity) onChangeFamilyCity(preset);
                              }}
                              className="px-2 py-1 rounded-lg bg-white/10 border border-white/20 text-[11px] font-semibold text-white"
                            >
                              <option value="" className="text-slate-900">
                                + Tambah kota...
                              </option>
                              {FAMILY_CITY_PRESETS.filter(
                                (p) => !activeFamilyCities.some((c) => c.name === p.name)
                              ).map((city) => (
                                <option key={city.name} value={city.name} className="text-slate-900">
                                  {city.name} ({city.timezoneLabel})
                                </option>
                              ))}
                            </select>
                          )}
                        </div>
                        <div className="grid grid-cols-2 gap-2.5">
                          <div className="rounded-xl bg-white/10 border border-white/10 p-3 space-y-0.5">
                            <div className="text-[10px] text-slate-300 truncate">
                              {locationName.split(',')[0] || 'Lokasi Anda'}
                            </div>
                            <div className="text-xs font-bold text-white">
                              {nextPrayer?.label || 'Subuh'}
                            </div>
                            <div className="font-mono text-xl font-extrabold text-emerald-300 tabular-nums">
                              {nextPrayer?.timeStr || '--:--'}
                            </div>
                          </div>
                          {familyCitiesPreview[0] && (
                            <div className="relative rounded-xl bg-white/10 border border-amber-300/25 p-3 space-y-0.5">
                              {activeFamilyCities.length > 1 && onChangeFamilyCities && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onChangeFamilyCities(
                                      activeFamilyCities.filter((_, i) => i !== 0)
                                    )
                                  }
                                  className="absolute right-1.5 top-1.5 rounded-full bg-white/10 p-0.5 text-slate-300 hover:bg-white/20"
                                  aria-label={`Hapus ${familyCitiesPreview[0].city.name}`}
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              )}
                              <div className="text-[10px] text-amber-200 truncate pr-4">
                                {familyCitiesPreview[0].city.name}
                              </div>
                              <div className="text-xs font-bold text-white">
                                {familyCitiesPreview[0].label}
                              </div>
                              <div className="flex items-baseline gap-1.5">
                                <span className="font-mono text-xl font-extrabold text-amber-300 tabular-nums">
                                  {familyCitiesPreview[0].timeStr}
                                </span>
                                <span className="text-[9px] font-bold text-slate-400">
                                  {familyCitiesPreview[0].tz}
                                </span>
                              </div>
                            </div>
                          )}
                        </div>
                        {familyCitiesPreview.length > 1 && (
                          <div className="flex flex-wrap gap-1.5 pt-1 border-t border-white/10">
                            {familyCitiesPreview.slice(1).map((item, idx) => (
                              <span
                                key={item.city.name}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 border border-white/15 px-2.5 py-1 text-[10px] text-slate-100 tabular-nums"
                              >
                                <span className="font-semibold text-amber-200">{item.city.name}</span>
                                <span>· {item.label} {item.timeStr} {item.tz}</span>
                                {onChangeFamilyCities && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onChangeFamilyCities(
                                        activeFamilyCities.filter((_, i) => i !== idx + 1)
                                      )
                                    }
                                    className="text-slate-300 hover:text-white"
                                    aria-label={`Hapus ${item.city.name}`}
                                  >
                                    <X className="w-3 h-3" />
                                  </button>
                                )}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {widgetSizePreview === 'khatam' && (
                      <div
                        className={`rounded-2xl border p-4 space-y-3 shadow-lg transition-colors ${activeThemeMeta.containerClass}`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className={`text-[10px] font-bold ${activeThemeMeta.subTextClass}`}>
                              Target Khatam Harian
                            </div>
                            <div className="text-sm font-extrabold truncate mt-0.5">
                              {lastSurahName}
                            </div>
                          </div>
                          <span className={`text-sm font-extrabold tabular-nums shrink-0 ${activeThemeMeta.accentTextClass}`}>
                            2/4 hal
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-white/15 overflow-hidden">
                          <div className="h-full w-1/2 rounded-full bg-amber-300" />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div className="min-h-[34px] rounded-xl bg-white/15 flex items-center justify-center text-xs font-bold text-white">
                            +1 Halaman
                          </div>
                          <div className="min-h-[34px] rounded-xl bg-white/10 flex items-center justify-center text-xs font-bold text-amber-200">
                            Lanjut Baca
                          </div>
                        </div>
                      </div>
                    )}

                    {widgetSizePreview === 'wisdom' && (() => {
                      const wt = wisdomConfig.theme;
                      const cardCls =
                        wt === 'light'
                          ? 'bg-gradient-to-br from-emerald-50 via-white to-teal-50 border-emerald-200 text-slate-900'
                          : wt === 'dark'
                            ? 'bg-gradient-to-br from-slate-900 via-slate-900 to-slate-950 border-slate-700 text-white'
                            : 'bg-gradient-to-br from-emerald-800 via-teal-800 to-emerald-950 border-emerald-500/40 text-white';
                      const metaCls =
                        wt === 'light'
                          ? 'text-emerald-700'
                          : wt === 'dark'
                            ? 'text-emerald-300'
                            : 'text-emerald-200';
                      const bodyCls =
                        wt === 'light'
                          ? 'text-slate-700'
                          : wt === 'dark'
                            ? 'text-slate-200'
                            : 'text-emerald-50';
                      return (
                        <div className={`rounded-2xl border p-4 space-y-2.5 shadow-lg ${cardCls}`}>
                          <div className="flex items-center justify-between gap-2">
                            <span className={`text-[11px] font-bold truncate ${metaCls}`}>
                              {currentWisdom.kind === 'ayat' ? 'Ayat Pilihan' : 'Hadits Pilihan'} · {currentWisdom.source}
                            </span>
                            <button
                              type="button"
                              onClick={onCycleWisdom}
                              className={`min-h-[30px] px-2.5 rounded-lg text-[11px] font-bold border transition-colors shrink-0 ${
                                wt === 'light'
                                  ? 'bg-white border-emerald-300 text-emerald-800 hover:bg-emerald-50'
                                  : 'bg-white/15 border-white/25 text-white hover:bg-white/25'
                              }`}
                            >
                              Ganti
                            </button>
                          </div>
                          <p dir="rtl" lang="ar" className="arab-font text-xl leading-[2] text-right font-semibold">
                            {currentWisdom.arabic}
                          </p>
                          <p className={`text-xs leading-relaxed ${bodyCls}`}>
                            &ldquo;{currentWisdom.translation}&rdquo;
                          </p>
                          <div className={`pt-2 border-t text-[10px] ${wt === 'light' ? 'border-emerald-200/70 text-emerald-700' : 'border-white/15 opacity-80'}`}>
                            Muslim Companion · Ketuk untuk buka {currentWisdom.surahNum ? 'surah' : 'aplikasi'}
                          </div>
                        </div>
                      );
                    })()}
                      </motion.div>
                    </AnimatePresence>
                  </div>

                  {pinFeedback && (
                    <div className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 rounded-xl px-3 py-2">
                      {pinFeedback}
                    </div>
                  )}

                  <div className="text-xs text-slate-600 dark:text-slate-300 space-y-1.5 leading-relaxed">
                    <p className="font-semibold text-slate-900 dark:text-slate-100">
                      Cara memasang widget di layar depan HP Android:
                    </p>
                    <ol className="list-decimal list-inside space-y-1">
                      <li>Tekan dan tahan area kosong di layar depan (Home Screen) HP Android.</li>
                      <li>Pilih menu <strong>Widget</strong> lalu cari <strong>Muslim Companion</strong>.</li>
                      <li>
                        Pilih salah satu dari <strong>11 gaya</strong>: <strong>Lengkap (4x3)</strong>,{' '}
                        <strong>Ringkas (4x1)</strong>, <strong>Timeline (4x2)</strong>,{' '}
                        <strong>Horizon (2x2)</strong>, <strong>Ramadhan &amp; Puasa</strong>,{' '}
                        <strong>Kiblat &amp; Safar</strong>, <strong>Pintasan Cepat</strong>,{' '}
                        <strong>Kota Keluarga (4x2)</strong>, <strong>Asmaul Husna (2x2)</strong>,{' '}
                        <strong>Streak &amp; Dzikir +1</strong>, atau <strong>Ayat &amp; Hadits</strong>.
                      </li>
                    </ol>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2">
                    {inApk && (
                      <button
                        type="button"
                        onClick={() => {
                          const ok = pinNativeAndroidWidget(widgetSizePreview);
                          setPinFeedback(
                            ok
                              ? 'Permintaan pemasangan widget dikirim ke layar depan perangkat Anda.'
                              : 'Launcher tidak mendukung pin otomatis. Pasang manual lewat tekan-tahan layar depan.'
                          );
                        }}
                        className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white text-sm font-semibold flex items-center justify-center gap-2 border border-slate-700"
                      >
                        <Pin className="w-4 h-4" />
                        <span>Pasang Widget Ini</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        onSyncHomeWidget();
                        if (inApk) setWidgetModalOpen(false);
                      }}
                      className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold flex items-center justify-center gap-2"
                    >
                      <RefreshCw className="w-4 h-4" />
                      <span>
                        {inApk ? 'Sinkronkan Semua Widget' : 'Sinkronkan Jam, Tema & Widget'}
                      </span>
                    </button>
                  </div>
                </motion.div>
              ) : (
                /* Lockscreen Wallpaper Studio */
                <motion.div
                  key="studio-wallpaper-tab"
                  initial={{ opacity: 0, x: 12 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -12 }}
                  transition={{ duration: 0.2 }}
                  className="space-y-4"
                >
                  {/* Animated 9:19 Phone Lockscreen Canvas Preview */}
                  <div className="flex flex-col items-center gap-2.5">
                    <motion.div
                      key={`${lockscreenWallpaper.scene}-${customLockscreenPhoto ? 'custom' : 'scene'}`}
                      initial={{ scale: 0.96, opacity: 0.8 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ type: 'spring', stiffness: 340, damping: 24 }}
                      className="relative p-[3px] rounded-[31px] bg-gradient-to-b from-emerald-400/55 via-slate-700 to-amber-300/40 shadow-[0_18px_45px_-12px_rgba(16,185,129,0.42)]"
                    >
                      <div className="w-[215px] sm:w-[235px] aspect-[9/19] rounded-[28px] border-[2px] border-slate-900 bg-slate-950 overflow-hidden relative">
                        <span
                          aria-hidden="true"
                          className="absolute top-2.5 left-1/2 -translate-x-1/2 w-16 h-4 rounded-full bg-black/80 z-10 pointer-events-none"
                        />
                        <canvas
                          ref={wallpaperCanvasRef}
                          width={540}
                          height={1140}
                          className="w-full h-full object-cover block"
                        />
                        {simulateSystemClock && (
                          <div
                            aria-hidden="true"
                            className={`pointer-events-none absolute inset-x-0 flex flex-col items-center z-10 text-white/45 ${
                              lockscreenWallpaper.safeZonePreset === 'samsung'
                                ? 'top-[13%]'
                                : lockscreenWallpaper.safeZonePreset === 'xiaomi'
                                  ? 'top-[15%]'
                                  : lockscreenWallpaper.safeZonePreset === 'pixel'
                                    ? 'top-[19%]'
                                    : 'top-[16%]'
                            }`}
                          >
                            <span className="text-[10px] font-medium tracking-wide drop-shadow">
                              Area Jam Sistem ({lockscreenWallpaper.safeZonePreset || 'default'})
                            </span>
                            <span className="inline-flex items-baseline font-mono leading-none tracking-tight tabular-nums drop-shadow">
                              <span className="text-4xl font-bold">{clockStr.slice(0, 5)}</span>
                              <span className="text-base font-bold text-rose-400/90 ml-0.5">
                                .{clockStr.slice(6)}
                              </span>
                            </span>
                          </div>
                        )}
                        {lockscreenWallpaper.nightDimEnabled && (
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 bg-[#02050c]/40 z-[5]"
                          />
                        )}
                      </div>
                    </motion.div>
                    <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={simulateSystemClock}
                        onChange={(e) => setSimulateSystemClock(e.target.checked)}
                        className="w-4 h-4 accent-emerald-600"
                      />
                      <span>Tampilkan simulasi jam sistem pada pratinjau</span>
                    </label>
                    <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400 text-center max-w-[300px]">
                      Wallpaper statis tidak bisa menjalankan detik. Gunakan <strong>Wallpaper Hidup (Detik Live)</strong> di bawah, atau pasang widget di layar kunci via <em>Good Lock → LockStar</em> agar detik merah <span className="font-bold text-rose-400">.SS</span> berjalan langsung.
                    </p>
                  </div>

                  {/* Real Android Status & Drift Auto-Restore Banner */}
                  {inApk && (
                    <motion.div
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={`rounded-xl border p-3 flex items-start gap-2.5 text-xs ${
                        wallpaperStatus?.status === 'blocked' || wallpaperStatus?.status === 'error'
                          ? 'bg-rose-50 dark:bg-rose-950/35 border-rose-200 dark:border-rose-800/70 text-rose-800 dark:text-rose-200'
                          : wallpaperStatus?.status === 'applied' || wallpaperStatus?.status === 'restored'
                            ? 'bg-emerald-50/80 dark:bg-emerald-950/35 border-emerald-200 dark:border-emerald-800/70 text-emerald-900 dark:text-emerald-200'
                            : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {wallpaperStatus?.status === 'blocked' || wallpaperStatus?.status === 'error' ? (
                        <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                      ) : (
                        <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                      )}
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="font-bold flex flex-wrap items-center gap-1.5">
                          <span>
                            {wallpaperStatus?.status === 'restored'
                              ? 'Dipulihkan Otomatis'
                              : wallpaperStatus?.status === 'applied'
                                ? 'Terpasang & Terlindungi'
                                : wallpaperStatus?.status === 'blocked'
                                  ? 'Dibatasi Sistem/OEM'
                                  : wallpaperStatus?.status === 'error'
                                    ? 'Gagal Memasang Wallpaper'
                                    : 'Siap Dipasang'}
                          </span>
                          {wallpaperStatus && wallpaperStatus.appliedAt > 0 && (
                            <span className="font-medium opacity-80">
                              · {formatAppliedTime(wallpaperStatus.appliedAt)}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] opacity-85 leading-snug">
                          {wallpaperStatus?.error
                            ? wallpaperStatus.error
                            : wallpaperStatus && wallpaperStatus.restoreCount > 0
                              ? `Terdeteksi terhapus oleh sistem dan dipulihkan otomatis (${wallpaperStatus.restoreCount}x).`
                              : 'Cadangan wallpaper tersimpan lokal agar cepat pulih bila terhapus sistem.'}
                        </p>
                        <div className="flex flex-wrap items-center gap-2 pt-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              const res = testNativeLockscreenWallpaperRestore();
                              if (!res) {
                                setRestoreTestMsg({
                                  ok: false,
                                  text: 'Tes pemulihan hanya berjalan langsung di APK Android.',
                                });
                              } else {
                                setRestoreTestMsg({
                                  ok: Boolean(res.lastRestoreTestOk),
                                  text:
                                    res.lastRestoreTestDetail ||
                                    (res.lastRestoreTestOk
                                      ? 'Pemulihan otomatis berhasil.'
                                      : 'Sistem memblokir pemulihan otomatis.'),
                                });
                              }
                            }}
                            className="min-h-[32px] px-2.5 rounded-lg bg-white/85 dark:bg-slate-900 border border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-200 text-[11px] font-semibold inline-flex items-center gap-1.5 hover:bg-white transition-colors"
                          >
                            <RefreshCw className="w-3 h-3" />
                            <span>Tes Pemulihan</span>
                          </button>
                          {(restoreTestMsg || (wallpaperStatus?.lastRestoreTestAt ?? 0) > 0) && (
                            <span
                              className={`text-[10px] font-medium ${
                                (restoreTestMsg?.ok ?? wallpaperStatus?.lastRestoreTestOk)
                                  ? 'text-emerald-700 dark:text-emerald-300'
                                  : 'text-rose-700 dark:text-rose-300'
                              }`}
                            >
                              {restoreTestMsg?.text || wallpaperStatus?.lastRestoreTestDetail}
                            </span>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {/* Background Location & Battery Readiness Check inside Wallpaper tab */}
                  {inApk && bgLocDiag && (() => {
                    const ready = bgLocDiag.hasBg && bgLocDiag.ignoringBattery && bgLocDiag.deviceGpsOn;
                    const lastSyncLabel = bgLocDiag.lastSyncAt > 0
                      ? new Date(bgLocDiag.lastSyncAt).toLocaleTimeString('id-ID', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })
                      : null;
                    return (
                      <div
                        className={`rounded-xl border p-3 text-xs space-y-2 ${
                          ready
                            ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/60 text-emerald-900 dark:text-emerald-200'
                            : 'bg-amber-50 dark:bg-amber-950/35 border-amber-300 dark:border-amber-800/70 text-amber-950 dark:text-amber-100'
                        }`}
                      >
                        <div className="flex items-start gap-2">
                          <Navigation className={`w-4 h-4 shrink-0 mt-0.5 ${ready ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}`} />
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <div className="font-bold">
                              {ready ? 'Lokasi Otomatis Layar Kunci Siap' : 'Izin Lokasi Latar Belum Lengkap'}
                              {lastSyncLabel ? <span className="font-normal opacity-75"> · {lastSyncLabel}</span> : null}
                            </div>
                            <p className="text-[11px] opacity-85 leading-snug">
                              {bgLocDiag.detail || (ready
                                ? 'Desa, cuaca & jadwal diperbarui otomatis saat berpindah.'
                                : 'Aktifkan izin di bawah agar lokasi berubah otomatis saat layar terkunci.')}
                            </p>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {!bgLocDiag.hasBg && (
                            <button
                              type="button"
                              onClick={() => requestNativeBackgroundLocationPermission()}
                              className="min-h-[32px] px-2.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-semibold"
                            >
                              Izinkan Lokasi Sepanjang Waktu
                            </button>
                          )}
                          {!bgLocDiag.ignoringBattery && (
                            <button
                              type="button"
                              onClick={() => openAndroidBatterySettings()}
                              className="min-h-[32px] px-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-semibold"
                            >
                              Baterai Tidak Dibatasi
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={syncingBgLoc}
                            onClick={() => {
                              setSyncingBgLoc(true);
                              const ok = triggerNativeBgLocationSyncNow();
                              if (!ok) {
                                setSyncingBgLoc(false);
                              } else {
                                window.setTimeout(() => setSyncingBgLoc(false), 6000);
                              }
                            }}
                            className="min-h-[32px] px-2.5 rounded-lg bg-white/85 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 text-[11px] font-semibold inline-flex items-center gap-1.5"
                          >
                            <RefreshCw className={`w-3 h-3 ${syncingBgLoc ? 'animate-spin' : ''}`} />
                            <span>{syncingBgLoc ? 'Menyinkronkan...' : 'Cek Lokasi Sekarang'}</span>
                          </button>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Auto Apply & Auto Restore Switches */}
                  <div className="rounded-xl bg-emerald-50/70 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-800/60 p-3.5 space-y-3">
                    <label className="flex items-center justify-between gap-3 cursor-pointer">
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                          Wallpaper Layar Kunci Otomatis
                        </div>
                        <div className="text-[11px] text-slate-600 dark:text-slate-300">
                          Perbarui saat pergantian sholat, ayat &amp; setelah HP dinyalakan ulang
                        </div>
                      </div>
                      <input
                        type="checkbox"
                        checked={lockscreenWallpaper.enabled}
                        onChange={(e) => onUpdateLockscreenWallpaper({ enabled: e.target.checked })}
                        className="w-5 h-5 accent-emerald-600 shrink-0"
                      />
                    </label>

                    <div className="pt-2.5 border-t border-emerald-200/70 dark:border-emerald-800/50 space-y-2.5">
                      <label className="flex items-center justify-between gap-3 cursor-pointer text-xs text-slate-800 dark:text-slate-200">
                        <div className="min-w-0">
                          <span className="font-semibold">Otomatis Pulihkan Jika Hilang Sendiri</span>
                          <p className="text-[11px] text-slate-600 dark:text-slate-400">
                            Cek &amp; pasang ulang otomatis bila One UI / MIUI / ColorOS mereset layar kunci
                          </p>
                        </div>
                        <input
                          type="checkbox"
                          checked={lockscreenWallpaper.autoRestore !== false}
                          onChange={(e) =>
                            onUpdateLockscreenWallpaper({ autoRestore: e.target.checked })
                          }
                          className="w-4 h-4 accent-emerald-600 shrink-0"
                        />
                      </label>

                      <div className="space-y-1.5">
                        <div className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
                          Target Pemasangan (solusi jika sering hilang di HP tertentu):
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          {(
                            [
                              { id: 'lock' as LockscreenWallpaperTarget, label: 'Layar Kunci Saja' },
                              { id: 'both' as LockscreenWallpaperTarget, label: 'Kunci + Beranda' },
                            ] as const
                          ).map((opt) => {
                            const active = (lockscreenWallpaper.applyTarget || 'lock') === opt.id;
                            return (
                              <motion.button
                                key={opt.id}
                                whileTap={{ scale: 0.97 }}
                                type="button"
                                onClick={() => onUpdateLockscreenWallpaper({ applyTarget: opt.id })}
                                className={`min-h-[36px] px-2.5 rounded-lg border text-[11px] font-bold transition-colors ${
                                  active
                                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                                    : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                                }`}
                              >
                                {opt.label}
                              </motion.button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Quick Lockscreen Presets */}
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300">
                      <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                      <span>Preset Cepat:</span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                      {(
                        [
                          {
                            id: 'minimal',
                            label: 'Minimalis',
                            patch: {
                              scene: 'night' as LockscreenWallpaperScene,
                              showWisdom: false,
                              showSchedule: true,
                              showSunnahStrip: false,
                              showLocationBadge: true,
                              showRamadhanBadge: false,
                              layoutStyle: 'centered' as LockscreenWallpaperLayout,
                              overlayDim: 0.35,
                            },
                          },
                          {
                            id: 'complete',
                            label: 'Lengkap',
                            patch: {
                              scene: 'auto' as LockscreenWallpaperScene,
                              showWisdom: true,
                              showSchedule: true,
                              showSunnahStrip: true,
                              showLocationBadge: true,
                              showRamadhanBadge: true,
                              layoutStyle: 'centered' as LockscreenWallpaperLayout,
                              overlayDim: 0.45,
                            },
                          },
                          {
                            id: 'ramadhan',
                            label: 'Ramadhan',
                            patch: {
                              scene: 'ramadhan' as LockscreenWallpaperScene,
                              showWisdom: true,
                              showSchedule: true,
                              showSunnahStrip: false,
                              showLocationBadge: true,
                              showRamadhanBadge: true,
                              layoutStyle: 'centered' as LockscreenWallpaperLayout,
                              overlayDim: 0.4,
                            },
                          },
                          {
                            id: 'oled',
                            label: 'OLED Hemat',
                            patch: {
                              scene: 'oled' as LockscreenWallpaperScene,
                              showWisdom: true,
                              showSchedule: true,
                              showSunnahStrip: false,
                              showLocationBadge: true,
                              showRamadhanBadge: false,
                              layoutStyle: 'left' as LockscreenWallpaperLayout,
                              overlayDim: 0.2,
                            },
                          },
                        ] as const
                      ).map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => onUpdateLockscreenWallpaper(p.patch)}
                          className="min-h-[36px] px-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 border border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-800 dark:text-slate-200 transition-colors"
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Scene / Background Selector */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                        Latar Masjid &amp; Langit:
                      </span>
                      <div className="flex items-center gap-1.5">
                        <input
                          ref={photoInputRef}
                          type="file"
                          accept="image/*"
                          onChange={handlePhotoUpload}
                          className="hidden"
                        />
                        <button
                          type="button"
                          onClick={() => photoInputRef.current?.click()}
                          className="min-h-[32px] px-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-[11px] font-semibold inline-flex items-center gap-1"
                        >
                          <ImagePlus className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                          <span>{customLockscreenPhoto ? 'Ganti Foto' : 'Foto Sendiri'}</span>
                        </button>
                        {customLockscreenPhoto && (
                          <button
                            type="button"
                            onClick={() => onChangeCustomLockscreenPhoto('')}
                            aria-label="Hapus foto kustom"
                            className="min-h-[32px] px-2 rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800 text-[11px] font-semibold inline-flex items-center gap-1"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Reset</span>
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-4 sm:grid-cols-7 gap-1.5">
                      {(
                        [
                          { id: 'auto', label: 'Auto' },
                          { id: 'sunset', label: 'Senja' },
                          { id: 'night', label: 'Malam' },
                          { id: 'dawn', label: 'Fajar' },
                          { id: 'emerald', label: 'Zamrud' },
                          { id: 'ramadhan', label: 'Ramadhan' },
                          { id: 'oled', label: 'OLED' },
                        ] as Array<{ id: LockscreenWallpaperScene; label: string }>
                      ).map((sc) => (
                        <button
                          key={sc.id}
                          type="button"
                          disabled={Boolean(customLockscreenPhoto)}
                          onClick={() => onUpdateLockscreenWallpaper({ scene: sc.id })}
                          className={`min-h-[34px] px-1 rounded-lg border text-[11px] font-semibold transition-all disabled:opacity-45 truncate ${
                            lockscreenWallpaper.scene === sc.id && !customLockscreenPhoto
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                          }`}
                        >
                          {sc.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Overlay Elements, Alignment & Dimmer */}
                  <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/70 p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                        Informasi di Wallpaper:
                      </div>
                      <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden bg-white dark:bg-slate-900">
                        {(
                          [
                            { id: 'centered', label: 'Tengah', Icon: AlignCenter },
                            { id: 'left', label: 'Kiri', Icon: AlignLeft },
                          ] as const
                        ).map(({ id, label, Icon }) => {
                          const active = (lockscreenWallpaper.layoutStyle || 'centered') === id;
                          return (
                            <button
                              key={id}
                              type="button"
                              onClick={() => onUpdateLockscreenWallpaper({ layoutStyle: id })}
                              className={`min-h-[30px] px-2.5 text-[11px] font-semibold inline-flex items-center gap-1 transition-colors ${
                                active
                                  ? 'bg-emerald-600 text-white'
                                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                              }`}
                            >
                              <Icon className="w-3 h-3" />
                              <span>{label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <label className="flex items-center justify-between gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                      <span>Lencana Lokasi &amp; Tanggal Hijriah</span>
                      <input
                        type="checkbox"
                        checked={lockscreenWallpaper.showLocationBadge !== false}
                        onChange={(e) =>
                          onUpdateLockscreenWallpaper({ showLocationBadge: e.target.checked })
                        }
                        className="w-4 h-4 accent-emerald-600"
                      />
                    </label>
                    <label className="flex items-center justify-between gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                      <span>Lencana Ramadhan / Hitung Mundur</span>
                      <input
                        type="checkbox"
                        checked={lockscreenWallpaper.showRamadhanBadge !== false}
                        onChange={(e) =>
                          onUpdateLockscreenWallpaper({ showRamadhanBadge: e.target.checked })
                        }
                        className="w-4 h-4 accent-emerald-600"
                      />
                    </label>
                    <label className="flex items-center justify-between gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                      <span>Ayat Al-Qur&apos;an / Hadits &amp; Terjemahan</span>
                      <input
                        type="checkbox"
                        checked={lockscreenWallpaper.showWisdom}
                        onChange={(e) => onUpdateLockscreenWallpaper({ showWisdom: e.target.checked })}
                        className="w-4 h-4 accent-emerald-600"
                      />
                    </label>
                    <label className="flex items-center justify-between gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                      <span>Jadwal 6 Waktu (Subuh, Terbit, Dzuhur, Ashar, Maghrib, Isya)</span>
                      <input
                        type="checkbox"
                        checked={lockscreenWallpaper.showSchedule}
                        onChange={(e) => onUpdateLockscreenWallpaper({ showSchedule: e.target.checked })}
                        className="w-4 h-4 accent-emerald-600"
                      />
                    </label>
                    <label className="flex items-center justify-between gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                      <span>Waktu Sunnah &amp; Terlarang (Ishraq · Istiwa · Isfirar)</span>
                      <input
                        type="checkbox"
                        checked={lockscreenWallpaper.showSunnahStrip}
                        onChange={(e) => onUpdateLockscreenWallpaper({ showSunnahStrip: e.target.checked })}
                        className="w-4 h-4 accent-emerald-600"
                      />
                    </label>
                    <label className="flex items-center justify-between gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                      <span>Atmosfer Adaptif Cuaca (Hujan · Awan · Cerah)</span>
                      <input
                        type="checkbox"
                        checked={Boolean(lockscreenWallpaper.weatherAdaptive)}
                        onChange={(e) => onUpdateLockscreenWallpaper({ weatherAdaptive: e.target.checked })}
                        className="w-4 h-4 accent-emerald-600"
                      />
                    </label>
                    <label className="flex items-center justify-between gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                      <span>Ringkasan Besok Setelah Isya (Subuh &amp; Tahajud/Puasa)</span>
                      <input
                        type="checkbox"
                        checked={lockscreenWallpaper.showTomorrowAfterIsha !== false}
                        onChange={(e) =>
                          onUpdateLockscreenWallpaper({ showTomorrowAfterIsha: e.target.checked })
                        }
                        className="w-4 h-4 accent-emerald-600"
                      />
                    </label>
                    <label className="flex items-center justify-between gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                      <span>Mode Hemat Daya (Tunda render saat baterai &lt; 15%)</span>
                      <input
                        type="checkbox"
                        checked={lockscreenWallpaper.lowBatteryGuard !== false}
                        onChange={(e) =>
                          onUpdateLockscreenWallpaper({ lowBatteryGuard: e.target.checked })
                        }
                        className="w-4 h-4 accent-emerald-600"
                      />
                    </label>
                    <label className="flex items-center justify-between gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                      <span>Mode Malam Ekstra Redup (Anti-silau 23:00–04:00)</span>
                      <input
                        type="checkbox"
                        checked={Boolean(lockscreenWallpaper.nightDimEnabled)}
                        onChange={(e) =>
                          onUpdateLockscreenWallpaper({ nightDimEnabled: e.target.checked })
                        }
                        className="w-4 h-4 accent-emerald-600"
                      />
                    </label>
                    <label className="flex items-center justify-between gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                      <span>Tema Musiman Otomatis (Jumat, Dzulhijjah, Nuzulul Qur&apos;an)</span>
                      <input
                        type="checkbox"
                        checked={lockscreenWallpaper.seasonalThemeEnabled !== false}
                        onChange={(e) =>
                          onUpdateLockscreenWallpaper({ seasonalThemeEnabled: e.target.checked })
                        }
                        className="w-4 h-4 accent-emerald-600"
                      />
                    </label>

                    <div className="pt-1.5 border-t border-slate-200/70 dark:border-slate-700/60">
                      <button
                        type="button"
                        onClick={() => setOemGuideOpen((v) => !v)}
                        className="w-full min-h-[34px] flex items-center justify-between text-[11px] font-bold text-slate-700 dark:text-slate-300"
                      >
                        <span>Panduan Anti-Hilang per Merek HP</span>
                        <ChevronDown
                          className={`w-3.5 h-3.5 transition-transform ${oemGuideOpen ? 'rotate-180' : ''}`}
                        />
                      </button>
                      {oemGuideOpen && (
                        <ul className="mt-1.5 space-y-1 text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed pl-3 list-disc">
                          <li><strong>Xiaomi / HyperOS:</strong> Matikan <em>Wallpaper Carousel</em>, aktifkan <em>Mulai Otomatis</em>, dan set Baterai ke <em>Tidak dibatasi</em>.</li>
                          <li><strong>Samsung One UI:</strong> Matikan <em>Dynamic Lock Screen</em>, lalu kecualikan aplikasi dari <em>Sleeping Apps</em>.</li>
                          <li><strong>Oppo / Realme (ColorOS):</strong> Matikan <em>Lock Screen Magazine</em> dan izinkan aktivitas latar belakang.</li>
                          <li><strong>Vivo (FuntouchOS):</strong> Matikan <em>Poster Layar Kunci</em> dan kunci aplikasi di daftar Recent Apps.</li>
                        </ul>
                      )}
                    </div>

                    {/* Device Safe-Zone Preset */}
                    <div className="pt-1.5 border-t border-slate-200/70 dark:border-slate-700/60 space-y-1.5">
                      <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
                        Zona Aman Layar Kunci (Anti-Tertutup Jam/Tombol):
                      </span>
                      <div className="grid grid-cols-4 gap-1.5">
                        {(
                          [
                            { id: 'default', label: 'Standar' },
                            { id: 'samsung', label: 'Samsung' },
                            { id: 'xiaomi', label: 'Xiaomi' },
                            { id: 'pixel', label: 'Pixel' },
                          ] as Array<{ id: LockscreenSafeZonePreset; label: string }>
                        ).map((zp) => {
                          const active = (lockscreenWallpaper.safeZonePreset || 'default') === zp.id;
                          return (
                            <button
                              key={zp.id}
                              type="button"
                              onClick={() => onUpdateLockscreenWallpaper({ safeZonePreset: zp.id })}
                              className={`min-h-[32px] px-1 rounded-lg border text-[11px] font-semibold transition-colors ${
                                active
                                  ? 'bg-emerald-600 text-white border-emerald-600'
                                  : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                              }`}
                            >
                              {zp.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Personal Daily Note */}
                    <div className="pt-1.5 space-y-1">
                      <div className="flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-400">
                        <span>Catatan / Target Pribadi di Wallpaper</span>
                        <span className="tabular-nums">{(lockscreenWallpaper.personalNote || '').length}/80</span>
                      </div>
                      <input
                        type="text"
                        maxLength={80}
                        placeholder="Contoh: Target tilawah 1 juz hari ini..."
                        value={lockscreenWallpaper.personalNote || ''}
                        onChange={(e) =>
                          onUpdateLockscreenWallpaper({ personalNote: e.target.value.slice(0, 80) })
                        }
                        className="w-full min-h-[36px] px-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>

                    <div className="pt-1 space-y-1">
                      <div className="flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-400">
                        <span>Kegelapan Scrim Bawah</span>
                        <span className="tabular-nums font-semibold">
                          {Math.round(lockscreenWallpaper.overlayDim * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0.15}
                        max={0.7}
                        step={0.05}
                        value={lockscreenWallpaper.overlayDim}
                        onChange={(e) =>
                          onUpdateLockscreenWallpaper({ overlayDim: Number(e.target.value) })
                        }
                        className="w-full accent-emerald-600"
                      />
                    </div>
                  </div>

                  {/* Multi-Photo Slideshow Rotation */}
                  {onChangeLockscreenSlideshowPhotos && (
                    <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/70 p-3.5 space-y-2.5">
                      <label className="flex items-center justify-between gap-2 cursor-pointer">
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                            Slideshow Foto Lokal (Maks. 5 Foto)
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            Berganti otomatis di setiap pergantian waktu sholat
                          </div>
                        </div>
                        <input
                          type="checkbox"
                          checked={Boolean(lockscreenWallpaper.slideshowEnabled)}
                          onChange={(e) =>
                            onUpdateLockscreenWallpaper({ slideshowEnabled: e.target.checked })
                          }
                          className="w-4 h-4 accent-emerald-600 shrink-0"
                        />
                      </label>
                      <div className="flex items-center gap-2 flex-wrap">
                        <input
                          ref={slideshowInputRef}
                          type="file"
                          accept="image/*"
                          multiple
                          onChange={handleSlideshowUpload}
                          className="hidden"
                        />
                        {lockscreenSlideshowPhotos.map((src, idx) => (
                          <div key={idx} className="relative w-12 h-16 rounded-lg overflow-hidden border border-slate-300 dark:border-slate-600">
                            <img src={src} alt={`Slide ${idx + 1}`} className="w-full h-full object-cover" />
                            <button
                              type="button"
                              aria-label={`Hapus foto slideshow ${idx + 1}`}
                              onClick={() =>
                                onChangeLockscreenSlideshowPhotos(
                                  lockscreenSlideshowPhotos.filter((_, i) => i !== idx)
                                )
                              }
                              className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-black/70 text-white flex items-center justify-center"
                            >
                              <X className="w-2.5 h-2.5" />
                            </button>
                          </div>
                        ))}
                        {lockscreenSlideshowPhotos.length < 5 && (
                          <button
                            type="button"
                            onClick={() => slideshowInputRef.current?.click()}
                            className="w-12 h-16 rounded-lg border-2 border-dashed border-slate-300 dark:border-slate-600 hover:border-emerald-500 flex flex-col items-center justify-center text-[10px] font-semibold text-slate-500 dark:text-slate-400"
                          >
                            <Plus className="w-4 h-4" />
                            <span>{lockscreenSlideshowPhotos.length}/5</span>
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Live Android Lockscreen Notification Preview + Quiet Hours + Interactive Actions */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                        Pratinjau Kartu Notifikasi Layar Kunci:
                      </span>
                      <button
                        type="button"
                        onClick={onOpenPushCenter}
                        className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
                      >
                        Atur Notifikasi
                      </button>
                    </div>
                    <div
                      className={`rounded-2xl border p-3.5 space-y-2 shadow-sm ${
                        wisdomConfig.theme === 'light'
                          ? 'bg-emerald-50 border-emerald-200 text-slate-900'
                          : wisdomConfig.theme === 'dark'
                            ? 'bg-slate-900 border-slate-700 text-white'
                            : 'bg-gradient-to-br from-emerald-800 to-teal-950 border-emerald-500/40 text-white'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[10px] font-bold opacity-85">
                        <span>
                          {currentWisdom.kind === 'ayat' ? 'Ayat Pilihan' : 'Hadits Pilihan'} · {currentWisdom.source}
                        </span>
                        <span>
                          Tiap {wisdomConfig.intervalHours >= 24 ? '24 jam' : `${wisdomConfig.intervalHours} jam`}
                        </span>
                      </div>
                      <p dir="rtl" lang="ar" className="arab-font text-base text-right leading-relaxed font-semibold line-clamp-1">
                        {currentWisdom.arabic}
                      </p>
                      <p className="text-[11px] opacity-90 line-clamp-2 leading-snug">
                        &ldquo;{currentWisdom.translation}&rdquo;
                      </p>
                      <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px] font-bold border-t border-current/15">
                        <button type="button" onClick={onCycleWisdom} className="hover:underline">
                          Ganti
                        </button>
                        <button type="button" onClick={onCopyWisdom} className="hover:underline">
                          Salin
                        </button>
                        {currentWisdom.surahNum ? (
                          <button
                            type="button"
                            onClick={() => onOpenWisdomSurah(currentWisdom.surahNum!, currentWisdom.ayatNum)}
                            className="hover:underline"
                          >
                            Buka Surah
                          </button>
                        ) : null}
                      </div>
                      {wisdomConfig.interactiveActions !== false && (
                        <div className="flex flex-wrap items-center gap-1.5 pt-1">
                          <span className="px-2 py-1 rounded-lg bg-white/15 border border-white/20 text-[10px] font-bold">
                            ✓ Sudah Sholat
                          </span>
                          <span className="px-2 py-1 rounded-lg bg-white/15 border border-white/20 text-[10px] font-bold">
                            +1 Tasbih
                          </span>
                          <span className="px-2 py-1 rounded-lg bg-white/15 border border-white/20 text-[10px] font-bold">
                            Dzikir
                          </span>
                        </div>
                      )}
                    </div>

                    {onUpdateWisdomConfig && (
                      <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/70 p-3 space-y-2 text-xs">
                        <label className="flex items-center justify-between gap-2 cursor-pointer text-slate-700 dark:text-slate-300">
                          <span>Tombol Aksi Interaktif (Sudah Sholat, +1 Tasbih, Dzikir)</span>
                          <input
                            type="checkbox"
                            checked={wisdomConfig.interactiveActions !== false}
                            onChange={(e) =>
                              onUpdateWisdomConfig({ interactiveActions: e.target.checked })
                            }
                            className="w-4 h-4 accent-emerald-600 shrink-0"
                          />
                        </label>
                        <label className="flex items-center justify-between gap-2 cursor-pointer text-slate-700 dark:text-slate-300">
                          <span>Jam Tenang Notifikasi (Quiet Hours)</span>
                          <input
                            type="checkbox"
                            checked={Boolean(wisdomConfig.quietHoursEnabled)}
                            onChange={(e) =>
                              onUpdateWisdomConfig({ quietHoursEnabled: e.target.checked })
                            }
                            className="w-4 h-4 accent-emerald-600 shrink-0"
                          />
                        </label>
                        {wisdomConfig.quietHoursEnabled && (
                          <div className="flex items-center gap-2 text-[11px] text-slate-600 dark:text-slate-400">
                            <span>Mulai</span>
                            <select
                              value={wisdomConfig.quietStartHour ?? 22}
                              onChange={(e) =>
                                onUpdateWisdomConfig({ quietStartHour: Number(e.target.value) })
                              }
                              className="px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 tabular-nums"
                            >
                              {Array.from({ length: 24 }, (_, h) => (
                                <option key={h} value={h}>
                                  {String(h).padStart(2, '0')}:00
                                </option>
                              ))}
                            </select>
                            <span>sampai</span>
                            <select
                              value={wisdomConfig.quietEndHour ?? 4}
                              onChange={(e) =>
                                onUpdateWisdomConfig({ quietEndHour: Number(e.target.value) })
                              }
                              className="px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 tabular-nums"
                            >
                              {Array.from({ length: 24 }, (_, h) => (
                                <option key={h} value={h}>
                                  {String(h).padStart(2, '0')}:00
                                </option>
                              ))}
                            </select>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Apply / Download Buttons */}
                  <div className="flex flex-col sm:flex-row gap-2">
                    {inApk && (
                      <motion.button
                        whileTap={{ scale: 0.97 }}
                        type="button"
                        disabled={applyingState === 'applying'}
                        onClick={() => {
                          setApplyingState('applying');
                          onApplyLockscreenWallpaperNow();
                          window.setTimeout(() => {
                            setApplyingState((prev) => (prev === 'applying' ? 'idle' : prev));
                          }, 5000);
                        }}
                        className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-80 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
                      >
                        {applyingState === 'applying' ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            <span>Memasang Wallpaper...</span>
                          </>
                        ) : applyingState === 'done' ? (
                          <>
                            <CheckCircle2 className="w-4 h-4" />
                            <span>Berhasil Terpasang!</span>
                          </>
                        ) : (
                          <>
                            <Smartphone className="w-4 h-4" />
                            <span>
                              {lockscreenWallpaper.applyTarget === 'both'
                                ? 'Pasang Kunci + Beranda'
                                : 'Pasang ke Layar Kunci'}
                            </span>
                          </>
                        )}
                      </motion.button>
                    )}
                    <motion.button
                      whileTap={{ scale: 0.97 }}
                      type="button"
                      disabled={downloadingWallpaper}
                      onClick={() => void handleDownloadWallpaperPng()}
                      className={`flex-1 min-h-[44px] px-4 py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-colors ${
                        inApk
                          ? 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700'
                          : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                      }`}
                    >
                      <Download className="w-4 h-4" />
                      <span>
                        {downloadingWallpaper ? 'Membuat Gambar...' : 'Unduh Wallpaper (PNG)'}
                      </span>
                    </motion.button>
                  </div>

                  {inApk && (
                    <motion.button
                      whileTap={{ scale: 0.97 }}
                      type="button"
                      onClick={() => openNativeLiveWallpaperPicker()}
                      className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-emerald-950/70 dark:hover:bg-emerald-900/70 text-white border border-slate-700/80 dark:border-emerald-700/70 text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
                    >
                      <Sparkles className="w-4 h-4 text-rose-400 shrink-0" />
                      <span>
                        Wallpaper Hidup (Jam + Detik Merah <span className="text-rose-400">.SS</span> Live)
                      </span>
                    </motion.button>
                  )}

                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                    {inApk
                      ? 'Untuk detik merah .SS berjalan langsung di layar kunci tanpa Good Lock, ketuk Wallpaper Hidup di atas lalu pilih Terapkan. Di layar depan, foto tetap bersih bila opsi Layar Kunci Saja dipilih.'
                      : 'File PNG diunduh tanpa jam simulasi agar pas langsung dengan jam bawaan layar kunci HP Anda. Bila layar kunci sering kembali bawaan di Xiaomi/Samsung/OPPO, pilih opsi Kunci + Beranda di atas.'}
                  </p>
                </motion.div>
              )}
              </AnimatePresence>
            </motion.div>
          </motion.div>
        )}
        </AnimatePresence>

        {/* Monthly Ibadah Consistency Report Modal */}
        {monthlyModalOpen && monthlyStats && (
          <div
            className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Laporan Konsistensi Ibadah Bulanan"
            onClick={() => setMonthlyModalOpen(false)}
          >
            <div
              className="w-full sm:max-w-lg max-h-[90vh] overflow-y-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-t-3xl sm:rounded-2xl p-5 pt-3 sm:pt-5 space-y-4 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="sm:hidden flex justify-center -mt-0.5">
                <span className="w-10 h-1.5 rounded-full bg-slate-300 dark:bg-slate-700" aria-hidden="true" />
              </div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <CalendarDays className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                  <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                    Laporan Konsistensi Bulanan
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setMonthlyModalOpen(false)}
                  aria-label="Tutup laporan bulanan"
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Month Navigation */}
              <div className="flex items-center justify-between gap-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl p-1.5">
                <button
                  type="button"
                  onClick={() => shiftReportMonth(-1)}
                  aria-label="Bulan sebelumnya"
                  className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {monthlyStats.monthLabel}
                </span>
                <button
                  type="button"
                  disabled={!canAdvanceReportMonth}
                  onClick={() => shiftReportMonth(1)}
                  aria-label="Bulan berikutnya"
                  className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              {/* 4 KPI Summary Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60">
                  <div className="text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                    Sholat Wajib
                  </div>
                  <div className="text-base font-extrabold tabular-nums text-emerald-800 dark:text-emerald-200 mt-0.5">
                    {monthlyStats.totalWajibDone}/{monthlyStats.totalWajibPossible}
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60">
                  <div className="text-[11px] font-medium text-amber-700 dark:text-amber-300">
                    Hari Penuh (5/5)
                  </div>
                  <div className="text-base font-extrabold tabular-nums text-amber-800 dark:text-amber-200 mt-0.5">
                    {monthlyStats.perfectDays} hari
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                  <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    Amalan Sunnah
                  </div>
                  <div className="text-base font-extrabold tabular-nums text-slate-900 dark:text-slate-100 mt-0.5">
                    {monthlyStats.totalSunnah}x
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                  <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    Total Dzikir
                  </div>
                  <div className="text-base font-extrabold tabular-nums text-slate-900 dark:text-slate-100 mt-0.5">
                    {monthlyStats.totalDzikir.toLocaleString('id-ID')}x
                  </div>
                </div>
              </div>

              {/* 7-Column Calendar Grid */}
              <div className="space-y-1.5">
                <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-bold text-slate-500 dark:text-slate-400">
                  {CAL_DAY_HEADERS.map((h) => (
                    <div key={h} className="py-1">
                      {h}
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-7 gap-1">
                  {Array.from({ length: monthlyStats.leadingEmptyDays }).map((_, i) => (
                    <div key={`empty-${i}`} className="h-12 rounded-lg" />
                  ))}

                  {monthlyStats.days.map((d) => {
                    const cellTone = d.isFuture
                      ? 'bg-slate-50/50 dark:bg-slate-900/40 border-slate-100 dark:border-slate-800/60 text-slate-400 dark:text-slate-600'
                      : d.wajibCount >= 5
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : d.wajibCount >= 3
                          ? 'bg-emerald-100 dark:bg-emerald-950/70 border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200'
                          : d.wajibCount > 0
                            ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200'
                            : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400';

                    return (
                      <div
                        key={d.dateKey}
                        title={`${d.dateKey}: ${d.wajibCount}/5 wajib · ${d.sunnahCount} sunnah · ${d.dzikir} dzikir`}
                        className={`h-12 rounded-lg border flex flex-col items-center justify-center px-0.5 tabular-nums ${cellTone} ${
                          d.isToday ? 'ring-2 ring-amber-400 dark:ring-amber-300' : ''
                        }`}
                      >
                        <span className="text-xs font-bold leading-none">{d.dayNum}</span>
                        <span
                          className={`text-[9px] font-semibold mt-1 leading-none ${
                            d.wajibCount >= 5 ? 'text-emerald-100' : 'opacity-80'
                          }`}
                        >
                          {d.isFuture ? '-' : `${d.wajibCount}/5`}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <IbadahShareCard
                monthLabel={monthlyStats.monthLabel}
                locationName={locationName}
                totalWajibDone={monthlyStats.totalWajibDone}
                totalWajibPossible={monthlyStats.totalWajibPossible}
                perfectDays={monthlyStats.perfectDays}
                totalSunnah={monthlyStats.totalSunnah}
                totalDzikir={monthlyStats.totalDzikir}
                totalQuranRead={monthlyStats.totalQuranRead}
                streakDays={weeklyStats.streakDays}
                qadhaPuasa={qadhaTracker}
                qadhaSholat={qadhaSholat}
              />

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-xs bg-emerald-600 inline-block" />
                    5/5 Penuh
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-xs bg-emerald-200 dark:bg-emerald-900 border border-emerald-400 inline-block" />
                    3-4 Wajib
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-xs bg-amber-100 dark:bg-amber-900 border border-amber-400 inline-block" />
                    1-2 Wajib
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      const canvas = document.createElement('canvas');
                      canvas.width = 960;
                      canvas.height = 600;
                      const ctx = canvas.getContext('2d');
                      if (!ctx) return;

                      const grad = ctx.createLinearGradient(0, 0, 960, 600);
                      grad.addColorStop(0, '#064e3b');
                      grad.addColorStop(1, '#0f172a');
                      ctx.fillStyle = grad;
                      ctx.fillRect(0, 0, 960, 600);

                      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
                      ctx.lineWidth = 3;
                      ctx.strokeRect(36, 36, 888, 528);

                      ctx.fillStyle = '#a7f3d0';
                      ctx.font = 'bold 22px sans-serif';
                      ctx.fillText('MUSLIM COMPANION · LAPORAN IBADAH BULANAN', 68, 96);

                      ctx.fillStyle = '#ffffff';
                      ctx.font = 'bold 40px sans-serif';
                      ctx.fillText(monthlyStats.monthLabel, 68, 152);

                      const metrics = [
                        { label: 'Sholat Wajib', val: `${monthlyStats.totalWajibDone}/${monthlyStats.totalWajibPossible}` },
                        { label: 'Hari Penuh (5/5)', val: `${monthlyStats.perfectDays} hari` },
                        { label: 'Amalan Sunnah', val: `${monthlyStats.totalSunnah}x` },
                        { label: 'Total Dzikir', val: `${monthlyStats.totalDzikir.toLocaleString('id-ID')}x` },
                      ];

                      metrics.forEach((m, idx) => {
                        const x = 68 + (idx % 2) * 425;
                        const y = 215 + Math.floor(idx / 2) * 145;
                        ctx.fillStyle = 'rgba(255,255,255,0.09)';
                        ctx.fillRect(x, y, 395, 118);
                        ctx.fillStyle = '#a7f3d0';
                        ctx.font = 'bold 20px sans-serif';
                        ctx.fillText(m.label, x + 24, y + 42);
                        ctx.fillStyle = '#ffffff';
                        ctx.font = 'bold 36px sans-serif';
                        ctx.fillText(m.val, x + 24, y + 92);
                      });

                      ctx.fillStyle = 'rgba(255,255,255,0.65)';
                      ctx.font = '20px sans-serif';
                      ctx.fillText(`Tilawah tercatat: ${monthlyStats.totalQuranRead} ayat/sesi · ${locationName}`, 68, 530);

                      canvas.toBlob((blob) => {
                        if (!blob) return;
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = `laporan-ibadah-${reportCursor.year}-${String(reportCursor.month + 1).padStart(2, '0')}.png`;
                        a.click();
                        setTimeout(() => URL.revokeObjectURL(url), 1500);
                      }, 'image/png');
                    }}
                    className="min-h-[34px] px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <ImageDown className="w-3.5 h-3.5" />
                    <span>Unduh Kartu</span>
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const summary = [
                        `Laporan Ibadah Bulan ${monthlyStats.monthLabel} — Muslim Companion`,
                        `• Sholat Wajib: ${monthlyStats.totalWajibDone}/${monthlyStats.totalWajibPossible} waktu`,
                        `• Hari Penuh (5/5): ${monthlyStats.perfectDays} hari`,
                        `• Amalan Sunnah: ${monthlyStats.totalSunnah}x`,
                        `• Total Dzikir: ${monthlyStats.totalDzikir.toLocaleString('id-ID')}x`,
                        `• Tilawah Tercatat: ${monthlyStats.totalQuranRead} ayat/sesi`,
                      ].join('\n');
                      const ok = await copyTextSafe(summary);
                      if (ok) {
                        setCopiedReport(true);
                        window.setTimeout(() => setCopiedReport(false), 2000);
                      }
                    }}
                    className="min-h-[34px] px-3 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-emerald-100 dark:hover:bg-emerald-900/60"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>{copiedReport ? 'Tersalin!' : 'Salin Ringkasan'}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }
);
