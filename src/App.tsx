import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MotionConfig, motion } from 'motion/react';
import {
  Bell,
  BookOpen,
  CalendarDays,
  Compass,
  HandHeart,
  Moon,
  Pencil,
  Search,
  Sun,
  Tv,
  Watch,
  X,
} from 'lucide-react';
import { ContextualWorshipCard } from './components/ContextualWorshipCard';
import { HeaderAdzanCountdown } from './components/HeaderAdzanCountdown';
import { HeroClockBanner } from './components/HeroClockBanner';
import { triggerHaptic } from './utils/haptics';
import type { DzikirSensitivity, DzikirTriggerSource } from './components/PanduanPanel';
import { PersistentVideoPlayer } from './components/PersistentVideoPlayer';
import { PRAYER_LABELS, PRESET_CITIES, SholatPanel } from './components/SholatPanel';
import { TabErrorBoundary } from './components/TabErrorBoundary';
import { PanelSkeleton } from './components/UiPrimitives';

const prefetchTab = (tab: TabId) => {
  switch (tab) {
    case 'quran':
      void import('./components/QuranPanel');
      break;
    case 'kalender':
      void import('./components/KalenderPanel');
      break;
    case 'panduan':
      void import('./components/PanduanPanel');
      break;
    case 'kiblat':
      void import('./components/KiblatPanel');
      break;
    case 'kajian':
      void import('./components/KajianPanel');
      break;
    default:
      break;
  }
};

const KajianPanel = lazy(() =>
  import('./components/KajianPanel').then((m) => ({ default: m.KajianPanel }))
);
const KalenderPanel = lazy(() =>
  import('./components/KalenderPanel').then((m) => ({ default: m.KalenderPanel }))
);
const KiblatPanel = lazy(() =>
  import('./components/KiblatPanel').then((m) => ({ default: m.KiblatPanel }))
);
const PanduanPanel = lazy(() =>
  import('./components/PanduanPanel').then((m) => ({ default: m.PanduanPanel }))
);
const PushNotificationDrawer = lazy(() =>
  import('./components/PushNotificationDrawer').then((m) => ({ default: m.PushNotificationDrawer }))
);
const QuranPanel = lazy(() =>
  import('./components/QuranPanel').then((m) => ({ default: m.QuranPanel }))
);
const RealtimeWidgetHub = lazy(() =>
  import('./components/RealtimeWidgetHub').then((m) => ({ default: m.RealtimeWidgetHub }))
);
const GlobalSearchModal = lazy(() =>
  import('./components/GlobalSearchModal').then((m) => ({ default: m.GlobalSearchModal }))
);
const BedsideClockModal = lazy(() =>
  import('./components/BedsideClockModal').then((m) => ({ default: m.BedsideClockModal }))
);
const PrayerFocusModal = lazy(() =>
  import('./components/PrayerFocusModal').then((m) => ({ default: m.PrayerFocusModal }))
);
const MosqueDisplayModal = lazy(() =>
  import('./components/MosqueDisplayModal').then((m) => ({ default: m.MosqueDisplayModal }))
);
import {
  loadLockscreenWisdomConfig,
  saveLockscreenWisdomConfig,
  selectWisdomItem,
} from './data/dailyWisdom';
import { parseYouTubeOrStreamUrl } from './data/tvChannels';
import type {
  ActiveStreamSource,
  AdzanSlotTarget,
  AppAccentTheme,
  AppFontScale,
  AutoBackupConfig,
  AutoBackupSnapshot,
  DailyIbadahState,
  ExtraReminderSettings,
  FamilyCityConfig,
  FavoriteCityPreset,
  FridayChecklistState,
  HomeDomicileLocation,
  IqamahOffsets,
  LockscreenWallpaperConfig,
  LockscreenWallpaperStatus,
  LockscreenWisdomConfig,
  NightRoutineState,
  PrayerKey,
  PrayerSoundChoice,
  PrayerSoundOverrides,
  PrayerTimeOffsets,
  PrayerTimings,
  PushNotificationEntry,
  QadhaPuasaTracker,
  QadhaSholatCounts,
  RawatibDailyState,
  SavedLocation,
  SedekahAmanahStore,
  SunnahIbadahKey,
  TabId,
  TasbihSoundStyle,
  TvChannel,
  WajibPrayerKey,
  WidgetDisplayPrefs,
  WidgetThemeMode,
} from './types/app';
import {
  DAYS_ID,
  formatDateKey,
  getFastingAndIslamicStatus,
  getHijriDate,
  getPasaran,
} from './utils/hijriCalendar';
import {
  applyNativeLockscreenWallpaperNow,
  clearNativeAdzanAudio,
  clearNativeLockscreenSlideshowPhotos,
  clearNativeLockscreenWallpaperPhoto,
  clearNativeSubuhAdzanAudio,
  consumeNativeWidgetPrayerDoneKeys,
  consumeNativeWidgetTasbihDelta,
  copyTextSafe,
  dispatchSystemNotification,
  getAudioCtx,
  getNativeAdzanAudioName,
  getNativeLockscreenWallpaperStatus,
  getNativeSubuhAdzanName,
  getNotificationPermissionState,
  hasNativeAdzanAudio,
  hasNativeSubuhAdzanAudio,
  isNativeAndroidApk,
  playDzikirTick,
  playGentleChime,
  playNativeAdzanAudio,
  refreshNativeAndroidWidget,
  registerServiceWorker,
  requestPushPermission,
  saveNativeAdzanBase64,
  saveNativeSubuhAdzanBase64,
  setNativeVolumeDzikir,
  stopNativeAdzanAudio,
  syncNativeAndroidSchedule,
  syncNativeAutoGpsPreference,
  syncNativeLockscreenSlideshowPhotos,
  syncNativeLockscreenWallpaper,
  syncNativeLockscreenWisdom,
  triggerNativeFreshLocation,
} from './utils/notifications';
import {
  computeGeoDistanceKm,
  detectLocationByIp,
  getAccuratePosition,
  getIndonesiaTimezone,
  getQuickPosition,
  type ResolvedIpLocation,
  resolveGpsLocation,
} from './utils/indonesiaLocation';
import {
  NON_ADZAN_KEYS,
  WAJIB_KEYS,
  addMinutesToHHMM,
  applyPrayerOffsets,
  cleanTimeStr,
  computeNextPrayer,
  computeSunBasedTheme,
  getTimezoneLabel,
  isValidHHMM,
} from './utils/prayerClock';
import {
  buildAppBackupJson,
  buildCompactSyncCode,
  clearSavedAdzanFile,
  getDaysSinceLastBackup,
  getMonthlyCachedTimings,
  getMonthlyScheduleDaysMap,
  getWeeklyIbadahStats,
  loadAutoBackupConfig,
  loadAutoBackupSnapshots,
  loadCustomLockscreenPhoto,
  loadDailyIbadah,
  loadFamilyCities,
  loadFamilyCityConfig,
  loadFavoriteCities,
  loadFridayChecklist,
  loadHomeDomicile,
  loadIqamahOffsets,
  loadLockscreenSlideshowPhotos,
  loadLockscreenWallpaperConfig,
  loadNightRoutine,
  loadPushHistory,
  loadQadhaPuasa,
  loadQadhaSholat,
  loadRawatibState,
  loadSavedAdzanFile,
  loadSedekahAmanah,
  loadWidgetDisplayPrefs,
  markBackupExported,
  restoreAppBackupJson,
  saveAutoBackupConfig,
  saveAutoBackupSnapshot,
  saveCustomAdzanFile,
  saveCustomLockscreenPhoto,
  saveDailyIbadah,
  saveFamilyCities,
  saveFamilyCityConfig,
  saveFavoriteCities,
  saveFridayChecklist,
  saveHomeDomicile,
  saveIqamahOffsets,
  saveLockscreenSlideshowPhotos,
  saveLockscreenWallpaperConfig,
  saveMonthlyScheduleCache,
  saveNightRoutine,
  savePushHistory,
  saveQadhaPuasa,
  saveQadhaSholat,
  saveRawatibState,
  saveSedekahAmanah,
  saveWidgetDisplayPrefs,
} from './utils/storage';
import {
  type WeatherInfo,
  fetchWeatherByCoords,
  formatWeatherWidgetText,
  getCachedWeather,
} from './utils/weather';

function calculateQibla(lat: number, lon: number): number {
  const r = (d: number) => (d * Math.PI) / 180;
  const deg = (x: number) => (x * 180) / Math.PI;
  const l1 = r(lat);
  const g1 = r(lon);
  const l2 = r(21.422487);
  const g2 = r(39.826206);
  const dg = g2 - g1;
  return (
    (deg(
      Math.atan2(
        Math.sin(dg) * Math.cos(l2),
        Math.cos(l1) * Math.sin(l2) - Math.sin(l1) * Math.cos(l2) * Math.cos(dg)
      )
    ) +
      360) %
    360
  );
}

function calculateDistanceKm(lat: number, lon: number): number {
  const R = 6371;
  const r = (d: number) => (d * Math.PI) / 180;
  const dLat = r(21.422487 - lat);
  const dLon = r(39.826206 - lon);
  const a =
    Math.sin(dLat / 2) ** 2 + Math.cos(r(lat)) * Math.cos(r(21.422487)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export default function App() {
  const [themeMode, setThemeMode] = useState<'auto' | 'light' | 'dark'>(() => {
    const m = localStorage.getItem('appThemeMode');
    return m === 'light' || m === 'dark' ? m : 'auto';
  });
  const [widgetTheme, setWidgetTheme] = useState<WidgetThemeMode>(() => {
    const t = localStorage.getItem('widgetTheme');
    return t === 'dark' || t === 'glass' ? t : 'emerald';
  });
  const [activeTab, setActiveTab] = useState<TabId>('sholat');
  const [hasOpenedQuran, setHasOpenedQuran] = useState(false);
  useEffect(() => {
    if (activeTab === 'quran') setHasOpenedQuran(true);
  }, [activeTab]);
  const [userName, setUserName] = useState(() => localStorage.getItem('userName') || 'Sahabat Muslim');
  const [nameModalOpen, setNameModalOpen] = useState(false);
  const [familyModalOpen, setFamilyModalOpen] = useState(false);
  const [bedsideClockOpen, setBedsideClockOpen] = useState(false);
  const [nameDraft, setNameDraft] = useState('');

  const [minuteKey, setMinuteKey] = useState(() => Math.floor(Date.now() / 60000));
  const [hijriOffset, setHijriOffset] = useState(() => Number(localStorage.getItem('hijriOffset') || '0'));

  const [locationName, setLocationName] = useState('Memuat lokasi...');
  const [regionTimezoneLabel, setRegionTimezoneLabel] = useState<string>(() => getTimezoneLabel());
  const [gpsLoading, setGpsLoading] = useState(false);
  const [autoGpsEnabled, setAutoGpsEnabled] = useState(
    () => localStorage.getItem('autoGpsExplicitOff') !== 'true'
  );
  const [sourceNote, setSourceNote] = useState(
    'Sumber: Kemenag RI (myQuran API) & AlAdhan API. Cache otomatis 1 bulan penuh untuk mode offline.'
  );
  const [selectedPresetValue, setSelectedPresetValue] = useState(PRESET_CITIES[0].value);
  const [coords, setCoords] = useState<{ lat: number; lon: number; isApprox: boolean }>({
    lat: -2.6833,
    lon: 111.6167,
    isApprox: false,
  });
  const [rawTimings, setRawTimings] = useState<PrayerTimings | null>(null);
  const [prayerTimeOffsets, setPrayerTimeOffsets] = useState<PrayerTimeOffsets>(() => {
    try {
      const raw = localStorage.getItem('prayerTimeOffsets');
      if (raw) return JSON.parse(raw) as PrayerTimeOffsets;
    } catch {
      // ignore
    }
    return {};
  });
  const timings = useMemo(
    () => applyPrayerOffsets(rawTimings, prayerTimeOffsets),
    [rawTimings, prayerTimeOffsets]
  );
  const [globalSearchOpen, setGlobalSearchOpen] = useState(false);
  const [backupReminderDismissed, setBackupReminderDismissed] = useState(() => {
    try {
      return sessionStorage.getItem('backupReminderDismissed') === '1';
    } catch {
      return false;
    }
  });
  const [activeLocKey, setActiveLocKey] = useState<string>(() => {
    try {
      const raw = localStorage.getItem('cachedTimings');
      if (raw) return (JSON.parse(raw) as { locKey?: string }).locKey || '';
    } catch {
      // ignore
    }
    return '';
  });
  const [weather, setWeather] = useState<WeatherInfo | null>(() => getCachedWeather(-2.6833, 111.6167));
  const [weatherLoading, setWeatherLoading] = useState(false);

  const [dailyIbadah, setDailyIbadah] = useState<DailyIbadahState>(() => loadDailyIbadah());

  // Tasbih & Hands-Free Dzikir state (motion / volume triggers)
  const [tasbihCount, setTasbihCount] = useState(() => Number(localStorage.getItem('tasbihCount') || '0'));
  const [tasbihRound, setTasbihRound] = useState(() => Number(localStorage.getItem('tasbihRound') || '1'));
  const [tasbihTotal, setTasbihTotal] = useState(() => Number(localStorage.getItem('tasbihTotal') || '0'));
  const [tasbihTarget, setTasbihTarget] = useState(() => Number(localStorage.getItem('tasbihTarget') || '33'));
  const [tasbihPhrase, setTasbihPhrase] = useState(() => localStorage.getItem('tasbihPhrase') || 'Subhanallah');
  const [vibrateOn, setVibrateOn] = useState(() => localStorage.getItem('tasbihVibrate') !== 'false');
  const [dzikirMotionEnabled, setDzikirMotionEnabled] = useState(() => {
    const saved = localStorage.getItem('dzikirMotionEnabled') === 'true';
    const isIOS =
      typeof navigator !== 'undefined' &&
      (/iPad|iPhone|iPod/.test(navigator.userAgent) ||
        (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));
    return saved && !isIOS;
  });
  const [dzikirVolumeEnabled, setDzikirVolumeEnabled] = useState(
    () => localStorage.getItem('dzikirVolumeEnabled') === 'true'
  );
  const [dzikirAudioCue, setDzikirAudioCue] = useState(() => localStorage.getItem('dzikirAudioCue') === 'true');
  const [tasbihSoundStyle, setTasbihSoundStyle] = useState<TasbihSoundStyle>(() => {
    const s = localStorage.getItem('tasbihSoundStyle');
    return s === 'bell' || s === 'soft' ? s : 'wood';
  });
  const [dzikirSensitivity, setDzikirSensitivity] = useState<DzikirSensitivity>(() => {
    const s = localStorage.getItem('dzikirSensitivity');
    return s === 'high' || s === 'low' ? s : 'medium';
  });
  const [lastTriggerLabel, setLastTriggerLabel] = useState<string | null>(null);

  // Global Accessibility, Theme Accent, Qadha, & Favorite Cities
  const [appFontScale, setAppFontScale] = useState<AppFontScale>(() => {
    const s = localStorage.getItem('appFontScale');
    return s === 'large' || s === 'xlarge' ? s : 'normal';
  });
  const [appAccentTheme, setAppAccentTheme] = useState<AppAccentTheme>(() => {
    const a = localStorage.getItem('appAccentTheme');
    return a === 'gold' || a === 'indigo' ? a : 'emerald';
  });
  const [simpleHomeMode, setSimpleHomeMode] = useState(() => localStorage.getItem('simpleHomeMode') === 'true');
  const [seniorMode, setSeniorMode] = useState(() => localStorage.getItem('seniorMode') === 'true');
  const [dimOledMode, setDimOledMode] = useState(() => localStorage.getItem('dimOledMode') === 'true');
  const [appHapticsEnabled, setAppHapticsEnabled] = useState(
    () => localStorage.getItem('appHapticsEnabled') !== 'false'
  );
  const [qadhaTracker, setQadhaTracker] = useState<QadhaPuasaTracker>(() => loadQadhaPuasa());
  const [qadhaSholat, setQadhaSholat] = useState<QadhaSholatCounts>(() => loadQadhaSholat());
  const [rawatib, setRawatib] = useState<RawatibDailyState>(() => loadRawatibState(formatDateKey(new Date())));
  const [nightRoutine, setNightRoutine] = useState<NightRoutineState>(() =>
    loadNightRoutine(formatDateKey(new Date()))
  );
  const [favoriteCities, setFavoriteCities] = useState<FavoriteCityPreset[]>(() => loadFavoriteCities());
  const [domicile, setDomicile] = useState<HomeDomicileLocation | null>(() => loadHomeDomicile());
  const [safarPreview, setSafarPreview] = useState(false);
  const [sedekahAmanah, setSedekahAmanah] = useState<SedekahAmanahStore>(() => loadSedekahAmanah());
  const [fridayChecklist, setFridayChecklist] = useState<FridayChecklistState>(() =>
    loadFridayChecklist(formatDateKey(new Date()))
  );

  // Notifications & Audio
  const [alarmsEnabled, setAlarmsEnabled] = useState(() => localStorage.getItem('alarmsEnabled') === 'true');
  const [preAdzanMinutes, setPreAdzanMinutes] = useState(() =>
    Number(localStorage.getItem('preAdzanMinutes') || '10')
  );
  const [webSoundMode, setWebSoundMode] = useState<'adzan_file' | 'chime' | 'silent'>(() => {
    const m = localStorage.getItem('webSoundMode');
    return m === 'chime' || m === 'silent' ? m : 'adzan_file';
  });
  const [prayerSoundOverrides, setPrayerSoundOverrides] = useState<PrayerSoundOverrides>(() => {
    try {
      const raw = localStorage.getItem('prayerSoundOverrides');
      if (raw) return JSON.parse(raw) as PrayerSoundOverrides;
    } catch {
      // ignore
    }
    return {};
  });
  const [adzanVolume, setAdzanVolume] = useState(() => {
    const v = Number(localStorage.getItem('adzanVolume') || '1');
    return Number.isFinite(v) ? Math.min(1, Math.max(0.1, v)) : 1;
  });
  const [adzanFileLabel, setAdzanFileLabel] = useState('Belum dipilih (Nada Lembut)');
  const [hasCustomAdzan, setHasCustomAdzan] = useState(false);
  const [subuhFileLabel, setSubuhFileLabel] = useState('Default (Ikut Adzan Utama)');
  const [hasCustomSubuh, setHasCustomSubuh] = useState(false);
  const [adzanPlayingLabel, setAdzanPlayingLabel] = useState<string | null>(null);
  const [pushDrawerOpen, setPushDrawerOpen] = useState(false);
  const [notifPerm, setNotifPerm] = useState<NotificationPermission | 'unsupported'>(() =>
    getNotificationPermissionState()
  );
  const [pushHistory, setPushHistory] = useState<PushNotificationEntry[]>(() => loadPushHistory());
  const [wisdomConfig, setWisdomConfig] = useState<LockscreenWisdomConfig>(() =>
    loadLockscreenWisdomConfig()
  );
  const [lockscreenWallpaper, setLockscreenWallpaper] = useState<LockscreenWallpaperConfig>(() =>
    loadLockscreenWallpaperConfig()
  );
  const [customLockscreenPhoto, setCustomLockscreenPhoto] = useState<string>(() =>
    loadCustomLockscreenPhoto()
  );
  const [lockscreenSlideshowPhotos, setLockscreenSlideshowPhotos] = useState<string[]>(() =>
    loadLockscreenSlideshowPhotos()
  );
  const [widgetDisplayPrefs, setWidgetDisplayPrefs] = useState<WidgetDisplayPrefs>(() =>
    loadWidgetDisplayPrefs()
  );
  const [familyCities, setFamilyCities] = useState<FamilyCityConfig[]>(() => loadFamilyCities());
  const familyCity = useMemo<FamilyCityConfig>(
    () =>
      familyCities[0] ||
      loadFamilyCityConfig() || {
        name: 'Makkah',
        lat: 21.4225,
        lon: 39.8262,
        timezoneLabel: 'AST',
      },
    [familyCities]
  );
  const [iqamahOffsets, setIqamahOffsets] = useState<IqamahOffsets>(() => loadIqamahOffsets());
  const [autoBackupConfig, setAutoBackupConfig] = useState<AutoBackupConfig>(() =>
    loadAutoBackupConfig()
  );
  const [autoBackupSnapshots, setAutoBackupSnapshots] = useState<AutoBackupSnapshot[]>(() =>
    loadAutoBackupSnapshots()
  );
  const [prayerFocusOpen, setPrayerFocusOpen] = useState(false);
  const [mosqueDisplayOpen, setMosqueDisplayOpen] = useState(false);
  const [wallpaperStatus, setWallpaperStatus] = useState<LockscreenWallpaperStatus | null>(() =>
    getNativeLockscreenWallpaperStatus()
  );
  const lastWallpaperSyncRef = useRef<string>('');
  const lastSlideshowSyncRef = useRef<string>('');
  const [openWallpaperToken, setOpenWallpaperToken] = useState(0);
  const [extraReminders, setExtraReminders] = useState<ExtraReminderSettings>(() => {
    const defaults: ExtraReminderSettings = {
      sunriseWarning: false,
      dhuhaReminder: true,
      tahajudReminder: false,
      dzikirPagiPetang: false,
      fastingH1Reminder: false,
      mustajabReminder: true,
      quranDailyReminder: false,
      autoSilentPrayer: false,
      autoSilentMinutes: 15,
      adzanFadeIn: true,
      endingWarningMinutes: 0,
      fridaySpecialReminder: true,
      weeklyReviewReminder: true,
    };
    try {
      const raw = localStorage.getItem('extraRemindersConfig');
      if (!raw) return defaults;
      const parsed = JSON.parse(raw) as Partial<ExtraReminderSettings>;
      return {
        sunriseWarning: Boolean(parsed.sunriseWarning),
        dhuhaReminder: parsed.dhuhaReminder ?? true,
        tahajudReminder: Boolean(parsed.tahajudReminder),
        dzikirPagiPetang: Boolean(parsed.dzikirPagiPetang),
        fastingH1Reminder: Boolean(parsed.fastingH1Reminder),
        mustajabReminder: parsed.mustajabReminder ?? true,
        quranDailyReminder: Boolean(parsed.quranDailyReminder),
        autoSilentPrayer: Boolean(parsed.autoSilentPrayer),
        autoSilentMinutes: parsed.autoSilentMinutes === 20 ? 20 : 15,
        adzanFadeIn: parsed.adzanFadeIn ?? true,
        endingWarningMinutes:
          parsed.endingWarningMinutes === 15 || parsed.endingWarningMinutes === 20
            ? parsed.endingWarningMinutes
            : 0,
        fridaySpecialReminder: parsed.fridaySpecialReminder ?? true,
        weeklyReviewReminder: parsed.weeklyReviewReminder ?? true,
      };
    } catch {
      return defaults;
    }
  });
  const [daysSinceBackup, setDaysSinceBackup] = useState<number | null>(() => getDaysSinceLastBackup());

  // Video / Audio coordination
  const [activeStream, setActiveStream] = useState<ActiveStreamSource | null>(null);
  const [activeTvId, setActiveTvId] = useState<string | null>(null);
  const [deadTvIds, setDeadTvIds] = useState<Set<string>>(() => {
    try {
      return new Set(JSON.parse(localStorage.getItem('deadTvIds') || '[]') as string[]);
    } catch {
      return new Set();
    }
  });
  const [allTvChannels, setAllTvChannels] = useState<TvChannel[]>([]);
  const [quranStopSignal, setQuranStopSignal] = useState(0);
  const [quranOpenTarget, setQuranOpenTarget] = useState<{
    nomor: number;
    ayat?: number;
    seq: number;
  } | null>(null);

  const [toastMsg, setToastMsg] = useState('');
  const toastTimerRef = useRef<number | null>(null);
  const adzanAudioRef = useRef<HTMLAudioElement | null>(null);
  const adzanFadeTimerRef = useRef<number | null>(null);
  const customAdzanBlobRef = useRef<string | null>(null);
  const customSubuhBlobRef = useRef<string | null>(null);
  const customAdzanDataRef = useRef<string | null>(localStorage.getItem('customAdzanDataUrl'));
  const locationTokenRef = useRef(0);
  const currentScheduleDateRef = useRef(formatDateKey(new Date()));
  const firedNotificationsRef = useRef<Set<string>>(
    (() => {
      try {
        const raw = localStorage.getItem('firedNotifsToday');
        if (raw) {
          const parsed = JSON.parse(raw) as { dateKey?: string; ids?: string[] };
          if (parsed.dateKey === formatDateKey(new Date()) && Array.isArray(parsed.ids)) {
            return new Set(parsed.ids);
          }
        }
      } catch {
        // ignore
      }
      return new Set<string>();
    })()
  );

  const tasbihCountRef = useRef(tasbihCount);
  const tasbihTargetRef = useRef(tasbihTarget);
  const vibrateOnRef = useRef(vibrateOn);
  const dzikirAudioCueRef = useRef(dzikirAudioCue);
  const tasbihSoundStyleRef = useRef(tasbihSoundStyle);
  const dzikirSensitivityRef = useRef(dzikirSensitivity);
  const dzikirHandlerRef = useRef<(source?: DzikirTriggerSource) => void>(() => {});
  const gravityRef = useRef({ x: 0, y: 0, z: 0 });
  const gravityInitRef = useRef(false);
  const lastMotionTriggerRef = useRef(0);
  const lastVolumeTriggerRef = useRef(0);

  tasbihCountRef.current = tasbihCount;
  tasbihTargetRef.current = tasbihTarget;
  vibrateOnRef.current = vibrateOn;
  dzikirAudioCueRef.current = dzikirAudioCue;
  tasbihSoundStyleRef.current = tasbihSoundStyle;
  dzikirSensitivityRef.current = dzikirSensitivity;

  const autoGpsEnabledRef = useRef(autoGpsEnabled);
  autoGpsEnabledRef.current = autoGpsEnabled;
  const coordsRef = useRef(coords);
  coordsRef.current = coords;
  const lastAutoGpsCheckRef = useRef(0);
  const autoGpsBusyRef = useRef(false);
  const sessionManualOverrideRef = useRef(false);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(''), 2800);
  }, []);

  const resolvedTheme = useMemo<'light' | 'dark'>(() => {
    if (themeMode === 'light' || themeMode === 'dark') return themeMode;
    return computeSunBasedTheme(timings, weather, new Date(minuteKey * 60000));
  }, [minuteKey, themeMode, timings, weather]);

  // Theme, Accent, & Font-Scale sync on <html> & theme-color meta
  useEffect(() => {
    document.documentElement.classList.toggle('dark', resolvedTheme === 'dark');
    localStorage.setItem('appTheme', resolvedTheme);
    localStorage.setItem('appThemeMode', themeMode);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', resolvedTheme === 'dark' ? '#090f1d' : '#f1f5f9');
    }
  }, [resolvedTheme, themeMode]);

  useEffect(() => {
    if (appFontScale === 'normal') {
      delete document.documentElement.dataset.fontScale;
    } else {
      document.documentElement.dataset.fontScale = appFontScale;
    }
    localStorage.setItem('appFontScale', appFontScale);
  }, [appFontScale]);

  useEffect(() => {
    if (seniorMode) {
      document.documentElement.dataset.seniorMode = 'true';
    } else {
      delete document.documentElement.dataset.seniorMode;
    }
    localStorage.setItem('seniorMode', String(seniorMode));
  }, [seniorMode]);

  useEffect(() => {
    if (dimOledMode) {
      document.documentElement.dataset.oled = 'true';
    } else {
      delete document.documentElement.dataset.oled;
    }
    localStorage.setItem('dimOledMode', String(dimOledMode));
  }, [dimOledMode]);

  useEffect(() => {
    if (appAccentTheme === 'emerald') {
      delete document.documentElement.dataset.accent;
    } else {
      document.documentElement.dataset.accent = appAccentTheme;
    }
    localStorage.setItem('appAccentTheme', appAccentTheme);
  }, [appAccentTheme]);

  // Service Worker registration & Android native permission/audio sync
  useEffect(() => {
    registerServiceWorker();
    const onAndroidPerm = (e: CustomEvent<string>) => {
      setNotifPerm(e.detail === 'granted' ? 'granted' : 'denied');
    };
    const onNativeAdzanSaved = (e: CustomEvent<string>) => {
      const fname = e.detail || 'Adzan Pilihan.mp3';
      localStorage.setItem('customAdzanFileName', fname);
      setAdzanFileLabel(`Tersimpan: ${fname}`);
      setHasCustomAdzan(true);
    };
    const onNativeSubuhAdzanSaved = (e: CustomEvent<string>) => {
      const fname = e.detail || 'Adzan Subuh.mp3';
      localStorage.setItem('customSubuhAdzanFileName', fname);
      setSubuhFileLabel(`Tersimpan: ${fname}`);
      setHasCustomSubuh(true);
    };
    const onNativeAdzanEnded = () => {
      setAdzanPlayingLabel(null);
    };
    const flushNativeTasbihDelta = () => {
      const delta = consumeNativeWidgetTasbihDelta();
      if (delta <= 0) return;
      setDailyIbadah((prev) => {
        const next: DailyIbadahState = {
          ...prev,
          dateKey: formatDateKey(new Date()),
          dzikirToday: prev.dzikirToday + delta,
        };
        saveDailyIbadah(next);
        return next;
      });
      setTasbihTotal((prevTotal) => {
        const nextTotal = prevTotal + delta;
        localStorage.setItem('tasbihTotal', String(nextTotal));
        return nextTotal;
      });
      const target = tasbihTargetRef.current;
      const sum = tasbihCountRef.current + delta;
      if (target > 0 && sum >= target) {
        const extraRounds = Math.floor(sum / target);
        const rem = sum % target;
        tasbihCountRef.current = rem;
        setTasbihCount(rem);
        localStorage.setItem('tasbihCount', String(rem));
        setTasbihRound((r) => {
          const nr = r + extraRounds;
          localStorage.setItem('tasbihRound', String(nr));
          return nr;
        });
      } else {
        tasbihCountRef.current = sum;
        setTasbihCount(sum);
        localStorage.setItem('tasbihCount', String(sum));
      }
    };
    const flushNativePrayerDoneKeys = () => {
      const doneKeys = consumeNativeWidgetPrayerDoneKeys();
      if (doneKeys.length === 0) return;
      setDailyIbadah((prev) => {
        const nextDone = { ...prev.prayersDone };
        let changed = false;
        for (const k of doneKeys) {
          if (!nextDone[k]) {
            nextDone[k] = true;
            changed = true;
          }
        }
        if (!changed) return prev;
        const next: DailyIbadahState = {
          ...prev,
          dateKey: formatDateKey(new Date()),
          prayersDone: nextDone,
        };
        saveDailyIbadah(next);
        return next;
      });
    };
    const onAndroidResumed = () => {
      setNotifPerm(getNotificationPermissionState());
      flushNativeTasbihDelta();
      flushNativePrayerDoneKeys();
    };
    const onNativeWidgetTasbihDelta = () => {
      flushNativeTasbihDelta();
    };
    const onNativeWidgetPrayerDone = () => {
      flushNativePrayerDoneKeys();
    };
    const onNativeQuickAction = (e: Event) => {
      const action = (e as CustomEvent<string | { action?: string }>).detail;
      const key = typeof action === 'string' ? action : action?.action;
      if (key === 'tasbih' || key === 'dzikir') {
        setActiveTab('panduan');
      } else if (key === 'masjid') {
        setActiveTab('kiblat');
      } else if (key === 'quran') {
        setHasOpenedQuran(true);
        setActiveTab('quran');
      }
    };
    flushNativeTasbihDelta();
    flushNativePrayerDoneKeys();
    const onNativeWisdomOffsetChanged = (e: CustomEvent<number>) => {
      const nextOffset = Number(e.detail);
      if (!Number.isFinite(nextOffset)) return;
      setWisdomConfig((prev) => {
        const updated: LockscreenWisdomConfig = { ...prev, offset: Math.max(0, Math.floor(nextOffset)) };
        saveLockscreenWisdomConfig(updated);
        return updated;
      });
    };
    const onNativeOpenQuranSurah = (e: CustomEvent<{ nomor?: number; ayat?: number }>) => {
      const nomor = Number(e.detail?.nomor);
      const ayat = Number(e.detail?.ayat || 1);
      if (nomor >= 1 && nomor <= 114) {
        setPushDrawerOpen(false);
        setHasOpenedQuran(true);
        setActiveTab('quran');
        setQuranOpenTarget((prev) => ({
          nomor,
          ayat: ayat > 0 ? ayat : 1,
          seq: (prev?.seq ?? 0) + 1,
        }));
      }
    };
    window.addEventListener('androidPermissionResult', onAndroidPerm as EventListener);
    window.addEventListener('nativeAdzanSaved', onNativeAdzanSaved as EventListener);
    window.addEventListener('nativeSubuhAdzanSaved', onNativeSubuhAdzanSaved as EventListener);
    window.addEventListener('nativeAdzanEnded', onNativeAdzanEnded);
    window.addEventListener('androidAppResumed', onAndroidResumed);
    window.addEventListener('nativeWidgetTasbihDelta', onNativeWidgetTasbihDelta);
    window.addEventListener('nativeWidgetPrayerDone', onNativeWidgetPrayerDone);
    window.addEventListener('nativeQuickAction', onNativeQuickAction);
    window.addEventListener('nativeWisdomOffsetChanged', onNativeWisdomOffsetChanged as EventListener);
    const onNativeOpenTab = (e: Event) => {
      const tab = (e as CustomEvent<{ tab?: string }>).detail?.tab;
      if (
        tab === 'sholat' ||
        tab === 'quran' ||
        tab === 'kalender' ||
        tab === 'panduan' ||
        tab === 'kiblat' ||
        tab === 'kajian'
      ) {
        setActiveTab(tab);
      }
    };
    window.addEventListener('nativeOpenQuranSurah', onNativeOpenQuranSurah as EventListener);
    window.addEventListener('nativeOpenTab', onNativeOpenTab as EventListener);
    return () => {
      window.removeEventListener('androidPermissionResult', onAndroidPerm as EventListener);
      window.removeEventListener('nativeAdzanSaved', onNativeAdzanSaved as EventListener);
      window.removeEventListener('nativeSubuhAdzanSaved', onNativeSubuhAdzanSaved as EventListener);
      window.removeEventListener('nativeAdzanEnded', onNativeAdzanEnded);
      window.removeEventListener('androidAppResumed', onAndroidResumed);
      window.removeEventListener('nativeWidgetTasbihDelta', onNativeWidgetTasbihDelta);
      window.removeEventListener('nativeWidgetPrayerDone', onNativeWidgetPrayerDone);
      window.removeEventListener('nativeQuickAction', onNativeQuickAction);
      window.removeEventListener('nativeWisdomOffsetChanged', onNativeWisdomOffsetChanged as EventListener);
      window.removeEventListener('nativeOpenQuranSurah', onNativeOpenQuranSurah as EventListener);
      window.removeEventListener('nativeOpenTab', onNativeOpenTab as EventListener);
    };
  }, []);

  // Load saved custom Adzan MP3s (Regular + Subuh)
  useEffect(() => {
    if (isNativeAndroidApk()) {
      if (hasNativeAdzanAudio()) {
        const nativeName = getNativeAdzanAudioName() || localStorage.getItem('customAdzanFileName') || 'Adzan Pilihan.mp3';
        setAdzanFileLabel(`Tersimpan: ${nativeName}`);
        setHasCustomAdzan(true);
      }
      if (hasNativeSubuhAdzanAudio()) {
        const subuhName = getNativeSubuhAdzanName() || localStorage.getItem('customSubuhAdzanFileName') || 'Adzan Subuh.mp3';
        setSubuhFileLabel(`Tersimpan: ${subuhName}`);
        setHasCustomSubuh(true);
      }
    }
    loadSavedAdzanFile('regular').then((s) => {
      if (s?.buffer && adzanAudioRef.current) {
        const blobUrl = URL.createObjectURL(new Blob([s.buffer], { type: s.type || 'audio/mpeg' }));
        customAdzanBlobRef.current = blobUrl;
        adzanAudioRef.current.src = blobUrl;
        setAdzanFileLabel(`Tersimpan: ${s.name}`);
        setHasCustomAdzan(true);
      } else if (customAdzanDataRef.current && adzanAudioRef.current) {
        adzanAudioRef.current.src = customAdzanDataRef.current;
        setAdzanFileLabel(`Tersimpan: ${localStorage.getItem('customAdzanFileName') || 'MP3 Adzan'}`);
        setHasCustomAdzan(true);
      }
    });
    loadSavedAdzanFile('subuh').then((s) => {
      if (s?.buffer) {
        const blobUrl = URL.createObjectURL(new Blob([s.buffer], { type: s.type || 'audio/mpeg' }));
        customSubuhBlobRef.current = blobUrl;
        setSubuhFileLabel(`Tersimpan: ${s.name}`);
        setHasCustomSubuh(true);
      }
    });
    return () => {
      if (adzanFadeTimerRef.current) window.clearInterval(adzanFadeTimerRef.current);
      if (customAdzanBlobRef.current) URL.revokeObjectURL(customAdzanBlobRef.current);
      if (customSubuhBlobRef.current) URL.revokeObjectURL(customSubuhBlobRef.current);
    };
  }, []);

  const stopWebAdzan = useCallback(() => {
    if (adzanFadeTimerRef.current) {
      window.clearInterval(adzanFadeTimerRef.current);
      adzanFadeTimerRef.current = null;
    }
    stopNativeAdzanAudio();
    if (adzanAudioRef.current) {
      try {
        adzanAudioRef.current.pause();
        adzanAudioRef.current.currentTime = 0;
      } catch {
        // ignore
      }
    }
    setAdzanPlayingLabel(null);
  }, []);

  const startWebFadeIn = useCallback((audio: HTMLAudioElement, targetVol: number) => {
    if (adzanFadeTimerRef.current) {
      window.clearInterval(adzanFadeTimerRef.current);
      adzanFadeTimerRef.current = null;
    }
    let step = 1;
    const totalSteps = 10;
    audio.volume = Math.max(0.05, targetVol * 0.15);
    adzanFadeTimerRef.current = window.setInterval(() => {
      step++;
      const frac = Math.min(1, step / totalSteps);
      audio.volume = Math.max(0.05, Math.min(1, targetVol * frac));
      if (step >= totalSteps && adzanFadeTimerRef.current) {
        window.clearInterval(adzanFadeTimerRef.current);
        adzanFadeTimerRef.current = null;
      }
    }, 220);
  }, []);

  const playWebAdzan = useCallback(
    async (label: string, isTest = false, isSubuh = false) => {
      try {
        setQuranStopSignal((s) => s + 1);
        setActiveStream(null);
        setActiveTvId(null);
        getAudioCtx();

        // Inside Android APK: play natively via MediaPlayer + USAGE_ALARM (Subuh file prioritized when Fajr)
        if (isNativeAndroidApk() && ((isSubuh && hasNativeSubuhAdzanAudio()) || hasNativeAdzanAudio())) {
          if (playNativeAdzanAudio(label, isSubuh)) {
            setAdzanPlayingLabel(label);
            return;
          }
        }

        const audio = adzanAudioRef.current;
        if (!audio) return;

        let chosenUrl: string | null = null;
        let fallbackRecord: Awaited<ReturnType<typeof loadSavedAdzanFile>> | null = null;

        if (isSubuh) {
          if (customSubuhBlobRef.current) {
            chosenUrl = customSubuhBlobRef.current;
          } else {
            fallbackRecord = await loadSavedAdzanFile('subuh');
            if (fallbackRecord?.buffer) {
              customSubuhBlobRef.current = URL.createObjectURL(
                new Blob([fallbackRecord.buffer], { type: fallbackRecord.type || 'audio/mpeg' })
              );
              chosenUrl = customSubuhBlobRef.current;
            }
          }
        }

        if (!chosenUrl) {
          if (customAdzanBlobRef.current) {
            chosenUrl = customAdzanBlobRef.current;
          } else {
            fallbackRecord = await loadSavedAdzanFile('regular');
            if (fallbackRecord?.buffer) {
              customAdzanBlobRef.current = URL.createObjectURL(
                new Blob([fallbackRecord.buffer], { type: fallbackRecord.type || 'audio/mpeg' })
              );
              chosenUrl = customAdzanBlobRef.current;
            } else if (customAdzanDataRef.current) {
              chosenUrl = customAdzanDataRef.current;
            }
          }
        }

        if (!chosenUrl) {
          setAdzanPlayingLabel(null);
          playGentleChime(adzanVolume);
          if (isTest) {
            showToast('Belum ada MP3 dipilih. Nada lembut bawaan diputar.');
          }
          return;
        }

        if (audio.src !== chosenUrl) {
          audio.src = chosenUrl;
        }
        audio.muted = false;
        audio.currentTime = 0;
        startWebFadeIn(audio, adzanVolume);
        try {
          await audio.play();
          setAdzanPlayingLabel(label);
        } catch {
          // Fallback if Android browser/WebView rejects blob: URL inside <audio>
          if (!fallbackRecord) {
            fallbackRecord = await loadSavedAdzanFile(isSubuh && customSubuhBlobRef.current ? 'subuh' : 'regular');
          }
          if (fallbackRecord?.buffer && fallbackRecord.buffer.byteLength <= 12 * 1024 * 1024) {
            const dataUrl = await new Promise<string>((res, rej) => {
              const reader = new FileReader();
              reader.onload = () => res(String(reader.result || ''));
              reader.onerror = () => rej(reader.error);
              reader.readAsDataURL(new Blob([fallbackRecord!.buffer!], { type: fallbackRecord!.type || 'audio/mpeg' }));
            });
            if (dataUrl) {
              audio.src = dataUrl;
              audio.currentTime = 0;
              startWebFadeIn(audio, adzanVolume);
              await audio.play();
              setAdzanPlayingLabel(label);
              return;
            }
          }
          throw new Error('Audio playback failed');
        }
      } catch {
        setAdzanPlayingLabel(null);
        playGentleChime(adzanVolume);
        if (isTest) {
          showToast('Tidak dapat memutar MP3. Nada lembut bawaan diputar.');
        }
      }
    },
    [adzanVolume, showToast, startWebFadeIn]
  );

  const pushAndRecord = useCallback(
    async (
      title: string,
      body: string,
      category: PushNotificationEntry['category'],
      tag?: string
    ) => {
      const entry = await dispatchSystemNotification(title, body, category, tag);
      setPushHistory((prev) => {
        const next = [entry, ...prev].slice(0, 30);
        savePushHistory(next);
        return next;
      });
    },
    []
  );

  // Location & Schedule Loaders
  const applyTimings = useCallback(
    (newTimings: PrayerTimings, name: string, note: string, locKey: string) => {
      const todayKey = formatDateKey(new Date());
      setRawTimings(newTimings);
      setActiveLocKey(locKey);
      setLocationName(name);
      setSourceNote(note);
      localStorage.setItem(
        'cachedTimings',
        JSON.stringify({ dateKey: todayKey, locKey, timings: newTimings })
      );
    },
    []
  );

  const loadOfflineFallback = useCallback(
    (name: string, locKey: string) => {
      const todayKey = formatDateKey(new Date());
      const monthly = locKey ? getMonthlyCachedTimings(locKey, todayKey) : null;
      if (monthly) {
        setRawTimings(monthly);
        setActiveLocKey(locKey);
        setLocationName(`${name} (Offline)`);
        setSourceNote(`Mode Offline: Menggunakan jadwal tersimpan akurat untuk tanggal ${todayKey}.`);
        return;
      }
      try {
        const raw = localStorage.getItem('cachedTimings');
        if (raw) {
          const parsed = JSON.parse(raw) as { locKey?: string; timings?: PrayerTimings };
          if (parsed.timings) {
            setRawTimings(parsed.timings);
            if (parsed.locKey) setActiveLocKey(parsed.locKey);
            setLocationName(`${name} (Cache)`);
            setSourceNote('Mode Offline: Menggunakan cache jadwal terakhir yang tersimpan.');
          }
        }
      } catch {
        // ignore
      }
    },
    []
  );

  const loadByCoords = useCallback(
    async (lat: number, lon: number, labelName: string, saveLoc = true, explicitTz?: string) => {
      const token = ++locationTokenRef.current;
      const locKey = `coords:${lat.toFixed(3)},${lon.toFixed(3)}`;
      const tzInfo = getIndonesiaTimezone(lat, lon);
      const inIndonesia = Boolean(tzInfo);
      const tzString = explicitTz || tzInfo?.tz;
      setRegionTimezoneLabel(tzInfo?.label || getTimezoneLabel());

      if (saveLoc) {
        const saved: SavedLocation = { mode: 'coords', lat, lon, name: labelName };
        localStorage.setItem('savedLocation', JSON.stringify(saved));
      }
      setCoords({ lat, lon, isApprox: false });

      const n = new Date();
      const dd = String(n.getDate()).padStart(2, '0');
      const mm = String(n.getMonth() + 1).padStart(2, '0');
      const yyyy = n.getFullYear();
      const todayKey = formatDateKey(n);
      const tzParam = tzString ? `&timezonestring=${encodeURIComponent(tzString)}` : '';

      // Apply Kemenag RI standard ihtiyat (+2 min for obligatory prayers & imsak, -2 min for sunrise)
      const mapT = (t: Record<string, string>): PrayerTimings => {
        const rawSr = cleanTimeStr(t.Sunrise);
        const sr = inIndonesia ? addMinutesToHHMM(rawSr, -2) : rawSr;
        const adj = (v: string) => (inIndonesia ? addMinutesToHHMM(cleanTimeStr(v), 2) : cleanTimeStr(v));
        return {
          Imsak: adj(t.Imsak),
          Fajr: adj(t.Fajr),
          Sunrise: sr,
          Dhuha: addMinutesToHHMM(sr, 23),
          Dhuhr: adj(t.Dhuhr),
          Asr: adj(t.Asr),
          Maghrib: adj(t.Maghrib),
          Isha: adj(t.Isha),
        };
      };

      try {
        const resM = await fetch(
          `https://api.aladhan.com/v1/calendar/${yyyy}/${Number(mm)}?latitude=${lat}&longitude=${lon}&method=20${tzParam}`
        );
        const jsonM = await resM.json();
        if (token !== locationTokenRef.current) return;
        if (jsonM.code === 200 && Array.isArray(jsonM.data)) {
          const monthMap: Record<string, PrayerTimings> = {};
          jsonM.data.forEach((item: { date?: { gregorian?: { date?: string } }; timings?: Record<string, string> }) => {
            const gDate = item.date?.gregorian?.date;
            if (gDate && /^\d{2}-\d{2}-\d{4}$/.test(gDate) && item.timings) {
              const [dS, mS, yS] = gDate.split('-');
              monthMap[`${yS}-${mS}-${dS}`] = mapT(item.timings);
            }
          });
          if (monthMap[todayKey]) {
            saveMonthlyScheduleCache(locKey, monthMap);
            applyTimings(
              monthMap[todayKey],
              labelName,
              `Sumber: Koordinat Akurat Per Kecamatan (Metode Kemenag RI${inIndonesia ? ' + Ihtiyat 2 mnt' : ''}${tzInfo ? ` · ${tzInfo.label}` : ''} · Cache 1 bulan offline).`,
              locKey
            );
            return;
          }
        }
      } catch {
        // fallback below
      }

      if (token !== locationTokenRef.current) return;
      try {
        const res = await fetch(
          `https://api.aladhan.com/v1/timings/${dd}-${mm}-${yyyy}?latitude=${lat}&longitude=${lon}&method=20${tzParam}`
        );
        const json = await res.json();
        if (token !== locationTokenRef.current) return;
        if (json.code === 200 && json.data?.timings) {
          applyTimings(
            mapT(json.data.timings),
            labelName,
            `Sumber: AlAdhan API (Metode Kemenag RI berdasarkan koordinat GPS${tzInfo ? ` · ${tzInfo.label}` : ''}).`,
            locKey
          );
          return;
        }
      } catch {
        // fallback below
      }

      if (token === locationTokenRef.current) loadOfflineFallback(labelName, locKey);
    },
    [applyTimings, loadOfflineFallback]
  );

  const loadByKemenagCity = useCallback(
    async (cityId: string, cityName: string, lat: number | null, lon: number | null) => {
      const token = ++locationTokenRef.current;
      const locKey = `kemenag:${cityId}`;
      let resolvedLat = lat;
      let resolvedLon = lon;
      let isApprox = false;

      if (resolvedLat == null || resolvedLon == null) {
        const cleanName = cityName.replace(/^(KAB\.|KOTA)\s+/i, '').trim();
        try {
          const j = await (
            await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cleanName)}&count=5&language=id`)
          ).json();
          if (j.results?.length) {
            const m = j.results.find((r: { country_code: string }) => r.country_code === 'ID') || j.results[0];
            resolvedLat = m.latitude;
            resolvedLon = m.longitude;
          }
        } catch {
          // ignore
        }
        if (resolvedLat == null || resolvedLon == null) {
          resolvedLat = -6.2088;
          resolvedLon = 106.8456;
          isApprox = true;
        }
      }

      if (token !== locationTokenRef.current) return;
      const saved: SavedLocation = {
        mode: 'kemenag',
        cityId,
        name: cityName,
        lat: isApprox ? null : resolvedLat,
        lon: isApprox ? null : resolvedLon,
        isApprox,
      };
      localStorage.setItem('savedLocation', JSON.stringify(saved));
      setCoords({ lat: resolvedLat, lon: resolvedLon, isApprox });
      const initialTz = getIndonesiaTimezone(resolvedLat, resolvedLon, cityName);
      if (initialTz) setRegionTimezoneLabel(initialTz.label);

      const n = new Date();
      const dd = String(n.getDate()).padStart(2, '0');
      const mm = String(n.getMonth() + 1).padStart(2, '0');
      const yyyy = n.getFullYear();
      const todayKey = formatDateKey(n);

      const mapQ = (j: Record<string, string>): PrayerTimings => ({
        Imsak: j.imsak,
        Fajr: j.subuh,
        Sunrise: j.terbit,
        Dhuha: j.dhuha,
        Dhuhr: j.dzuhur,
        Asr: j.ashar,
        Maghrib: j.maghrib,
        Isha: j.isya,
      });

      try {
        const jsonM = await (await fetch(`https://api.myquran.com/v2/sholat/jadwal/${cityId}/${yyyy}/${mm}`)).json();
        if (token !== locationTokenRef.current) return;
        if (jsonM.status && Array.isArray(jsonM.data?.jadwal)) {
          const regionTz = getIndonesiaTimezone(resolvedLat, resolvedLon, jsonM.data?.daerah || cityName);
          if (regionTz) setRegionTimezoneLabel(regionTz.label);
          const monthMap: Record<string, PrayerTimings> = {};
          jsonM.data.jadwal.forEach((item: Record<string, string>) => {
            if (/^\d{4}-\d{2}-\d{2}$/.test(item.date || '')) {
              monthMap[item.date] = mapQ(item);
            }
          });
          if (monthMap[todayKey]) {
            saveMonthlyScheduleCache(locKey, monthMap);
            applyTimings(
              monthMap[todayKey],
              cityName,
              `Sumber: Data Resmi Bimas Islam Kemenag RI${regionTz ? ` (${regionTz.label})` : ''} (Cache 1 bulan offline).`,
              locKey
            );
            return;
          }
        }
      } catch {
        // fallback below
      }

      if (token !== locationTokenRef.current) return;
      try {
        const json = await (await fetch(`https://api.myquran.com/v2/sholat/jadwal/${cityId}/${yyyy}-${mm}-${dd}`)).json();
        if (token !== locationTokenRef.current) return;
        if (json.status && json.data?.jadwal) {
          const regionTz = getIndonesiaTimezone(resolvedLat, resolvedLon, json.data?.daerah || cityName);
          if (regionTz) setRegionTimezoneLabel(regionTz.label);
          applyTimings(
            mapQ(json.data.jadwal),
            cityName,
            `Sumber: Data Resmi Bimas Islam Kemenag RI${regionTz ? ` (${regionTz.label})` : ''} (via myQuran API).`,
            locKey
          );
          return;
        }
      } catch {
        // fallback below
      }

      if (token === locationTokenRef.current) {
        const hit = getMonthlyCachedTimings(locKey, todayKey);
        if (hit) loadOfflineFallback(cityName, locKey);
        else await loadByCoords(resolvedLat, resolvedLon, cityName, false, initialTz?.tz);
      }
    },
    [applyTimings, loadByCoords, loadOfflineFallback]
  );

  const loadPreset = useCallback(
    async (value: string, kemenagQuery: string, label: string) => {
      setSelectedPresetValue(value);
      const [lat, lon] = value.split(',').map(Number);
      try {
        const j = await (
          await fetch(`https://api.myquran.com/v2/sholat/kota/cari/${encodeURIComponent(kemenagQuery)}`)
        ).json();
        if (j.status && j.data?.length) {
          await loadByKemenagCity(j.data[0].id, j.data[0].lokasi, lat, lon);
          return;
        }
      } catch {
        // fallback
      }
      await loadByCoords(lat, lon, label, true);
    },
    [loadByCoords, loadByKemenagCity]
  );

  const applyIpLocation = useCallback(
    async (ipLoc: ResolvedIpLocation) => {
      if (ipLoc.tzInfo) {
        setRegionTimezoneLabel(ipLoc.tzInfo.label);
      }
      if (ipLoc.kemenagCity) {
        await loadByKemenagCity(ipLoc.kemenagCity.id, ipLoc.displayName, ipLoc.lat, ipLoc.lon);
      } else {
        await loadByCoords(ipLoc.lat, ipLoc.lon, ipLoc.displayName, true, ipLoc.tzInfo?.tz);
      }
    },
    [loadByCoords, loadByKemenagCity]
  );

  const resolveAndApplyGpsPosition = useCallback(
    async (
      latitude: number,
      longitude: number,
      opts?: { toastMessagePrefix?: string }
    ) => {
      const resolved = await resolveGpsLocation(latitude, longitude);
      if (resolved.tzInfo) setRegionTimezoneLabel(resolved.tzInfo.label);
      // Always calculate prayer times from exact GPS coordinates so every kecamatan gets its accurate schedule
      // (instead of snapping the entire regency/kabupaten to a single center time).
      await loadByCoords(latitude, longitude, resolved.displayName, true, resolved.tzInfo?.tz);
      if (opts?.toastMessagePrefix) {
        showToast(`${opts.toastMessagePrefix}: ${resolved.displayName}`);
      }
      return resolved;
    },
    [loadByCoords, showToast]
  );

  const checkAndSyncAutoGps = useCallback(
    async (opts?: { force?: boolean; showChangeToast?: boolean; wasIpOrApprox?: boolean; preferFresh?: boolean }) => {
      const force = Boolean(opts?.force);
      if (!force && (!autoGpsEnabledRef.current || sessionManualOverrideRef.current)) return;
      const nowMs = Date.now();
      if (!force && (autoGpsBusyRef.current || nowMs - lastAutoGpsCheckRef.current < 10000)) {
        return;
      }
      autoGpsBusyRef.current = true;
      lastAutoGpsCheckRef.current = nowMs;
      if (isNativeAndroidApk()) {
        triggerNativeFreshLocation();
      }
      try {
        const pos = await getQuickPosition(opts?.preferFresh ?? true);
        if (!pos) return;
        if (!force && (!autoGpsEnabledRef.current || sessionManualOverrideRef.current)) return;
        const { latitude, longitude } = pos.coords;
        const distKm = computeGeoDistanceKm(
          coordsRef.current.lat,
          coordsRef.current.lon,
          latitude,
          longitude
        );
        if (force || opts?.wasIpOrApprox || coordsRef.current.isApprox || distKm >= 1.0) {
          await resolveAndApplyGpsPosition(latitude, longitude, {
            toastMessagePrefix: opts?.showChangeToast && distKm >= 1.0 ? 'Lokasi otomatis diperbarui' : undefined,
          });
        }
      } catch {
        // silent background GPS check
      } finally {
        autoGpsBusyRef.current = false;
      }
    },
    [resolveAndApplyGpsPosition]
  );

  const initLocation = useCallback(async () => {
    try {
      const raw = localStorage.getItem('savedLocation');
      if (raw) {
        const loc = JSON.parse(raw) as SavedLocation;
        const wasIpOrApprox = Boolean(loc.isApprox) || /\(IP Otomatis\)/i.test(loc.name || '');
        const wasCoarseGps =
          /\(GPS\)/i.test(loc.name || '') &&
          !/\bKec\./i.test(loc.name || '') &&
          (loc.mode === 'kemenag' || /^(KAB\.|KOTA)\s+/i.test(loc.name || ''));
        if (loc.mode === 'kemenag' && loc.cityId) {
          if (loc.lat != null && loc.lon != null) {
            coordsRef.current = { lat: loc.lat, lon: loc.lon, isApprox: Boolean(loc.isApprox) };
          }
          if (wasCoarseGps && loc.lat != null && loc.lon != null && autoGpsEnabledRef.current) {
            // Immediately upgrade legacy kabupaten-level GPS cache to exact kecamatan coordinates
            void resolveAndApplyGpsPosition(loc.lat, loc.lon);
            void checkAndSyncAutoGps({ force: true, showChangeToast: true, wasIpOrApprox: true, preferFresh: true });
            return;
          }
          loadByKemenagCity(loc.cityId, loc.name, loc.lat, loc.lon);
          if (autoGpsEnabledRef.current) {
            void checkAndSyncAutoGps({ force: true, showChangeToast: true, wasIpOrApprox: wasIpOrApprox || wasCoarseGps, preferFresh: true });
          }
          return;
        }
        if (loc.mode === 'coords' && loc.lat != null && loc.lon != null) {
          coordsRef.current = { lat: loc.lat, lon: loc.lon, isApprox: Boolean(loc.isApprox) };
          loadByCoords(loc.lat, loc.lon, loc.name);
          if (autoGpsEnabledRef.current) {
            void checkAndSyncAutoGps({ force: true, showChangeToast: true, wasIpOrApprox: wasIpOrApprox || wasCoarseGps, preferFresh: true });
          }
          return;
        }
      }
    } catch {
      // ignore
    }

    // First-visit automatic detection: try GPS, fall back automatically to IP location if denied/unavailable
    setLocationName('Mendeteksi lokasi otomatis...');
    const ipPromise = detectLocationByIp();

    let permState: PermissionState | 'unsupported' = 'unsupported';
    try {
      if (navigator.permissions?.query) {
        const status = await navigator.permissions.query({ name: 'geolocation' });
        permState = status.state;
      }
    } catch {
      permState = 'unsupported';
    }

    if (permState === 'denied' || (!navigator.geolocation && !isNativeAndroidApk())) {
      const ipLoc = await ipPromise;
      if (ipLoc) {
        await applyIpLocation(ipLoc);
        return;
      }
      const first = PRESET_CITIES[0];
      await loadPreset(first.value, first.kemenag, first.label);
      return;
    }

    if (permState === 'granted') {
      try {
        const pos = await getAccuratePosition();
        await resolveAndApplyGpsPosition(pos.coords.latitude, pos.coords.longitude);
        return;
      } catch {
        const ipLoc = await ipPromise;
        if (ipLoc) {
          await applyIpLocation(ipLoc);
          return;
        }
        const first = PRESET_CITIES[0];
        await loadPreset(first.value, first.kemenag, first.label);
        return;
      }
    }

    // Permission is 'prompt' or unsupported: load IP location immediately so prayer times appear without user interaction,
    // while simultaneously letting GPS upgrade to exact location if granted.
    let gpsResolved = false;
    let ipApplied = false;

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          gpsResolved = true;
          await resolveAndApplyGpsPosition(pos.coords.latitude, pos.coords.longitude);
        },
        async (err) => {
          const ipLoc = await ipPromise;
          if (ipLoc) {
            if (!ipApplied) {
              ipApplied = true;
              await applyIpLocation(ipLoc);
            }
            if (err.code === err.PERMISSION_DENIED) {
              showToast(`Akses GPS ditolak. Lokasi otomatis IP: ${ipLoc.displayName}`);
            }
          } else if (!ipApplied) {
            const first = PRESET_CITIES[0];
            await loadPreset(first.value, first.kemenag, first.label);
          }
        },
        { enableHighAccuracy: true, timeout: 6000, maximumAge: 60000 }
      );
    }

    const ipLoc = await ipPromise;
    if (!gpsResolved && ipLoc) {
      ipApplied = true;
      await applyIpLocation(ipLoc);
    } else if (!gpsResolved && !ipLoc) {
      const first = PRESET_CITIES[0];
      await loadPreset(first.value, first.kemenag, first.label);
    }
  }, [
    applyIpLocation,
    checkAndSyncAutoGps,
    loadByCoords,
    loadByKemenagCity,
    loadPreset,
    resolveAndApplyGpsPosition,
    showToast,
  ]);

  useEffect(() => {
    initLocation();
  }, [initLocation]);

  // Continuous background & travel GPS tracking (auto-updates when moving >= 1 km across kecamatan/kota)
  useEffect(() => {
    if (!autoGpsEnabled) return;

    let watchId: number | null = null;
    let cancelled = false;

    const handleIncomingCoords = (latitude: number, longitude: number, forceCheck = false) => {
      if (!autoGpsEnabledRef.current || sessionManualOverrideRef.current || autoGpsBusyRef.current) return;
      const distKm = computeGeoDistanceKm(
        coordsRef.current.lat,
        coordsRef.current.lon,
        latitude,
        longitude
      );
      if (forceCheck || coordsRef.current.isApprox || distKm >= 1.0) {
        lastAutoGpsCheckRef.current = Date.now();
        autoGpsBusyRef.current = true;
        resolveAndApplyGpsPosition(latitude, longitude, {
          toastMessagePrefix: distKm >= 1.0 ? 'Lokasi otomatis diperbarui' : undefined,
        }).finally(() => {
          autoGpsBusyRef.current = false;
        });
      }
    };

    const startWatcherIfPermitted = async () => {
      if (typeof navigator === 'undefined' || !navigator.geolocation) return;
      let shouldWatch = isNativeAndroidApk();
      if (!shouldWatch && navigator.permissions?.query) {
        try {
          const status = await navigator.permissions.query({ name: 'geolocation' });
          if (status.state === 'granted') shouldWatch = true;
        } catch {
          // ignore
        }
      }
      if (!shouldWatch || cancelled || !autoGpsEnabledRef.current) return;

      watchId = navigator.geolocation.watchPosition(
        (pos) => {
          const nowMs = Date.now();
          if (nowMs - lastAutoGpsCheckRef.current < 12000) return;
          handleIncomingCoords(pos.coords.latitude, pos.coords.longitude);
        },
        () => {
          // ignore passive watch failures
        },
        { enableHighAccuracy: true, maximumAge: 15000, timeout: 15000 }
      );
    };

    startWatcherIfPermitted();

    const onTravelResumeCheck = () => {
      if (document.visibilityState === 'hidden') return;
      void checkAndSyncAutoGps({ showChangeToast: true, preferFresh: true });
    };
    const onAndroidLocationGranted = () => {
      sessionManualOverrideRef.current = false;
      void checkAndSyncAutoGps({ force: true, showChangeToast: true, preferFresh: true });
    };
    const onAndroidFreshLocation = (ev: Event) => {
      const detail = (ev as CustomEvent<{ lat?: number; lon?: number }>).detail;
      if (detail && Number.isFinite(detail.lat) && Number.isFinite(detail.lon)) {
        handleIncomingCoords(Number(detail.lat), Number(detail.lon), false);
      }
    };

    // Periodic visible-tab check in case mobile browser drops watchPosition during travel
    const travelTimer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void checkAndSyncAutoGps({ showChangeToast: true, preferFresh: true });
      }
    }, 90_000);

    document.addEventListener('visibilitychange', onTravelResumeCheck);
    window.addEventListener('focus', onTravelResumeCheck);
    window.addEventListener('pageshow', onTravelResumeCheck);
    window.addEventListener('androidAppResumed', onTravelResumeCheck);
    window.addEventListener('androidLocationGranted', onAndroidLocationGranted);
    window.addEventListener('androidFreshLocation', onAndroidFreshLocation);

    return () => {
      cancelled = true;
      window.clearInterval(travelTimer);
      if (watchId !== null && typeof navigator !== 'undefined' && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchId);
      }
      document.removeEventListener('visibilitychange', onTravelResumeCheck);
      window.removeEventListener('focus', onTravelResumeCheck);
      window.removeEventListener('pageshow', onTravelResumeCheck);
      window.removeEventListener('androidAppResumed', onTravelResumeCheck);
      window.removeEventListener('androidLocationGranted', onAndroidLocationGranted);
      window.removeEventListener('androidFreshLocation', onAndroidFreshLocation);
    };
  }, [autoGpsEnabled, checkAndSyncAutoGps, resolveAndApplyGpsPosition]);

  // Live weather sync when coordinates change
  useEffect(() => {
    let active = true;
    const cached = getCachedWeather(coords.lat, coords.lon);
    if (cached) setWeather(cached);
    setWeatherLoading(true);
    fetchWeatherByCoords(coords.lat, coords.lon, false)
      .then((res) => {
        if (active && res) setWeather(res);
      })
      .finally(() => {
        if (active) setWeatherLoading(false);
      });
    return () => {
      active = false;
    };
  }, [coords.lat, coords.lon]);

  const handleRefreshWeather = useCallback(async () => {
    setWeatherLoading(true);
    try {
      const res = await fetchWeatherByCoords(coords.lat, coords.lon, true);
      if (res) {
        setWeather(res);
        showToast(`Cuaca diperbarui: ${res.tempC}°C · ${res.description}`);
      } else {
        showToast('Gagal memperbarui cuaca. Coba beberapa saat lagi.');
      }
    } finally {
      setWeatherLoading(false);
    }
  }, [coords.lat, coords.lon, showToast]);

  // 10-second alarm & minute-rollover evaluator (eliminates 1Hz full-tree re-renders)
  useEffect(() => {
    const markFired = (todayKey: string, fireId: string) => {
      firedNotificationsRef.current.add(fireId);
      try {
        localStorage.setItem(
          'firedNotifsToday',
          JSON.stringify({ dateKey: todayKey, ids: [...firedNotificationsRef.current] })
        );
      } catch {
        // ignore
      }
    };

    const checkAlarms = (currentNow: Date) => {
      const anyExtraEnabled =
        extraReminders.sunriseWarning ||
        extraReminders.dhuhaReminder ||
        extraReminders.tahajudReminder ||
        extraReminders.dzikirPagiPetang ||
        extraReminders.fastingH1Reminder ||
        extraReminders.mustajabReminder ||
        Boolean(extraReminders.quranDailyReminder);
      if (!alarmsEnabled && !anyExtraEnabled) return;

      const todayKey = formatDateKey(currentNow);
      const nowSec = currentNow.getHours() * 3600 + currentNow.getMinutes() * 60 + currentNow.getSeconds();
      const toSec = (hhmm: string) => {
        const [h, m] = hhmm.split(':').map(Number);
        return h * 3600 + m * 60;
      };

      // H-1 Fasting Sunnah Reminder at 20:00 (runs regardless of prayer timings availability)
      if (extraReminders.fastingH1Reminder && nowSec >= 20 * 3600 && nowSec <= 20 * 3600 + 300) {
        const h1Id = `${todayKey}:extra:fastingH1`;
        if (!firedNotificationsRef.current.has(h1Id)) {
          const tmrDate = new Date(currentNow.getFullYear(), currentNow.getMonth(), currentNow.getDate() + 1);
          const tmrItems = getFastingAndIslamicStatus(tmrDate, getHijriDate(tmrDate, hijriOffset)).items.filter(
            (x) => x.type !== 'haram' && x.type !== 'wajib'
          );
          if (tmrItems.length > 0) {
            markFired(todayKey, h1Id);
            pushAndRecord(
              'Pengingat Puasa Sunnah Besok',
              `Besok ada jadwal ${tmrItems.map((f) => f.label).join(' & ')}. Niatkan sahur malam ini agar lebih berkah.`,
              'puasa',
              h1Id
            );
            if (webSoundMode !== 'silent') playGentleChime(adzanVolume);
          }
        }
      }

      // Daily Target Mengaji Reminder at 20:30
      if (extraReminders.quranDailyReminder && nowSec >= 20 * 3600 + 1800 && nowSec <= 20 * 3600 + 2100) {
        const qId = `${todayKey}:extra:quranDaily`;
        if (!firedNotificationsRef.current.has(qId)) {
          markFired(todayKey, qId);
          pushAndRecord(
            "Waktunya Mengaji Al-Qur'an Malam Ini",
            'Luangkan 5–10 menit membaca Al-Qur’an & muraja’ah hafalan sebelum beristirahat.',
            'system',
            qId
          );
          if (webSoundMode !== 'silent') playGentleChime(adzanVolume);
        }
      }

      if (!timings) return;

      if (alarmsEnabled) {
        for (const k of WAJIB_KEYS) {
          const tStr = timings[k];
          if (!isValidHHMM(tStr)) continue;
          const targetSec = toSec(tStr);
          const lbl = PRAYER_LABELS.find((p) => p.key === k)?.label || k;

          const fireId = `${todayKey}:${k}`;
          if (nowSec >= targetSec && nowSec <= targetSec + 90 && !firedNotificationsRef.current.has(fireId)) {
            markFired(todayKey, fireId);
            pushAndRecord(`Waktu ${lbl} Telah Tiba`, `Sekarang pukul ${tStr} (${locationName}).`, 'adzan', fireId);
            const override = prayerSoundOverrides[k];
            const resolvedSound = override && override !== 'default' ? override : webSoundMode;
            if (resolvedSound === 'adzan_file') playWebAdzan(lbl, false, k === 'Fajr');
            else if (resolvedSound === 'chime') playGentleChime(adzanVolume);
          }

          if (preAdzanMinutes > 0) {
            const preTargetSec = targetSec - preAdzanMinutes * 60;
            const preId = `${todayKey}:pre:${k}:${preAdzanMinutes}`;
            if (
              preTargetSec >= 0 &&
              nowSec >= preTargetSec &&
              nowSec <= preTargetSec + 90 &&
              !firedNotificationsRef.current.has(preId)
            ) {
              markFired(todayKey, preId);
              pushAndRecord(
                `${preAdzanMinutes} Menit Menuju ${lbl}`,
                `Bersiap menunaikan sholat ${lbl} pukul ${tStr}.`,
                'pre-adzan',
                preId
              );
              if (webSoundMode !== 'silent') playGentleChime(adzanVolume);
            }
          }
        }

        for (const k of NON_ADZAN_KEYS) {
          const tStr = timings[k];
          if (!isValidHHMM(tStr)) continue;
          const targetSec = toSec(tStr);
          const lbl = PRAYER_LABELS.find((p) => p.key === k)?.label || k;
          const fireId = `${todayKey}:${k}`;
          if (nowSec >= targetSec && nowSec <= targetSec + 90 && !firedNotificationsRef.current.has(fireId)) {
            markFired(todayKey, fireId);
            pushAndRecord(`Pengingat ${lbl}`, `Masuk waktu ${lbl} (${tStr}).`, 'adzan', fireId);
            if (webSoundMode !== 'silent') playGentleChime(adzanVolume);
          }
        }
      }

      if (extraReminders.sunriseWarning && isValidHHMM(timings.Sunrise)) {
        const warnSec = Math.max(0, toSec(timings.Sunrise) - 600);
        const fireId = `${todayKey}:extra:sunriseWarning`;
        if (nowSec >= warnSec && nowSec <= warnSec + 90 && !firedNotificationsRef.current.has(fireId)) {
          markFired(todayKey, fireId);
          pushAndRecord(
            'Menjelang Terbit (Akhir Waktu Subuh)',
            `10 menit menuju Terbit (${timings.Sunrise}). Segera tunaikan Subuh jika belum.`,
            'pre-adzan',
            fireId
          );
          if (webSoundMode !== 'silent') playGentleChime(adzanVolume);
        }
      }

      if (extraReminders.dhuhaReminder && isValidHHMM(timings.Dhuha)) {
        const dhuhaSec = toSec(timings.Dhuha);
        const fireId = `${todayKey}:extra:dhuha`;
        if (nowSec >= dhuhaSec && nowSec <= dhuhaSec + 90 && !firedNotificationsRef.current.has(fireId)) {
          markFired(todayKey, fireId);
          pushAndRecord(
            'Waktu Sholat Dhuha',
            `Masuk waktu Dhuha (${timings.Dhuha}). Sempatkan 2 rakaat Dhuha pagi ini.`,
            'adzan',
            fireId
          );
          if (webSoundMode !== 'silent') playGentleChime(adzanVolume);
        }
      }

      if (extraReminders.tahajudReminder) {
        let tahajudSec = 3 * 3600;
        if (isValidHHMM(timings.Maghrib) && isValidHHMM(timings.Fajr)) {
          const fajrSec = toSec(timings.Fajr);
          const maghribSec = toSec(timings.Maghrib);
          const nightDuration = fajrSec + 86400 - maghribSec;
          tahajudSec = Math.round(fajrSec - nightDuration / 3);
          if (tahajudSec < 0) tahajudSec += 86400;
        }
        const fireId = `${todayKey}:extra:tahajud`;
        if (nowSec >= tahajudSec && nowSec <= tahajudSec + 90 && !firedNotificationsRef.current.has(fireId)) {
          markFired(todayKey, fireId);
          pushAndRecord(
            'Sepertiga Malam (Waktu Tahajud)',
            `Waktu utama Qiyamul Lail & doa mustajab sebelum Subuh${isValidHHMM(timings.Fajr) ? ` (${timings.Fajr})` : ''}.`,
            'adzan',
            fireId
          );
          if (webSoundMode !== 'silent') playGentleChime(adzanVolume);
        }
      }

      if (extraReminders.dzikirPagiPetang) {
        if (isValidHHMM(timings.Fajr)) {
          const pagiSec = toSec(timings.Fajr) + 900;
          const pagiId = `${todayKey}:extra:dzikirPagi`;
          if (nowSec >= pagiSec && nowSec <= pagiSec + 90 && !firedNotificationsRef.current.has(pagiId)) {
            markFired(todayKey, pagiId);
            pushAndRecord(
              'Waktunya Dzikir Pagi',
              'Awali aktivitas dengan bacaan Dzikir Pagi di menu Panduan.',
              'system',
              pagiId
            );
            if (webSoundMode !== 'silent') playGentleChime(adzanVolume);
          }
        }
        if (isValidHHMM(timings.Asr)) {
          const petangSec = toSec(timings.Asr) + 900;
          const petangId = `${todayKey}:extra:dzikirPetang`;
          if (nowSec >= petangSec && nowSec <= petangSec + 90 && !firedNotificationsRef.current.has(petangId)) {
            markFired(todayKey, petangId);
            pushAndRecord(
              'Waktunya Dzikir Petang',
              'Luangkan sejenak untuk membaca Dzikir Petang di menu Panduan.',
              'system',
              petangId
            );
            if (webSoundMode !== 'silent') playGentleChime(adzanVolume);
          }
        }
      }

      if (extraReminders.mustajabReminder && currentNow.getDay() === 5 && isValidHHMM(timings.Maghrib)) {
        const mustajabSec = Math.max(0, toSec(timings.Maghrib) - 3600);
        const mustajabId = `${todayKey}:extra:mustajabJumat`;
        if (
          nowSec >= mustajabSec &&
          nowSec <= mustajabSec + 120 &&
          !firedNotificationsRef.current.has(mustajabId)
        ) {
          markFired(todayKey, mustajabId);
          pushAndRecord(
            "Waktu Mustajab Doa (Ba'da Ashar Jumat)",
            `1 jam menuju Maghrib (${timings.Maghrib}). Perbanyak doa terbaik karena termasuk waktu mustajab hari Jumat.`,
            'system',
            mustajabId
          );
          if (webSoundMode !== 'silent') playGentleChime(adzanVolume);
        }
      }
    };

    const evaluateTick = () => {
      const currentNow = new Date();
      const nextMin = Math.floor(currentNow.getTime() / 60000);
      setMinuteKey((prev) => (prev === nextMin ? prev : nextMin));
      const key = formatDateKey(currentNow);
      if (key !== currentScheduleDateRef.current) {
        currentScheduleDateRef.current = key;
        firedNotificationsRef.current.clear();
        setDailyIbadah(loadDailyIbadah());
        setFridayChecklist(loadFridayChecklist(key));
        setRawatib(loadRawatibState(key));
        setNightRoutine(loadNightRoutine(key));
        initLocation();
      }
      checkAlarms(currentNow);
    };

    checkAlarms(new Date());
    const id = window.setInterval(evaluateTick, 10000);
    const onVis = () => {
      if (document.visibilityState === 'visible') evaluateTick();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [adzanVolume, alarmsEnabled, extraReminders, hijriOffset, initLocation, locationName, playWebAdzan, prayerSoundOverrides, preAdzanMinutes, pushAndRecord, timings, webSoundMode]);

  // Derived minute-level hero & widget metrics
  const derived = useMemo(() => {
    const refNow = new Date(minuteKey * 60000);
    let afterMaghrib = false;
    if (isValidHHMM(timings?.Maghrib)) {
      const [mh, mm] = timings.Maghrib.split(':').map(Number);
      if (refNow.getHours() * 60 + refNow.getMinutes() >= mh * 60 + mm) afterMaghrib = true;
    }
    const hijriHero = getHijriDate(refNow, hijriOffset, afterMaghrib ? 1 : 0);
    const refPasaranDate = afterMaghrib
      ? new Date(refNow.getFullYear(), refNow.getMonth(), refNow.getDate() + 1)
      : refNow;
    const nextPrayer = computeNextPrayer(timings, refNow);
    const todayFast = getFastingAndIslamicStatus(refNow, getHijriDate(refNow, hijriOffset)).items.filter(
      (x) => x.type !== 'haram'
    );
    const tmrDate = new Date(refNow.getFullYear(), refNow.getMonth(), refNow.getDate() + 1);
    const tmrFast = getFastingAndIslamicStatus(tmrDate, getHijriDate(tmrDate, hijriOffset)).items.filter(
      (x) => x.type !== 'haram'
    );
    const hijriSummaryText = `${hijriHero.day} ${hijriHero.monthName} ${hijriHero.year} H · ${DAYS_ID[refPasaranDate.getDay()]} ${getPasaran(refPasaranDate)}`;
    return { afterMaghrib, nextPrayer, todayFast, tmrFast, hijriSummaryText };
  }, [hijriOffset, minuteKey, timings]);

  const qiblaBearing = useMemo(() => calculateQibla(coords.lat, coords.lon), [coords.lat, coords.lon]);
  const qiblaDistanceKm = useMemo(() => calculateDistanceKm(coords.lat, coords.lon), [coords.lat, coords.lon]);
  const isSafar = useMemo(() => {
    if (!domicile) return false;
    return computeGeoDistanceKm(domicile.lat, domicile.lon, coords.lat, coords.lon) >= 80;
  }, [coords.lat, coords.lon, domicile]);
  const lastSurahInfo = useMemo(() => {
    try {
      const raw = localStorage.getItem('quranLastRead');
      if (raw) {
        const list = JSON.parse(raw) as Array<{ nomor?: number; namaLatin?: string }>;
        if (Array.isArray(list) && list.length > 0 && list[0]?.nomor && list[0]?.namaLatin) {
          return { nomor: Number(list[0].nomor), namaLatin: String(list[0].namaLatin) };
        }
      }
    } catch {
      // ignore
    }
    return { nomor: 1, namaLatin: 'Al-Fatihah' };
  }, [activeTab]);
  const unreadNotifs = useMemo(() => pushHistory.filter((n) => !n.read).length, [pushHistory]);
  const weatherWidgetText = useMemo(() => formatWeatherWidgetText(weather), [weather]);

  const monthlyScheduleDays = useMemo(() => {
    if (!activeLocKey) return [];
    const daysMap = getMonthlyScheduleDaysMap(activeLocKey);
    if (!daysMap) return [];
    return Object.entries(daysMap)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([dateKey, dayTimings]) => ({ dateKey, timings: dayTimings }));
  }, [activeLocKey, timings]);

  // Keep Native Android Alarms + Home Screen Widget & Volume Key Dzikir synced
  useEffect(() => {
    const weekly = getWeeklyIbadahStats(dailyIbadah);
    syncNativeAndroidSchedule({
      locationName,
      timezoneLabel: regionTimezoneLabel,
      hijriText: derived.hijriSummaryText,
      hijriOffset,
      weatherText: weatherWidgetText,
      lat: coords.lat,
      lon: coords.lon,
      alarmsEnabled,
      preAdzanMinutes,
      webSoundMode,
      adzanVolume,
      widgetTheme,
      widgetOpacity: widgetDisplayPrefs.opacity,
      widgetFontScale: widgetDisplayPrefs.fontScale,
      widgetShowWeather: widgetDisplayPrefs.showWeather,
      widgetShowPasaran: widgetDisplayPrefs.showPasaran,
      widgetHighContrast: Boolean(widgetDisplayPrefs.highContrast),
      regionalLanguage: widgetDisplayPrefs.regionalLanguage || 'id',
      familyCity,
      familyCities,
      iqamahOffsets,
      prayersDoneToday: dailyIbadah.prayersDone,
      qiblaBearing,
      qiblaDistanceKm,
      isSafar,
      lastSurahNum: lastSurahInfo.nomor,
      lastSurahName: lastSurahInfo.namaLatin,
      extraReminders,
      prayerSoundOverrides,
      timings,
      monthlyDays: activeLocKey ? getMonthlyScheduleDaysMap(activeLocKey) : null,
      streakDays: weekly.streakDays,
      weeklyDaysDone: weekly.days.map((d) => ({
        label: d.shortLabel,
        count: d.wajibCount,
        isToday: d.isToday,
      })),
      dzikirToday: dailyIbadah.dzikirToday,
      tasbihCount,
      tasbihTarget,
      tasbihPhrase,
    });
  }, [
    activeLocKey,
    adzanVolume,
    alarmsEnabled,
    coords.lat,
    coords.lon,
    dailyIbadah,
    derived.hijriSummaryText,
    extraReminders,
    familyCities,
    familyCity,
    hijriOffset,
    iqamahOffsets,
    isSafar,
    lastSurahInfo.namaLatin,
    lastSurahInfo.nomor,
    locationName,
    prayerSoundOverrides,
    preAdzanMinutes,
    qiblaBearing,
    qiblaDistanceKm,
    regionTimezoneLabel,
    tasbihCount,
    tasbihPhrase,
    tasbihTarget,
    timings,
    weatherWidgetText,
    webSoundMode,
    widgetDisplayPrefs.fontScale,
    widgetDisplayPrefs.highContrast,
    widgetDisplayPrefs.opacity,
    widgetDisplayPrefs.regionalLanguage,
    widgetDisplayPrefs.showPasaran,
    widgetDisplayPrefs.showWeather,
    widgetTheme,
  ]);

  // Scheduled local auto-backup (max 3 rotating snapshots)
  useEffect(() => {
    if (!autoBackupConfig.enabled) return;
    const intervalMs = autoBackupConfig.intervalDays * 86_400_000;
    if (Date.now() - autoBackupConfig.lastAutoBackupAt < intervalMs) return;
    const json = buildAppBackupJson();
    const updatedSnaps = saveAutoBackupSnapshot(json);
    setAutoBackupSnapshots(updatedSnaps);
    const nextCfg: AutoBackupConfig = { ...autoBackupConfig, lastAutoBackupAt: Date.now() };
    setAutoBackupConfig(nextCfg);
    saveAutoBackupConfig(nextCfg);
    markBackupExported();
    setDaysSinceBackup(0);
  }, [autoBackupConfig]);

  useEffect(() => {
    setNativeVolumeDzikir(dzikirVolumeEnabled);
  }, [dzikirVolumeEnabled]);

  useEffect(() => {
    syncNativeLockscreenWisdom(wisdomConfig);
  }, [wisdomConfig]);

  useEffect(() => {
    syncNativeAutoGpsPreference(autoGpsEnabled);
  }, [autoGpsEnabled]);

  useEffect(() => {
    const syncKey = `${JSON.stringify(lockscreenWallpaper)}#${customLockscreenPhoto.length}`;
    if (lastWallpaperSyncRef.current === syncKey) return;
    lastWallpaperSyncRef.current = syncKey;
    syncNativeLockscreenWallpaper(lockscreenWallpaper, customLockscreenPhoto);
  }, [customLockscreenPhoto, lockscreenWallpaper]);

  useEffect(() => {
    const key = lockscreenSlideshowPhotos.map((p) => p.length).join(',');
    if (lastSlideshowSyncRef.current === key) return;
    lastSlideshowSyncRef.current = key;
    if (lockscreenSlideshowPhotos.length > 0) {
      syncNativeLockscreenSlideshowPhotos(lockscreenSlideshowPhotos);
    }
  }, [lockscreenSlideshowPhotos]);

  useEffect(() => {
    const refreshStatus = () => {
      const next = getNativeLockscreenWallpaperStatus();
      if (next) setWallpaperStatus(next);
    };
    const onNativeStatus = (ev: Event) => {
      const detail = (ev as CustomEvent<LockscreenWallpaperStatus | undefined>).detail;
      if (detail && typeof detail === 'object') {
        setWallpaperStatus(detail);
      } else {
        refreshStatus();
      }
    };
    refreshStatus();
    window.addEventListener('nativeWallpaperStatus', onNativeStatus as EventListener);
    window.addEventListener('androidAppResumed', refreshStatus);
    return () => {
      window.removeEventListener('nativeWallpaperStatus', onNativeStatus as EventListener);
      window.removeEventListener('androidAppResumed', refreshStatus);
    };
  }, []);

  const currentWisdom = useMemo(
    () => selectWisdomItem(wisdomConfig, minuteKey * 60000).item,
    [minuteKey, wisdomConfig]
  );

  const handleUpdateWisdomConfig = useCallback(
    async (patch: Partial<LockscreenWisdomConfig>) => {
      if (patch.enabled === true && isNativeAndroidApk()) {
        const perm = await requestPushPermission();
        setNotifPerm(perm);
      }
      setWisdomConfig((prev) => {
        const next: LockscreenWisdomConfig = { ...prev, ...patch };
        saveLockscreenWisdomConfig(next);
        return next;
      });
      if (typeof patch.enabled === 'boolean') {
        showToast(
          patch.enabled
            ? 'Ayat & Hadits di Layar Terkunci diaktifkan'
            : 'Tampilan Ayat & Hadits di Layar Terkunci dimatikan'
        );
      } else if (patch.intervalHours) {
        showToast(
          `Kutipan berganti otomatis setiap ${patch.intervalHours >= 24 ? '24 jam' : `${patch.intervalHours} jam`}`
        );
      } else if (patch.filter) {
        showToast(
          patch.filter === 'ayat'
            ? 'Menampilkan khusus Ayat Pilihan Al-Qur’an'
            : patch.filter === 'hadits'
              ? 'Menampilkan khusus Hadits Shahih'
              : 'Menampilkan Ayat Pilihan & Hadits Shahih bergantian'
        );
      } else if (patch.theme) {
        showToast(
          patch.theme === 'emerald'
            ? 'Tema kartu Layar Terkunci: Emerald'
            : patch.theme === 'dark'
              ? 'Tema kartu Layar Terkunci: Gelap'
              : 'Tema kartu Layar Terkunci: Terang'
        );
      }
    },
    [showToast]
  );

  const handleUpdateLockscreenWallpaper = useCallback(
    (patch: Partial<LockscreenWallpaperConfig>) => {
      setLockscreenWallpaper((prev) => {
        const next: LockscreenWallpaperConfig = { ...prev, ...patch };
        saveLockscreenWallpaperConfig(next);
        return next;
      });
      if (typeof patch.enabled === 'boolean') {
        showToast(
          patch.enabled
            ? 'Wallpaper Layar Kunci otomatis diaktifkan'
            : 'Wallpaper Layar Kunci otomatis dimatikan'
        );
      }
    },
    [showToast]
  );

  const handleChangeCustomLockscreenPhoto = useCallback(
    (dataUrl: string) => {
      setCustomLockscreenPhoto(dataUrl);
      const savedOk = saveCustomLockscreenPhoto(dataUrl);
      if (!dataUrl) {
        clearNativeLockscreenWallpaperPhoto();
        showToast('Foto latar wallpaper dikembalikan ke suasana masjid');
      } else if (!savedOk) {
        syncNativeLockscreenWallpaper(lockscreenWallpaper, dataUrl);
        showToast('Foto dipakai langsung di APK (penyimpanan browser penuh)');
      } else {
        showToast('Foto latar wallpaper layar kunci disimpan');
      }
    },
    [lockscreenWallpaper, showToast]
  );

  const handleApplyLockscreenWallpaperNow = useCallback(() => {
    syncNativeLockscreenWallpaper(lockscreenWallpaper, customLockscreenPhoto);
    const ok = applyNativeLockscreenWallpaperNow();
    showToast(
      ok
        ? 'Wallpaper Layar Kunci sedang dipasang & dilindungi dari reset otomatis'
        : 'Gunakan tombol Unduh PNG di browser web'
    );
  }, [customLockscreenPhoto, lockscreenWallpaper, showToast]);

  const handleOpenWallpaperStudio = useCallback(() => {
    setActiveTab('sholat');
    setOpenWallpaperToken((t) => t + 1);
  }, []);

  const handleChangeWidgetDisplayPrefs = useCallback((patch: Partial<WidgetDisplayPrefs>) => {
    setWidgetDisplayPrefs((prev) => {
      const next: WidgetDisplayPrefs = { ...prev, ...patch };
      saveWidgetDisplayPrefs(next);
      return next;
    });
  }, []);

  const handleChangeLockscreenSlideshowPhotos = useCallback(
    (photos: string[]) => {
      const trimmed = photos.slice(0, 5);
      setLockscreenSlideshowPhotos(trimmed);
      const savedOk = saveLockscreenSlideshowPhotos(trimmed);
      if (trimmed.length === 0) {
        clearNativeLockscreenSlideshowPhotos();
        showToast('Foto slideshow layar kunci dihapus');
      } else {
        syncNativeLockscreenSlideshowPhotos(trimmed);
        showToast(
          savedOk
            ? `${trimmed.length} foto slideshow siap diputar`
            : 'Slideshow dikirim langsung ke APK (penyimpanan browser terbatas)'
        );
      }
    },
    [showToast]
  );

  const handleOpenQuickAction = useCallback((action: 'tasbih' | 'dzikir' | 'quran' | 'masjid') => {
    if (action === 'tasbih' || action === 'dzikir') {
      setActiveTab('panduan');
    } else if (action === 'masjid') {
      setActiveTab('kiblat');
    } else {
      setHasOpenedQuran(true);
      setActiveTab('quran');
    }
  }, []);

  const handleCycleWisdom = useCallback(() => {
    setWisdomConfig((prev) => {
      const next: LockscreenWisdomConfig = { ...prev, offset: prev.offset + 1 };
      saveLockscreenWisdomConfig(next);
      return next;
    });
    showToast('Kutipan Ayat/Hadits diperbarui');
  }, [showToast]);

  const handleCopyWisdom = useCallback(async () => {
    const formatted = `${currentWisdom.arabic}\n\n"${currentWisdom.translation}"\n— ${currentWisdom.source}`;
    const ok = await copyTextSafe(formatted);
    showToast(ok ? `${currentWisdom.source} disalin ke papan klip` : 'Gagal menyalin kutipan');
  }, [currentWisdom, showToast]);

  const handleOpenWisdomSurah = useCallback((surahNum: number, ayatNum = 1) => {
    if (surahNum < 1 || surahNum > 114) return;
    setPushDrawerOpen(false);
    setHasOpenedQuran(true);
    setActiveTab('quran');
    setQuranOpenTarget((prev) => ({
      nomor: surahNum,
      ayat: ayatNum > 0 ? ayatNum : 1,
      seq: (prev?.seq ?? 0) + 1,
    }));
  }, []);

  const handleTogglePrayerDone = useCallback((key: WajibPrayerKey) => {
    setDailyIbadah((prev) => {
      const nextDone = !prev.prayersDone[key];
      triggerHaptic(nextDone ? 'success' : 'tap');
      const next: DailyIbadahState = {
        ...prev,
        dateKey: formatDateKey(new Date()),
        prayersDone: { ...prev.prayersDone, [key]: nextDone },
      };
      saveDailyIbadah(next);
      return next;
    });
  }, []);

  const handleToggleSunnahDone = useCallback((key: SunnahIbadahKey) => {
    setDailyIbadah((prev) => {
      const nextDone = !(prev.sunnahDone?.[key] ?? false);
      triggerHaptic(nextDone ? 'toggle' : 'tap');
      const next: DailyIbadahState = {
        ...prev,
        dateKey: formatDateKey(new Date()),
        sunnahDone: {
          dhuha: prev.sunnahDone?.dhuha ?? false,
          tahajud: prev.sunnahDone?.tahajud ?? false,
          rawatib: prev.sunnahDone?.rawatib ?? false,
          sedekah: prev.sunnahDone?.sedekah ?? false,
          [key]: nextDone,
        },
      };
      saveDailyIbadah(next);
      return next;
    });
  }, []);

  const handleDzikirIncrement = useCallback(
    (source: DzikirTriggerSource = 'tasbih') => {
      setDailyIbadah((prev) => {
        const next: DailyIbadahState = {
          ...prev,
          dateKey: formatDateKey(new Date()),
          dzikirToday: prev.dzikirToday + 1,
        };
        saveDailyIbadah(next);
        return next;
      });

      if (source !== 'tap') {
        const target = tasbihTargetRef.current;
        const nextCountRaw = tasbihCountRef.current + 1;
        const reachedTarget = target > 0 && nextCountRaw >= target;

        setTasbihTotal((prevTotal) => {
          const nextTotal = prevTotal + 1;
          localStorage.setItem('tasbihTotal', String(nextTotal));
          return nextTotal;
        });

        if (reachedTarget) {
          tasbihCountRef.current = 0;
          setTasbihCount(0);
          localStorage.setItem('tasbihCount', '0');
          setTasbihRound((r) => {
            const nr = r + 1;
            localStorage.setItem('tasbihRound', String(nr));
            return nr;
          });
        } else {
          tasbihCountRef.current = nextCountRaw;
          setTasbihCount(nextCountRaw);
          localStorage.setItem('tasbihCount', String(nextCountRaw));
        }

        if (vibrateOnRef.current && 'vibrate' in navigator) {
          const isMilestone =
            nextCountRaw === 33 ||
            nextCountRaw === 66 ||
            nextCountRaw === 99 ||
            nextCountRaw === 100;
          navigator.vibrate(
            reachedTarget ? [120, 60, 140] : isMilestone ? [45, 50, 45] : 18
          );
        }
        if (dzikirAudioCueRef.current) {
          playDzikirTick(reachedTarget, tasbihSoundStyleRef.current);
        }

        if (source === 'motion') {
          setLastTriggerLabel('Getaran / Gerak HP');
        } else if (source === 'volume') {
          setLastTriggerLabel('Tombol Volume');
        }
      }
    },
    []
  );

  dzikirHandlerRef.current = handleDzikirIncrement;

  const handleToggleMotionTrigger = useCallback(
    async (val: boolean) => {
      if (!val) {
        setDzikirMotionEnabled(false);
        localStorage.setItem('dzikirMotionEnabled', 'false');
        showToast('Deteksi getaran/gerak HP dimatikan');
        return;
      }
      if (typeof DeviceMotionEvent === 'undefined') {
        showToast('Perangkat/browser tidak mendukung sensor gerak.');
        return;
      }
      const isIOS =
        /iPad|iPhone|iPod/.test(navigator.userAgent) ||
        (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
      const reqPerm = (DeviceMotionEvent as unknown as { requestPermission?: () => Promise<string> })
        .requestPermission;
      if (isIOS && typeof reqPerm === 'function') {
        try {
          const res = await reqPerm();
          if (res !== 'granted') {
            showToast('Izin sensor gerak ditolak oleh perangkat.');
            return;
          }
        } catch {
          showToast('Sensor gerak memerlukan koneksi HTTPS di perangkat iOS.');
          return;
        }
      }
      gravityInitRef.current = false;
      setDzikirMotionEnabled(true);
      localStorage.setItem('dzikirMotionEnabled', 'true');
      showToast('Mode getar/goyang aktif. Goyangkan atau ketuk HP perlahan untuk berdzikir.');
    },
    [showToast]
  );

  const handleToggleVolumeTrigger = useCallback(
    (val: boolean) => {
      setDzikirVolumeEnabled(val);
      localStorage.setItem('dzikirVolumeEnabled', String(val));
      showToast(
        val
          ? 'Tombol Volume (+/-) aktif untuk menambah hitungan dzikir.'
          : 'Pemicu tombol Volume dimatikan.'
      );
    },
    [showToast]
  );

  // Device shake / tap vibration detection for eyes-free dzikir
  useEffect(() => {
    if (!dzikirMotionEnabled) return;

    const thresholds: Record<DzikirSensitivity, number> = {
      high: 6.5,
      medium: 10.5,
      low: 15.5,
    };

    const onDeviceMotion = (e: DeviceMotionEvent) => {
      let mag = 0;
      const acc = e.acceleration;
      if (
        acc &&
        typeof acc.x === 'number' &&
        typeof acc.y === 'number' &&
        typeof acc.z === 'number'
      ) {
        mag = Math.sqrt(acc.x * acc.x + acc.y * acc.y + acc.z * acc.z);
      } else {
        const ag = e.accelerationIncludingGravity;
        if (
          !ag ||
          typeof ag.x !== 'number' ||
          typeof ag.y !== 'number' ||
          typeof ag.z !== 'number'
        ) {
          return;
        }
        if (!gravityInitRef.current) {
          gravityRef.current = { x: ag.x, y: ag.y, z: ag.z };
          gravityInitRef.current = true;
          return;
        }
        const alpha = 0.8;
        gravityRef.current.x = alpha * gravityRef.current.x + (1 - alpha) * ag.x;
        gravityRef.current.y = alpha * gravityRef.current.y + (1 - alpha) * ag.y;
        gravityRef.current.z = alpha * gravityRef.current.z + (1 - alpha) * ag.z;
        const lx = ag.x - gravityRef.current.x;
        const ly = ag.y - gravityRef.current.y;
        const lz = ag.z - gravityRef.current.z;
        mag = Math.sqrt(lx * lx + ly * ly + lz * lz);
      }

      const threshold = thresholds[dzikirSensitivityRef.current];
      const nowMs = Date.now();
      if (mag >= threshold && nowMs - lastMotionTriggerRef.current >= 480) {
        lastMotionTriggerRef.current = nowMs;
        dzikirHandlerRef.current('motion');
      }
    };

    let motionAttached = false;
    const attachMotion = () => {
      if (motionAttached) return;
      motionAttached = true;
      gravityInitRef.current = false;
      window.addEventListener('devicemotion', onDeviceMotion, true);
    };
    const detachMotion = () => {
      if (!motionAttached) return;
      motionAttached = false;
      window.removeEventListener('devicemotion', onDeviceMotion, true);
    };
    const onVisChange = () => {
      if (document.visibilityState === 'hidden') {
        detachMotion();
      } else if (document.visibilityState === 'visible') {
        attachMotion();
      }
    };

    if (document.visibilityState !== 'hidden') {
      attachMotion();
    }
    document.addEventListener('visibilitychange', onVisChange);
    return () => {
      document.removeEventListener('visibilitychange', onVisChange);
      detachMotion();
    };
  }, [dzikirMotionEnabled]);

  // Hardware Volume Up / Volume Down key detection for eyes-free dzikir
  useEffect(() => {
    if (!dzikirVolumeEnabled) return;

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return;
      }
      const isVolumeKey =
        e.key === 'AudioVolumeUp' ||
        e.key === 'AudioVolumeDown' ||
        e.key === 'VolumeUp' ||
        e.key === 'VolumeDown' ||
        e.keyCode === 24 ||
        e.keyCode === 25;
      if (!isVolumeKey) return;

      e.preventDefault();
      const nowMs = Date.now();
      if (nowMs - lastVolumeTriggerRef.current >= 180) {
        lastVolumeTriggerRef.current = nowMs;
        dzikirHandlerRef.current('volume');
      }
    };

    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [dzikirVolumeEnabled]);

  // Keep screen responsive via Wake Lock while hands-free dzikir is active
  useEffect(() => {
    if (!dzikirMotionEnabled && !dzikirVolumeEnabled) return;
    let sentinel: { release: () => Promise<void> } | null = null;
    const wakeLockApi = (
      navigator as unknown as {
        wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> };
      }
    ).wakeLock;

    const acquire = async () => {
      try {
        if (wakeLockApi && document.visibilityState === 'visible') {
          sentinel = await wakeLockApi.request('screen');
        }
      } catch {
        // ignore unsupported/blocked wakeLock
      }
    };

    acquire();
    const onVis = () => {
      if (document.visibilityState === 'visible' && !sentinel) acquire();
    };
    document.addEventListener('visibilitychange', onVis);

    return () => {
      document.removeEventListener('visibilitychange', onVis);
      if (sentinel) {
        sentinel.release().catch(() => {});
      }
    };
  }, [dzikirMotionEnabled, dzikirVolumeEnabled]);

  // Manual search/preset only pauses auto-GPS for the current session so the app won't snap back
  // while checking another city, and automatically resumes real GPS detection on next app open.
  const disableAutoGpsForManualSelection = useCallback(() => {
    sessionManualOverrideRef.current = true;
  }, []);

  const handleUseGps = useCallback(async () => {
    getAudioCtx();
    sessionManualOverrideRef.current = false;
    setAutoGpsEnabled(true);
    autoGpsEnabledRef.current = true;
    localStorage.setItem('autoGpsEnabled', 'true');
    localStorage.setItem('autoGpsExplicitOff', 'false');
    syncNativeAutoGpsPreference(true);
    setGpsLoading(true);
    try {
      const pos = await getAccuratePosition((statusMsg) => {
        setLocationName(statusMsg);
      });
      const { latitude, longitude } = pos.coords;
      setLocationName('Mengidentifikasi kecamatan...');
      lastAutoGpsCheckRef.current = Date.now();
      const resolved = await resolveAndApplyGpsPosition(latitude, longitude);
      showToast(`Lokasi GPS diperbarui: ${resolved.displayName}`);
    } catch (err) {
      const gpsCode = (err as { gpsCode?: string })?.gpsCode;
      setLocationName('Mendeteksi lokasi otomatis berbasis IP...');
      const ipLoc = await detectLocationByIp();
      if (ipLoc) {
        await applyIpLocation(ipLoc);
        showToast(
          gpsCode === 'denied'
            ? `Akses GPS ditolak. Lokasi otomatis IP: ${ipLoc.displayName}`
            : `Sinyal GPS lemah. Lokasi otomatis IP: ${ipLoc.displayName}`
        );
      } else {
        const msg = err instanceof Error ? err.message : 'Gagal mengambil GPS. Pastikan izin lokasi aktif.';
        showToast(msg);
        initLocation();
      }
    } finally {
      setGpsLoading(false);
    }
  }, [applyIpLocation, initLocation, resolveAndApplyGpsPosition, showToast]);

  const handleToggleAutoGps = useCallback(
    (val: boolean) => {
      sessionManualOverrideRef.current = false;
      setAutoGpsEnabled(val);
      autoGpsEnabledRef.current = val;
      localStorage.setItem('autoGpsEnabled', String(val));
      localStorage.setItem('autoGpsExplicitOff', val ? 'false' : 'true');
      syncNativeAutoGpsPreference(val);
      if (val) {
        showToast('GPS Otomatis diaktifkan. Mendeteksi lokasi terkini...');
        void handleUseGps();
      } else {
        showToast('GPS Otomatis dimatikan (mengikuti kota pilihan manual).');
      }
    },
    [handleUseGps, showToast]
  );

  const handleToggleAlarms = useCallback(async (val: boolean) => {
    if (val) {
      getAudioCtx();
      const perm = await requestPushPermission();
      setNotifPerm(perm);
      if (perm === 'denied') {
        showToast('Izin notifikasi browser diblokir. Tetap aktif dengan suara in-app.');
      } else {
        showToast('Pengingat waktu sholat & push aktif');
      }
    }
    setAlarmsEnabled(val);
    localStorage.setItem('alarmsEnabled', String(val));
  }, [showToast]);

  const handleChangeExtraReminders = useCallback(
    async (patch: Partial<ExtraReminderSettings>) => {
      setExtraReminders((prev) => {
        const next = { ...prev, ...patch };
        try {
          localStorage.setItem('extraRemindersConfig', JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
      showToast('Pengingat sunnah tambahan diperbarui');
      if (Object.values(patch).some(Boolean)) {
        const perm = await requestPushPermission();
        setNotifPerm(perm);
      }
    },
    [showToast]
  );

  const handleTriggerInstantPush = useCallback(async (preset: 'adzan' | 'fasting' | 'kajian') => {
    const perm = await requestPushPermission();
    setNotifPerm(perm);
    if (preset === 'adzan') {
      const liveNext = computeNextPrayer(timings, new Date());
      await pushAndRecord(
        `Pembaruan Sholat (${locationName})`,
        liveNext
          ? `Berikutnya: ${liveNext.label} pukul ${liveNext.timeStr} (${liveNext.countdown}).`
          : 'Jadwal sholat hari ini telah diperbarui.',
        'adzan'
      );
    } else if (preset === 'fasting') {
      const msg =
        derived.tmrFast.length > 0
          ? `Besok jadwal: ${derived.tmrFast.map((f) => f.label).join(' & ')}. Siapkan niat malam ini.`
          : derived.todayFast.length > 0
            ? `Hari ini: ${derived.todayFast.map((f) => f.label).join(' & ')}.`
            : 'Cek jadwal puasa Senin-Kamis & Ayyamul Bidh di menu Kalender.';
      await pushAndRecord('Pengingat Puasa Sunnah', msg, 'puasa');
    } else {
      await pushAndRecord(
        'Siaran Kajian & Makkah Live',
        'Siaran langsung Masjidil Haram & Masjid Nabawi tersedia di menu Kajian.',
        'kajian'
      );
    }
    playGentleChime();
    showToast('Notifikasi push instan dikirim');
  }, [derived.tmrFast, derived.todayFast, locationName, pushAndRecord, showToast, timings]);

  const handlePlayTvChannel = useCallback((ch: TvChannel, serverIdx: number) => {
    setQuranStopSignal((s) => s + 1);
    stopWebAdzan();
    setActiveTvId(ch.id);
    if (serverIdx < ch.hls.length) {
      const suffix = ch.hls.length > 1 ? ` · Server ${serverIdx + 1}/${ch.hls.length}` : '';
      setActiveStream({
        type: 'hls',
        url: ch.hls[serverIdx],
        title: `${ch.name}${suffix}`,
        liveBadge: true,
        channelObj: ch,
        serverIdx,
      });
    } else if (ch.ytId) {
      setActiveStream({
        type: 'yt',
        ytId: ch.ytId,
        title: `${ch.name} · YouTube Live`,
        liveBadge: true,
        channelObj: ch,
        serverIdx,
      });
    }
    showToast(`Memutar ${ch.name}`);
  }, [showToast, stopWebAdzan]);

  const handlePlayCustomUrl = useCallback((title: string, url: string) => {
    const parsed = parseYouTubeOrStreamUrl(url);
    if (!parsed) {
      showToast('Tautan tidak valid.');
      return;
    }
    setQuranStopSignal((s) => s + 1);
    stopWebAdzan();
    setActiveTvId(null);
    if (parsed.kind === 'yt') {
      setActiveStream({
        type: 'yt',
        ytId: parsed.vid,
        listId: parsed.listId,
        title: title || 'Kajian YouTube',
        liveBadge: false,
        channelObj: { id: 'custom', name: title, cat: 'global', badge: 'YouTube', sub: '', hls: [], watchUrl: parsed.watchUrl },
      });
    } else {
      setActiveStream({
        type: 'hls',
        url: parsed.url,
        title: title || 'Stream Kajian',
        liveBadge: false,
        channelObj: { id: 'custom', name: title, cat: 'global', badge: 'Stream', sub: '', hls: [parsed.url], watchUrl: parsed.watchUrl },
        serverIdx: 0,
      });
    }
  }, [showToast, stopWebAdzan]);

  const handleSyncHomeWidget = useCallback(() => {
    const weekly = getWeeklyIbadahStats(dailyIbadah);
    syncNativeAndroidSchedule({
      locationName,
      timezoneLabel: regionTimezoneLabel,
      hijriText: derived.hijriSummaryText,
      hijriOffset,
      weatherText: weatherWidgetText,
      lat: coords.lat,
      lon: coords.lon,
      alarmsEnabled,
      preAdzanMinutes,
      webSoundMode,
      adzanVolume,
      widgetTheme,
      widgetOpacity: widgetDisplayPrefs.opacity,
      widgetFontScale: widgetDisplayPrefs.fontScale,
      widgetShowWeather: widgetDisplayPrefs.showWeather,
      widgetShowPasaran: widgetDisplayPrefs.showPasaran,
      widgetHighContrast: Boolean(widgetDisplayPrefs.highContrast),
      regionalLanguage: widgetDisplayPrefs.regionalLanguage || 'id',
      familyCity,
      familyCities,
      iqamahOffsets,
      prayersDoneToday: dailyIbadah.prayersDone,
      qiblaBearing,
      qiblaDistanceKm,
      isSafar,
      lastSurahNum: lastSurahInfo.nomor,
      lastSurahName: lastSurahInfo.namaLatin,
      extraReminders,
      prayerSoundOverrides,
      timings,
      monthlyDays: activeLocKey ? getMonthlyScheduleDaysMap(activeLocKey) : null,
      streakDays: weekly.streakDays,
      weeklyDaysDone: weekly.days.map((d) => ({
        label: d.shortLabel,
        count: d.wajibCount,
        isToday: d.isToday,
      })),
      dzikirToday: dailyIbadah.dzikirToday,
      tasbihCount,
      tasbihTarget,
      tasbihPhrase,
    });
    const synced = refreshNativeAndroidWidget();
    showToast(
      synced
        ? 'Widget layar depan Android disinkronkan (jam, tanggal, tema, jadwal & cuaca)'
        : 'Pratinjau & tema widget disinkronkan dengan jam, jadwal & cuaca terbaru'
    );
  }, [
    activeLocKey,
    adzanVolume,
    alarmsEnabled,
    coords.lat,
    coords.lon,
    dailyIbadah,
    derived.hijriSummaryText,
    extraReminders,
    familyCities,
    familyCity,
    hijriOffset,
    iqamahOffsets,
    isSafar,
    lastSurahInfo.namaLatin,
    lastSurahInfo.nomor,
    locationName,
    prayerSoundOverrides,
    preAdzanMinutes,
    qiblaBearing,
    qiblaDistanceKm,
    regionTimezoneLabel,
    showToast,
    tasbihCount,
    tasbihPhrase,
    tasbihTarget,
    timings,
    weatherWidgetText,
    webSoundMode,
    widgetDisplayPrefs.fontScale,
    widgetDisplayPrefs.highContrast,
    widgetDisplayPrefs.opacity,
    widgetDisplayPrefs.regionalLanguage,
    widgetDisplayPrefs.showPasaran,
    widgetDisplayPrefs.showWeather,
    widgetTheme,
  ]);

  const handleChangeFamilyCity = useCallback(
    (next: FamilyCityConfig) => {
      const updated = [next, ...familyCities.filter((c) => c.name !== next.name)].slice(0, 3);
      setFamilyCities(updated);
      saveFamilyCities(updated);
      saveFamilyCityConfig(next);
      showToast(`Kota keluarga diatur ke ${next.name} (${next.timezoneLabel})`);
    },
    [familyCities, showToast]
  );

  const handleChangeFamilyCities = useCallback(
    (next: FamilyCityConfig[]) => {
      const safe = next.slice(0, 3);
      setFamilyCities(safe);
      saveFamilyCities(safe);
      showToast(`Daftar kota keluarga diperbarui (${safe.length}/3 kota)`);
    },
    [showToast]
  );

  const handleChangeIqamahOffsets = useCallback(
    (patch: Partial<IqamahOffsets>) => {
      setIqamahOffsets((prev) => {
        const next: IqamahOffsets = { ...prev, ...patch };
        saveIqamahOffsets(next);
        return next;
      });
    },
    []
  );

  const handleChangeAutoBackupConfig = useCallback((patch: Partial<AutoBackupConfig>) => {
    setAutoBackupConfig((prev) => {
      const next: AutoBackupConfig = { ...prev, ...patch };
      saveAutoBackupConfig(next);
      return next;
    });
  }, []);

  const handleRunAutoBackupNow = useCallback(() => {
    const json = buildAppBackupJson();
    const updatedSnaps = saveAutoBackupSnapshot(json);
    setAutoBackupSnapshots(updatedSnaps);
    const nextCfg: AutoBackupConfig = { ...autoBackupConfig, lastAutoBackupAt: Date.now() };
    setAutoBackupConfig(nextCfg);
    saveAutoBackupConfig(nextCfg);
    markBackupExported();
    setDaysSinceBackup(0);
    showToast('Snapshot cadangan lokal berhasil disimpan.');
  }, [autoBackupConfig, showToast]);

  const handleRestoreAutoBackupSnapshot = useCallback(
    (snap: AutoBackupSnapshot) => {
      try {
        const res = restoreAppBackupJson(snap.json);
        showToast(`${res.restoredKeys} data dipulihkan. Muat ulang halaman untuk menerapkan semua perubahan.`);
      } catch {
        showToast('Gagal memulihkan snapshot cadangan.');
      }
    },
    [showToast]
  );

  const handleChangeWidgetTheme = useCallback(
    (theme: WidgetThemeMode) => {
      setWidgetTheme(theme);
      localStorage.setItem('widgetTheme', theme);
      const weekly = getWeeklyIbadahStats(dailyIbadah);
      syncNativeAndroidSchedule({
        locationName,
        timezoneLabel: regionTimezoneLabel,
        hijriText: derived.hijriSummaryText,
        hijriOffset,
        weatherText: weatherWidgetText,
        lat: coords.lat,
        lon: coords.lon,
        alarmsEnabled,
        preAdzanMinutes,
        webSoundMode,
        adzanVolume,
        widgetTheme: theme,
        widgetOpacity: widgetDisplayPrefs.opacity,
        widgetFontScale: widgetDisplayPrefs.fontScale,
        widgetShowWeather: widgetDisplayPrefs.showWeather,
        widgetShowPasaran: widgetDisplayPrefs.showPasaran,
        widgetHighContrast: Boolean(widgetDisplayPrefs.highContrast),
        regionalLanguage: widgetDisplayPrefs.regionalLanguage || 'id',
        familyCity,
        familyCities,
        iqamahOffsets,
        prayersDoneToday: dailyIbadah.prayersDone,
        qiblaBearing,
        qiblaDistanceKm,
        isSafar,
        lastSurahNum: lastSurahInfo.nomor,
        lastSurahName: lastSurahInfo.namaLatin,
        extraReminders,
        prayerSoundOverrides,
        timings,
        monthlyDays: activeLocKey ? getMonthlyScheduleDaysMap(activeLocKey) : null,
        streakDays: weekly.streakDays,
        weeklyDaysDone: weekly.days.map((d) => ({
          label: d.shortLabel,
          count: d.wajibCount,
          isToday: d.isToday,
        })),
        dzikirToday: dailyIbadah.dzikirToday,
        tasbihCount,
        tasbihTarget,
        tasbihPhrase,
      });
      refreshNativeAndroidWidget();
    },
    [
      activeLocKey,
      adzanVolume,
      alarmsEnabled,
      coords.lat,
      coords.lon,
      dailyIbadah,
      derived.hijriSummaryText,
      extraReminders,
      familyCities,
      familyCity,
      hijriOffset,
      iqamahOffsets,
      isSafar,
      lastSurahInfo.namaLatin,
      lastSurahInfo.nomor,
      locationName,
      prayerSoundOverrides,
      preAdzanMinutes,
      qiblaBearing,
      qiblaDistanceKm,
      regionTimezoneLabel,
      tasbihCount,
      tasbihPhrase,
      tasbihTarget,
      timings,
      weatherWidgetText,
      webSoundMode,
      widgetDisplayPrefs.fontScale,
      widgetDisplayPrefs.highContrast,
      widgetDisplayPrefs.opacity,
      widgetDisplayPrefs.regionalLanguage,
      widgetDisplayPrefs.showPasaran,
      widgetDisplayPrefs.showWeather,
    ]
  );

  const handleOpenPushCenter = useCallback(() => setPushDrawerOpen(true), []);
  const handleChangeSoundMode = useCallback((m: 'adzan_file' | 'chime' | 'silent') => {
    setWebSoundMode(m);
    localStorage.setItem('webSoundMode', m);
  }, []);
  const handleChangePrayerSoundOverride = useCallback(
    (prayer: WajibPrayerKey, choice: PrayerSoundChoice) => {
      setPrayerSoundOverrides((prev) => {
        const next: PrayerSoundOverrides = { ...prev };
        if (choice === 'default') delete next[prayer];
        else next[prayer] = choice;
        try {
          localStorage.setItem('prayerSoundOverrides', JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
      const lbl = PRAYER_LABELS.find((p) => p.key === prayer)?.label || prayer;
      showToast(`Audio khusus ${lbl} diperbarui`);
    },
    [showToast]
  );
  const handleSaveCurrentCity = useCallback(() => {
    let savedLoc: SavedLocation | null = null;
    try {
      const raw = localStorage.getItem('savedLocation');
      if (raw) savedLoc = JSON.parse(raw) as SavedLocation;
    } catch {
      savedLoc = null;
    }
    const cleanName = locationName.replace(/\s*\((Offline|Cache)\)$/i, '').trim() || 'Lokasi Tersimpan';
    const locObj: SavedLocation = savedLoc || {
      mode: 'coords',
      lat: coords.lat,
      lon: coords.lon,
      name: cleanName,
      isApprox: coords.isApprox,
    };
    const id =
      locObj.mode === 'kemenag' && locObj.cityId
        ? `k:${locObj.cityId}`
        : `c:${(locObj.lat ?? coords.lat).toFixed(3)},${(locObj.lon ?? coords.lon).toFixed(3)}`;
    setFavoriteCities((prev) => {
      const next: FavoriteCityPreset[] = [
        { id, label: cleanName, location: locObj },
        ...prev.filter((item) => item.id !== id),
      ].slice(0, 8);
      saveFavoriteCities(next);
      return next;
    });
    showToast(`"${cleanName}" disimpan ke kota favorit`);
  }, [coords.isApprox, coords.lat, coords.lon, locationName, showToast]);

  const handleSelectFavoriteCity = useCallback(
    (city: FavoriteCityPreset) => {
      disableAutoGpsForManualSelection();
      const loc = city.location;
      if (loc.mode === 'kemenag' && loc.cityId) {
        loadByKemenagCity(loc.cityId, loc.name || city.label, loc.lat, loc.lon);
      } else if (loc.lat != null && loc.lon != null) {
        loadByCoords(loc.lat, loc.lon, loc.name || city.label, true);
      }
      showToast(`Lokasi beralih ke ${city.label} (Mode Manual)`);
    },
    [disableAutoGpsForManualSelection, loadByCoords, loadByKemenagCity, showToast]
  );

  const handleRemoveFavoriteCity = useCallback(
    (id: string) => {
      setFavoriteCities((prev) => {
        const next = prev.filter((c) => c.id !== id);
        saveFavoriteCities(next);
        return next;
      });
      showToast('Kota favorit dihapus');
    },
    [showToast]
  );

  const handleChangeQadha = useCallback((next: QadhaPuasaTracker) => {
    setQadhaTracker(next);
    saveQadhaPuasa(next);
  }, []);

  const handleChangeQadhaPuasaDelta = useCallback(
    (delta: number, isCompleted = false) => {
      setQadhaTracker((prev) => {
        const nextRemaining = Math.max(0, prev.remaining + delta);
        const nextCompleted = isCompleted ? prev.completed + 1 : prev.completed;
        const next: QadhaPuasaTracker = {
          remaining: nextRemaining,
          completed: nextCompleted,
          updatedAt: Date.now(),
        };
        saveQadhaPuasa(next);
        return next;
      });
    },
    []
  );

  const handleChangeQadhaSholat = useCallback((prayer: WajibPrayerKey, delta: number) => {
    setQadhaSholat((prev) => {
      const next: QadhaSholatCounts = {
        ...prev,
        [prayer]: Math.max(0, (prev[prayer] || 0) + delta),
      };
      saveQadhaSholat(next);
      return next;
    });
  }, []);

  const handleToggleRawatibSlot = useCallback((slotId: string) => {
    const todayKey = formatDateKey(new Date());
    setRawatib((prev) => {
      const baseSlots = prev.dateKey === todayKey ? prev.slotsDone : {};
      const next: RawatibDailyState = {
        dateKey: todayKey,
        slotsDone: { ...baseSlots, [slotId]: !baseSlots[slotId] },
      };
      saveRawatibState(next);
      const rakaatDone =
        (next.slotsDone.q_subuh ? 2 : 0) +
        (next.slotsDone.q_dzuhur ? 4 : 0) +
        (next.slotsDone.b_dzuhur ? 2 : 0) +
        (next.slotsDone.b_maghrib ? 2 : 0) +
        (next.slotsDone.b_isya ? 2 : 0);
      setDailyIbadah((dPrev) => {
        const nextDone = rakaatDone >= 12;
        if (dPrev.sunnahDone.rawatib === nextDone) return dPrev;
        const dNext: DailyIbadahState = {
          ...dPrev,
          dateKey: todayKey,
          sunnahDone: { ...dPrev.sunnahDone, rawatib: nextDone },
        };
        saveDailyIbadah(dNext);
        return dNext;
      });
      return next;
    });
  }, []);

  const handleUpdateNightRoutine = useCallback((next: NightRoutineState) => {
    const todayKey = formatDateKey(new Date());
    const normalized: NightRoutineState = { ...next, dateKey: todayKey };
    setNightRoutine(normalized);
    saveNightRoutine(normalized);
  }, []);

  const handleEnableTahajudReminder = useCallback(() => {
    void handleChangeExtraReminders({ tahajudReminder: true });
    showToast('Pengingat Sepertiga Malam (Tahajud) diaktifkan');
  }, [handleChangeExtraReminders, showToast]);

  const handleToggleSeniorMode = useCallback(
    (enabled: boolean) => {
      setSeniorMode(enabled);
      if (enabled) {
        setSimpleHomeMode(true);
        localStorage.setItem('simpleHomeMode', 'true');
        setAppFontScale('xlarge');
        showToast('Mode Ramah Lansia aktif: teks sangat besar, tombol lebar & tampilan ringkas');
      } else {
        setAppFontScale('normal');
        showToast('Mode Ramah Lansia dimatikan');
      }
    },
    [showToast]
  );

  const handleSetDomicileCurrent = useCallback(() => {
    const cleanName = locationName.replace(/\s*\((Offline|Cache)\)$/i, '').trim() || 'Kota Domisili';
    const next: HomeDomicileLocation = {
      name: cleanName,
      lat: coords.lat,
      lon: coords.lon,
      updatedAt: Date.now(),
    };
    setDomicile(next);
    saveHomeDomicile(next);
    showToast(`Kota domisili disimpan: ${cleanName}`);
  }, [coords.lat, coords.lon, locationName, showToast]);

  const handleClearDomicile = useCallback(() => {
    setDomicile(null);
    setSafarPreview(false);
    saveHomeDomicile(null);
    showToast('Kota domisili dihapus');
  }, [showToast]);

  const handleToggleFridayItem = useCallback((id: string) => {
    const todayKey = formatDateKey(new Date());
    setFridayChecklist((prev) => {
      const baseIds = prev.dateKey === todayKey ? prev.doneIds : [];
      const exists = baseIds.includes(id);
      const next: FridayChecklistState = {
        dateKey: todayKey,
        doneIds: exists ? baseIds.filter((x) => x !== id) : [...baseIds, id],
      };
      saveFridayChecklist(next);
      return next;
    });
  }, []);

  const handleUpdateSedekahAmanah = useCallback((next: SedekahAmanahStore) => {
    setSedekahAmanah(next);
    saveSedekahAmanah(next);
  }, []);

  const handleChangeAdzanVolume = useCallback((vol: number) => {
    const clamped = Math.min(1, Math.max(0.1, Number(vol.toFixed(2))));
    setAdzanVolume(clamped);
    localStorage.setItem('adzanVolume', String(clamped));
    if (adzanAudioRef.current) {
      adzanAudioRef.current.volume = clamped;
    }
  }, []);
  const handleSelectPreset = useCallback(
    (value: string, kemenagQuery: string, label: string) => {
      disableAutoGpsForManualSelection();
      void loadPreset(value, kemenagQuery, label);
      showToast(`Lokasi sementara: ${label}. GPS Auto aktif lagi saat dibuka ulang.`);
    },
    [disableAutoGpsForManualSelection, loadPreset, showToast]
  );
  const handleSelectKemenagCity = useCallback(
    (id: string, name: string) => {
      disableAutoGpsForManualSelection();
      loadByKemenagCity(id, name, null, null);
      showToast(`Lokasi sementara: ${name}. GPS Auto aktif lagi saat dibuka ulang.`);
    },
    [disableAutoGpsForManualSelection, loadByKemenagCity, showToast]
  );
  const handleSelectCoords = useCallback(
    (lat: number, lon: number, name: string) => {
      disableAutoGpsForManualSelection();
      loadByCoords(lat, lon, name, true);
      showToast(`Lokasi sementara: ${name}. GPS Auto aktif lagi saat dibuka ulang.`);
    },
    [disableAutoGpsForManualSelection, loadByCoords, showToast]
  );

  const handlePickAdzanFile = useCallback(
    async (file: File, slot: AdzanSlotTarget = 'regular') => {
      const isSubuh = slot === 'subuh';
      const prevLabel = isSubuh ? subuhFileLabel : adzanFileLabel;
      if (isSubuh) setSubuhFileLabel(`Memproses: ${file.name}...`);
      else setAdzanFileLabel(`Memproses: ${file.name}...`);

      try {
        const { buffer, mimeType } = await saveCustomAdzanFile(file, slot);
        if (isNativeAndroidApk() && buffer.byteLength <= 12 * 1024 * 1024) {
          const alreadyNative = isSubuh ? hasNativeSubuhAdzanAudio() : hasNativeAdzanAudio();
          if (!alreadyNative) {
            const dataUrl = await new Promise<string>((res) => {
              const reader = new FileReader();
              reader.onload = () => res(String(reader.result || ''));
              reader.onerror = () => res('');
              reader.readAsDataURL(new Blob([buffer], { type: mimeType }));
            });
            if (dataUrl) {
              if (isSubuh) saveNativeSubuhAdzanBase64(file.name, dataUrl);
              else saveNativeAdzanBase64(file.name, dataUrl);
            }
          }
        }

        const blobUrl = URL.createObjectURL(new Blob([buffer], { type: mimeType }));
        if (isSubuh) {
          if (customSubuhBlobRef.current) URL.revokeObjectURL(customSubuhBlobRef.current);
          customSubuhBlobRef.current = blobUrl;
          localStorage.setItem('customSubuhAdzanFileName', file.name);
          setSubuhFileLabel(`Tersimpan: ${file.name}`);
          setHasCustomSubuh(true);
          showToast(`Adzan Subuh "${file.name}" tersimpan.`);
        } else {
          if (customAdzanBlobRef.current) URL.revokeObjectURL(customAdzanBlobRef.current);
          customAdzanBlobRef.current = blobUrl;
          if (adzanAudioRef.current) {
            adzanAudioRef.current.src = blobUrl;
            adzanAudioRef.current.load();
          }
          localStorage.setItem('customAdzanFileName', file.name);
          setAdzanFileLabel(`Tersimpan: ${file.name}`);
          setHasCustomAdzan(true);
          showToast(`"${file.name}" tersimpan. Klik Tes Adzan untuk mencoba.`);
        }
      } catch {
        if (isNativeAndroidApk() && (isSubuh ? hasNativeSubuhAdzanAudio() : hasNativeAdzanAudio())) {
          const nativeName = (isSubuh ? getNativeSubuhAdzanName() : getNativeAdzanAudioName()) || file.name;
          if (isSubuh) {
            localStorage.setItem('customSubuhAdzanFileName', nativeName);
            setSubuhFileLabel(`Tersimpan: ${nativeName}`);
            setHasCustomSubuh(true);
            showToast(`Adzan Subuh "${nativeName}" tersimpan di APK.`);
          } else {
            localStorage.setItem('customAdzanFileName', nativeName);
            setAdzanFileLabel(`Tersimpan: ${nativeName}`);
            setHasCustomAdzan(true);
            showToast(`"${nativeName}" tersimpan di APK. Klik Tes Adzan untuk mencoba.`);
          }
        } else {
          if (isSubuh) setSubuhFileLabel(prevLabel);
          else setAdzanFileLabel(prevLabel);
          showToast('Gagal membaca file audio. Pilih file MP3/M4A/WAV dari memori HP.');
        }
      }
    },
    [adzanFileLabel, showToast, subuhFileLabel]
  );

  const handleClearAdzanFile = useCallback(
    async (slot: AdzanSlotTarget = 'regular') => {
      if (slot === 'subuh') {
        clearNativeSubuhAdzanAudio();
        await clearSavedAdzanFile('subuh');
        if (customSubuhBlobRef.current) {
          URL.revokeObjectURL(customSubuhBlobRef.current);
          customSubuhBlobRef.current = null;
        }
        localStorage.removeItem('customSubuhAdzanFileName');
        setSubuhFileLabel('Default (Ikut Adzan Utama)');
        setHasCustomSubuh(false);
        showToast('Audio Adzan Subuh dikembalikan ke default');
        return;
      }

      clearNativeAdzanAudio();
      await clearSavedAdzanFile('regular');
      if (customAdzanBlobRef.current) {
        URL.revokeObjectURL(customAdzanBlobRef.current);
        customAdzanBlobRef.current = null;
      }
      localStorage.removeItem('customAdzanDataUrl');
      localStorage.removeItem('customAdzanFileName');
      if (adzanAudioRef.current) {
        adzanAudioRef.current.removeAttribute('src');
        adzanAudioRef.current.load();
      }
      setAdzanFileLabel('Belum dipilih (Nada Lembut)');
      setHasCustomAdzan(false);
      showToast('Audio adzan utama dikembalikan ke nada lembut');
    },
    [showToast]
  );

  const handleExportBackup = useCallback(() => {
    try {
      const json = buildAppBackupJson();
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `muslim-companion-backup-${formatDateKey(new Date())}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      markBackupExported();
      setDaysSinceBackup(0);
      setBackupReminderDismissed(true);
      showToast('Cadangan data berhasil diunduh (.json)');
    } catch {
      showToast('Gagal membuat file cadangan.');
    }
  }, [showToast]);

  const handleChangePrayerTimeOffset = useCallback(
    (prayer: PrayerKey, delta: number) => {
      setPrayerTimeOffsets((prev) => {
        const cur = Number(prev[prayer] || 0);
        const nextVal = Math.max(-5, Math.min(5, cur + delta));
        const next = { ...prev, [prayer]: nextVal };
        if (nextVal === 0) delete next[prayer];
        try {
          localStorage.setItem('prayerTimeOffsets', JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
    },
    []
  );

  const handleResetPrayerTimeOffsets = useCallback(() => {
    setPrayerTimeOffsets({});
    try {
      localStorage.removeItem('prayerTimeOffsets');
    } catch {
      // ignore
    }
    showToast('Koreksi waktu sholat direset ke 0 menit');
  }, [showToast]);

  const handleCopySyncCode = useCallback(async () => {
    try {
      const code = buildCompactSyncCode();
      const ok = await copyTextSafe(code);
      if (ok) {
        markBackupExported();
        setDaysSinceBackup(0);
        showToast('Kode Sinkron disalin ke clipboard');
      } else {
        showToast('Gagal menyalin Kode Sinkron');
      }
    } catch {
      showToast('Gagal membuat Kode Sinkron.');
    }
  }, [showToast]);

  const handleRestoreSyncText = useCallback(
    (rawText: string) => {
      try {
        const { restoredKeys } = restoreAppBackupJson(rawText);
        markBackupExported();
        showToast(`Memulihkan ${restoredKeys} data ibadah & pengaturan...`);
        window.setTimeout(() => {
          window.location.reload();
        }, 650);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Kode sinkron atau JSON tidak valid.';
        showToast(msg);
      }
    },
    [showToast]
  );

  const handleImportBackup = useCallback(
    async (file: File) => {
      try {
        const text = await file.text();
        const { restoredKeys } = restoreAppBackupJson(text);
        markBackupExported();
        showToast(`Memulihkan ${restoredKeys} data ibadah & pengaturan...`);
        window.setTimeout(() => {
          window.location.reload();
        }, 650);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'File cadangan tidak valid.';
        showToast(msg);
      }
    },
    [showToast]
  );

  const handleTestSound = useCallback(async () => {
    getAudioCtx();
    const perm = await requestPushPermission();
    setNotifPerm(perm);
    const willPlayNative =
      isNativeAndroidApk() && webSoundMode === 'adzan_file' && hasNativeAdzanAudio();
    if (webSoundMode === 'adzan_file') await playWebAdzan('Tes', true, false);
    else if (webSoundMode === 'chime') playGentleChime(adzanVolume);
    if (willPlayNative) {
      const entry: PushNotificationEntry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        title: 'Tes Adzan',
        body: `Memutar suara Adzan (${getNativeAdzanAudioName() || 'MP3'})`,
        category: 'adzan',
        timestamp: Date.now(),
        read: false,
      };
      setPushHistory((prev) => {
        const next = [entry, ...prev].slice(0, 30);
        savePushHistory(next);
        return next;
      });
    } else {
      await pushAndRecord(
        'Tes Pengingat Sholat',
        'Pengingat waktu sholat & push instan aktif.',
        'system'
      );
    }
  }, [adzanVolume, playWebAdzan, pushAndRecord, webSoundMode]);

  const navItems: Array<{ id: TabId; label: string; icon: React.ReactNode }> = useMemo(() => [
    { id: 'sholat', label: 'Sholat', icon: <Watch className="w-5 h-5" /> },
    { id: 'quran', label: "Al-Qur'an", icon: <BookOpen className="w-5 h-5" /> },
    { id: 'kalender', label: 'Kalender', icon: <CalendarDays className="w-5 h-5" /> },
    { id: 'panduan', label: 'Panduan', icon: <HandHeart className="w-5 h-5" /> },
    { id: 'kiblat', label: 'Kiblat', icon: <Compass className="w-5 h-5" /> },
    { id: 'kajian', label: 'Kajian', icon: <Tv className="w-5 h-5" /> },
  ], []);

  return (
    <MotionConfig reducedMotion="user">
    <div className="min-h-screen bg-slate-100 dark:bg-[#090f1d] text-slate-900 dark:text-slate-100 transition-colors">
      <audio ref={adzanAudioRef} preload="none" onEnded={() => setAdzanPlayingLabel(null)} />

      {/* Desktop Left Navigation Rail */}
      <aside className="hidden lg:flex fixed top-0 left-0 bottom-0 w-60 bg-white dark:bg-slate-950 border-r border-slate-200 dark:border-slate-800/80 flex-col p-4 z-30">
        <div className="px-2 py-2.5 mb-4 flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-600 to-teal-800 flex items-center justify-center text-white shrink-0 shadow-xs">
            <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
              <path d="M14.5 4.2a7.8 7.8 0 1 0 5.3 12.6A6.5 6.5 0 0 1 14.5 4.2Z" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M17.5 6.5v2M16.5 7.5h2" strokeLinecap="round" />
            </svg>
          </div>
          <div className="min-w-0">
            <div className="text-sm font-extrabold tracking-tight text-slate-900 dark:text-white truncate">
              Muslim Companion
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">Sahabat Ibadah Harian</div>
          </div>
        </div>

        <nav className="flex-1 space-y-1">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  triggerHaptic('tab', appHapticsEnabled);
                  setActiveTab(item.id);
                }}
                onPointerEnter={() => prefetchTab(item.id)}
                onFocus={() => prefetchTab(item.id)}
                className={`relative w-full min-h-[44px] px-3.5 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-3 active:scale-[0.98] transition-all duration-150 whitespace-nowrap ${
                  active
                    ? 'text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="desktopTabIndicator"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    className="accent-btn absolute inset-0 rounded-xl -z-0"
                    aria-hidden="true"
                  />
                )}
                <span className="relative z-10 flex items-center gap-3">
                  {item.icon}
                  <span>{item.label}</span>
                </span>
              </button>
            );
          })}
        </nav>

        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2">
          <button
            type="button"
            onClick={() => setPushDrawerOpen(true)}
            className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-900 hover:bg-slate-200/70 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-semibold flex items-center justify-between transition-colors"
          >
            <span className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              Notifikasi Push
            </span>
            {unreadNotifs > 0 && (
              <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                {unreadNotifs}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setFamilyModalOpen(true)}
            className="w-full min-h-[42px] px-2.5 py-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-900 text-left flex items-center gap-2.5 transition-colors"
          >
            <img
              src="/assets/aistudio/file_00000000d7ac8207b61bf6532464a421_e96ed9d6.png"
              alt="Keluarga Fajrul Mubarok"
              className="w-7 h-7 rounded-lg object-cover object-top shrink-0 border border-slate-200 dark:border-slate-700"
            />
            <div className="min-w-0">
              <div className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
                Fajrul Mubarok
              </div>
              <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                Pembuat Aplikasi
              </div>
            </div>
          </button>
        </div>
      </aside>

      {/* Main Content Canvas */}
      <div className="lg:pl-60 pb-28 lg:pb-12">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 space-y-3.5 sm:space-y-4">
          {/* Compact Sticky Top Bar (< 8% mobile viewport height) */}
          <div className="sticky top-0 z-20 -mx-3 sm:-mx-6 px-3 sm:px-6 py-2 sm:py-2.5 bg-slate-100/95 dark:bg-[#090f1d]/95 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800/80 transition-colors">
            <header className="flex items-center justify-between gap-2.5">
              <div className="min-w-0">
                <div className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 leading-tight truncate">
                  Assalamu&apos;alaikum Warahmatullah
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setNameDraft(userName);
                    setNameModalOpen(true);
                  }}
                  className="flex items-center gap-1.5 text-sm sm:text-base font-bold text-slate-900 dark:text-white hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors min-h-[32px]"
                >
                  <span className="truncate max-w-[205px] sm:max-w-sm">{userName}</span>
                  <Pencil className="w-3.5 h-3.5 opacity-60 shrink-0" />
                </button>
              </div>

              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                <HeaderAdzanCountdown
                  timings={timings}
                  activeTab={activeTab}
                  onJumpToSholat={() => {
                    triggerHaptic('tab', appHapticsEnabled);
                    setActiveTab('sholat');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                />
                <button
                  type="button"
                  onClick={() => setGlobalSearchOpen(true)}
                  aria-label="Cari surat, doa, atau lokasi"
                  title="Pencarian cepat (Surat, Doa, Kecamatan/Kota)"
                  className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:border-emerald-500/50 transition-colors"
                >
                  <Search className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={handleOpenPushCenter}
                  aria-label="Notifikasi Push"
                  className="relative min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:border-emerald-500/50 transition-colors"
                >
                  <Bell className="w-5 h-5" />
                  {unreadNotifs > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-emerald-600 text-white text-[10px] font-bold tabular-nums flex items-center justify-center">
                      {unreadNotifs > 9 ? '9+' : unreadNotifs}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('tap', appHapticsEnabled);
                    const nextMode: 'auto' | 'light' | 'dark' =
                      themeMode === 'auto' ? 'light' : themeMode === 'light' ? 'dark' : 'auto';
                    setThemeMode(nextMode);
                    if (nextMode === 'auto') {
                      showToast(
                        timings?.Sunrise && timings?.Maghrib
                          ? `Tema Ikut Matahari (Terang ${timings.Sunrise} – Maghrib ${timings.Maghrib})`
                          : 'Tema Ikut Matahari (Otomatis siang/malam) aktif'
                      );
                    } else if (nextMode === 'light') {
                      showToast('Tema Terang (Manual)');
                    } else {
                      showToast('Tema Gelap (Manual)');
                    }
                  }}
                  aria-label={`Ganti Tema (${themeMode === 'auto' ? 'Ikut Matahari' : themeMode === 'light' ? 'Terang' : 'Gelap'})`}
                  title={
                    themeMode === 'auto'
                      ? 'Tema Otomatis: Mengikuti matahari (Terang saat Terbit – Gelap saat Maghrib). Ketuk untuk ubah.'
                      : themeMode === 'light'
                        ? 'Tema Terang Manual. Ketuk untuk Gelap.'
                        : 'Tema Gelap Manual. Ketuk untuk Ikut Matahari.'
                  }
                  className="min-h-[42px] min-w-[42px] sm:px-2.5 flex items-center justify-center gap-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:border-emerald-500/50 transition-colors"
                >
                  {resolvedTheme === 'dark' ? (
                    <Moon className="w-4 h-4 text-amber-300 shrink-0" />
                  ) : (
                    <Sun className="w-4 h-4 text-amber-500 shrink-0" />
                  )}
                  <span className="hidden sm:inline text-[11px] font-bold whitespace-nowrap">
                    {themeMode === 'auto' ? 'Auto' : themeMode === 'light' ? 'Terang' : 'Gelap'}
                  </span>
                </button>
              </div>
            </header>
          </div>

          {/* Focal Hero Clock, Hijri & Live Weather Summary (Scoped to Sholat dashboard tab) */}
          {activeTab === 'sholat' && (
            <>
              <HeroClockBanner
                timings={timings}
                hijriOffset={hijriOffset}
                regionTimezoneLabel={regionTimezoneLabel}
                weather={weather}
                weatherLoading={weatherLoading}
                onRefreshWeather={handleRefreshWeather}
                onOpenBedsideClock={() => setBedsideClockOpen(true)}
              />
              <ContextualWorshipCard
                timings={timings}
                nextPrayer={derived.nextPrayer}
                weather={weather}
                hijriOffset={hijriOffset}
                dailyWajibDone={Object.values(dailyIbadah.prayersDone).filter(Boolean).length}
                onOpenSurah={handleOpenWisdomSurah}
                onOpenPanduan={() => setActiveTab('panduan')}
              />
              {daysSinceBackup !== null && daysSinceBackup >= 30 && !backupReminderDismissed && (
                <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800/60 text-xs text-sky-900 dark:text-sky-200">
                  <span>
                    Cadangan terakhir Anda <strong>{daysSinceBackup} hari lalu</strong>. Simpan cadangan bulanan agar riwayat ibadah tetap aman.
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={handleExportBackup}
                      className="min-h-[34px] px-3 rounded-lg bg-sky-600 hover:bg-sky-700 text-white font-semibold"
                    >
                      Ekspor Sekarang
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setBackupReminderDismissed(true);
                        try {
                          sessionStorage.setItem('backupReminderDismissed', '1');
                        } catch {
                          // ignore
                        }
                      }}
                      className="min-h-[34px] px-2.5 rounded-lg bg-white dark:bg-slate-900 border border-sky-300 dark:border-sky-800 font-semibold"
                    >
                      Nanti
                    </button>
                  </div>
                </div>
              )}
            </>
          )}

          {/* Fasting Reminder Strip */}
          {activeTab === 'sholat' && ((derived.todayFast.length > 0 && !derived.afterMaghrib) || derived.tmrFast.length > 0) && (
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-xs font-semibold text-amber-800 dark:text-amber-300">
              <span>
                {derived.todayFast.length > 0 && !derived.afterMaghrib
                  ? `Hari ini: ${derived.todayFast.map((f) => f.label).join(' & ')}`
                  : `Besok: ${derived.tmrFast.map((f) => f.label).join(' & ')}`}
              </span>
              <button
                type="button"
                onClick={() => setActiveTab('kalender')}
                className="min-h-[36px] px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 text-xs font-semibold text-amber-800 dark:text-amber-300"
              >
                Lihat Kalender
              </button>
            </div>
          )}

          {/* Persistent Video Player (Docked on Kajian tab, Mini-Player elsewhere) */}
          <PersistentVideoPlayer
            stream={activeStream}
            isMini={activeTab !== 'kajian'}
            onExpandToKajian={() => setActiveTab('kajian')}
            onClose={() => {
              setActiveStream(null);
              setActiveTvId(null);
            }}
            onSwitchServer={() => {
              const ch = activeStream?.channelObj;
              if (!ch) return;
              const total = ch.hls.length + (ch.ytId ? 1 : 0);
              if (total <= 1) {
                showToast('Hanya tersedia 1 server untuk saluran ini');
                return;
              }
              const nextIdx = ((activeStream.serverIdx ?? 0) + 1) % total;
              handlePlayTvChannel(ch, nextIdx);
            }}
            onFallbackNextServer={(channelId, nextIdx) => {
              const ch = allTvChannels.find((c) => c.id === channelId);
              if (ch) handlePlayTvChannel(ch, nextIdx);
            }}
            onMarkDead={(channelId) => {
              setDeadTvIds((prev) => {
                const next = new Set(prev);
                next.add(channelId);
                localStorage.setItem('deadTvIds', JSON.stringify([...next]));
                return next;
              });
            }}
            onClearDead={(channelId) => {
              setDeadTvIds((prev) => {
                if (!prev.has(channelId)) return prev;
                const next = new Set(prev);
                next.delete(channelId);
                localStorage.setItem('deadTvIds', JSON.stringify([...next]));
                return next;
              });
            }}
          />

          {/* Active Tab Content with Smooth Fade-In Transition */}
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          >
          <TabErrorBoundary sectionName={`tab ${activeTab}`}>
          {activeTab === 'sholat' && (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 sm:gap-5 items-stretch">
              {!simpleHomeMode && (
                <div className="xl:col-span-5">
                  <Suspense fallback={<PanelSkeleton rows={4} />}>
                    <RealtimeWidgetHub
                    locationName={locationName}
                    regionTimezoneLabel={regionTimezoneLabel}
                    hijriOffset={hijriOffset}
                    timings={timings}
                    dailyIbadah={dailyIbadah}
                    qiblaBearing={qiblaBearing}
                    handsFreeDzikirActive={dzikirMotionEnabled || dzikirVolumeEnabled}
                    weather={weather}
                    weatherLoading={weatherLoading}
                    widgetTheme={widgetTheme}
                    onChangeWidgetTheme={handleChangeWidgetTheme}
                    onRefreshWeather={handleRefreshWeather}
                    onTogglePrayerDone={handleTogglePrayerDone}
                    onToggleSunnahDone={handleToggleSunnahDone}
                    qadhaTracker={qadhaTracker}
                    onChangeQadha={handleChangeQadha}
                    onOpenPushCenter={handleOpenPushCenter}
                    onSyncHomeWidget={handleSyncHomeWidget}
                    wisdomConfig={wisdomConfig}
                    currentWisdom={currentWisdom}
                    onCycleWisdom={handleCycleWisdom}
                    onCopyWisdom={handleCopyWisdom}
                    onOpenWisdomSurah={handleOpenWisdomSurah}
                    lockscreenWallpaper={lockscreenWallpaper}
                    customLockscreenPhoto={customLockscreenPhoto}
                    wallpaperStatus={wallpaperStatus}
                    onUpdateLockscreenWallpaper={handleUpdateLockscreenWallpaper}
                    onChangeCustomLockscreenPhoto={handleChangeCustomLockscreenPhoto}
                    onApplyLockscreenWallpaperNow={handleApplyLockscreenWallpaperNow}
                    openWallpaperToken={openWallpaperToken}
                    widgetDisplayPrefs={widgetDisplayPrefs}
                    onChangeWidgetDisplayPrefs={handleChangeWidgetDisplayPrefs}
                    qiblaDistanceKm={qiblaDistanceKm}
                    isSafar={isSafar}
                    lastSurahName={lastSurahInfo.namaLatin}
                    lockscreenSlideshowPhotos={lockscreenSlideshowPhotos}
                    onChangeLockscreenSlideshowPhotos={handleChangeLockscreenSlideshowPhotos}
                    onUpdateWisdomConfig={handleUpdateWisdomConfig}
                    onOpenQuickAction={handleOpenQuickAction}
                    familyCity={familyCity}
                    onChangeFamilyCity={handleChangeFamilyCity}
                    familyCities={familyCities}
                    onChangeFamilyCities={handleChangeFamilyCities}
                    iqamahOffsets={iqamahOffsets}
                    onOpenPrayerFocus={() => setPrayerFocusOpen(true)}
                    onOpenMosqueDisplay={() => setMosqueDisplayOpen(true)}
                    qadhaSholat={qadhaSholat}
                    />
                  </Suspense>
                </div>
              )}

              <div className={simpleHomeMode ? 'xl:col-span-12' : 'xl:col-span-7'}>
                <SholatPanel
                  locationName={locationName}
                  lat={coords.lat}
                  lon={coords.lon}
                  regionTimezoneLabel={regionTimezoneLabel}
                  gpsLoading={gpsLoading}
                  autoGpsEnabled={autoGpsEnabled}
                  onToggleAutoGps={handleToggleAutoGps}
                  sourceNote={sourceNote}
                  timings={timings}
                  monthlyScheduleDays={monthlyScheduleDays}
                  nextPrayerKey={derived.nextPrayer?.key ?? null}
                  nextPrayerRemainingSec={derived.nextPrayer?.remainingSeconds}
                  selectedPresetValue={selectedPresetValue}
                  favoriteCities={favoriteCities}
                  onSaveCurrentCity={handleSaveCurrentCity}
                  onSelectFavoriteCity={handleSelectFavoriteCity}
                  onRemoveFavoriteCity={handleRemoveFavoriteCity}
                  alarmsEnabled={alarmsEnabled}
                  webSoundMode={webSoundMode}
                  prayerSoundOverrides={prayerSoundOverrides}
                  onChangePrayerSoundOverride={handleChangePrayerSoundOverride}
                  adzanVolume={adzanVolume}
                  adzanFileLabel={adzanFileLabel}
                  hasCustomAdzan={hasCustomAdzan}
                  subuhFileLabel={subuhFileLabel}
                  hasCustomSubuh={hasCustomSubuh}
                  adzanPlayingLabel={adzanPlayingLabel}
                  appFontScale={appFontScale}
                  onChangeFontScale={setAppFontScale}
                  appAccentTheme={appAccentTheme}
                  onChangeAccentTheme={setAppAccentTheme}
                  prayerTimeOffsets={prayerTimeOffsets}
                  onChangePrayerTimeOffset={handleChangePrayerTimeOffset}
                  onResetPrayerTimeOffsets={handleResetPrayerTimeOffsets}
                  simpleHomeMode={simpleHomeMode}
                  onToggleSimpleHomeMode={(val) => {
                    setSimpleHomeMode(val);
                    localStorage.setItem('simpleHomeMode', String(val));
                    showToast(val ? 'Mode Sederhana diaktifkan' : 'Tampilan lengkap dikembalikan');
                  }}
                  seniorMode={seniorMode}
                  onToggleSeniorMode={handleToggleSeniorMode}
                  dimOledMode={dimOledMode}
                  onToggleDimOledMode={(val) => {
                    setDimOledMode(val);
                    if (val && themeMode !== 'dark') {
                      setThemeMode('dark');
                    }
                    showToast(val ? 'Mode Dim OLED aktif (hitam pekat)' : 'Mode Dim OLED dimatikan');
                  }}
                  appHapticsEnabled={appHapticsEnabled}
                  onToggleAppHaptics={(val) => {
                    setAppHapticsEnabled(val);
                    localStorage.setItem('appHapticsEnabled', String(val));
                    if (val) triggerHaptic('success', true);
                    showToast(val ? 'Umpan balik getar aktif' : 'Umpan balik getar dimatikan');
                  }}
                  onSelectPreset={handleSelectPreset}
                  onUseGps={handleUseGps}
                  onSelectKemenagCity={handleSelectKemenagCity}
                  onSelectCoords={handleSelectCoords}
                  onToggleAlarms={handleToggleAlarms}
                  onChangeSoundMode={handleChangeSoundMode}
                  onChangeAdzanVolume={handleChangeAdzanVolume}
                  onPickAdzanFile={handlePickAdzanFile}
                  onClearAdzanFile={handleClearAdzanFile}
                  onTestSound={handleTestSound}
                  onStopAdzan={stopWebAdzan}
                  onExportBackup={handleExportBackup}
                  onImportBackup={handleImportBackup}
                  daysSinceBackup={daysSinceBackup}
                  onCopySyncCode={handleCopySyncCode}
                  onRestoreSyncText={handleRestoreSyncText}
                  domicile={domicile}
                  onSetDomicileCurrent={handleSetDomicileCurrent}
                  onClearDomicile={handleClearDomicile}
                  safarPreview={safarPreview}
                  onToggleSafarPreview={setSafarPreview}
                  weather={weather}
                  isFastingDay={derived.todayFast.length > 0 && !derived.afterMaghrib}
                  fridayChecklist={fridayChecklist}
                  onToggleFridayItem={handleToggleFridayItem}
                  onOpenSurahFromSholat={handleOpenWisdomSurah}
                  qadhaSholat={qadhaSholat}
                  onChangeQadhaSholat={handleChangeQadhaSholat}
                  qadhaPuasa={qadhaTracker}
                  onChangeQadhaPuasa={handleChangeQadhaPuasaDelta}
                  rawatib={rawatib}
                  onToggleRawatibSlot={handleToggleRawatibSlot}
                  nightRoutine={nightRoutine}
                  onUpdateNightRoutine={handleUpdateNightRoutine}
                  tahajudReminderEnabled={extraReminders.tahajudReminder}
                  onEnableTahajudReminder={handleEnableTahajudReminder}
                  onToast={showToast}
                />
              </div>
            </div>
          )}

          {(activeTab === 'quran' || hasOpenedQuran) && (
            <div className={activeTab === 'quran' ? 'block' : 'hidden'}>
              <Suspense fallback={<PanelSkeleton rows={5} />}>
                <QuranPanel
                  quranReadToday={dailyIbadah.quranReadToday}
                  onBeforePlayAudio={() => {
                    stopWebAdzan();
                    setActiveStream(null);
                    setActiveTvId(null);
                  }}
                  onAyahBookmarked={() => {
                    setDailyIbadah((prev) => {
                      const next = {
                        ...prev,
                        dateKey: formatDateKey(new Date()),
                        quranReadToday: prev.quranReadToday + 1,
                      };
                      saveDailyIbadah(next);
                      return next;
                    });
                  }}
                  onToast={showToast}
                  stopSignal={quranStopSignal}
                  openTarget={quranOpenTarget}
                />
              </Suspense>
            </div>
          )}

          {activeTab === 'kalender' && (
            <Suspense fallback={<PanelSkeleton rows={4} />}>
              <KalenderPanel
                hijriOffset={hijriOffset}
                onChangeHijriOffset={(v) => {
                  setHijriOffset(v);
                  localStorage.setItem('hijriOffset', String(v));
                }}
                dailyIbadah={dailyIbadah}
              />
            </Suspense>
          )}

          {activeTab === 'panduan' && (
            <Suspense fallback={<PanelSkeleton rows={4} />}>
              <PanduanPanel
              hijriOffset={hijriOffset}
              lat={coords.lat}
              lon={coords.lon}
              locationName={locationName}
              tasbihCount={tasbihCount}
              tasbihRound={tasbihRound}
              tasbihTotal={tasbihTotal}
              tasbihTarget={tasbihTarget}
              tasbihPhrase={tasbihPhrase}
              vibrateOn={vibrateOn}
              dzikirMotionEnabled={dzikirMotionEnabled}
              dzikirVolumeEnabled={dzikirVolumeEnabled}
              dzikirAudioCue={dzikirAudioCue}
              tasbihSoundStyle={tasbihSoundStyle}
              dzikirSensitivity={dzikirSensitivity}
              lastTriggerLabel={lastTriggerLabel}
              onDzikirIncrement={handleDzikirIncrement}
              onChangeTasbihTarget={(v) => {
                setTasbihTarget(v);
                setTasbihCount(0);
                setTasbihRound(1);
                localStorage.setItem('tasbihTarget', String(v));
                localStorage.setItem('tasbihCount', '0');
                localStorage.setItem('tasbihRound', '1');
              }}
              onChangeTasbihPhrase={(phrase) => {
                setTasbihPhrase(phrase);
                localStorage.setItem('tasbihPhrase', phrase);
              }}
              onResetTasbihRound={() => {
                setTasbihCount(0);
                setTasbihRound(1);
                localStorage.setItem('tasbihCount', '0');
                localStorage.setItem('tasbihRound', '1');
              }}
              onResetTasbihTotal={() => {
                setTasbihCount(0);
                setTasbihRound(1);
                setTasbihTotal(0);
                localStorage.setItem('tasbihCount', '0');
                localStorage.setItem('tasbihRound', '1');
                localStorage.setItem('tasbihTotal', '0');
              }}
              onToggleVibrate={(val) => {
                setVibrateOn(val);
                localStorage.setItem('tasbihVibrate', String(val));
              }}
              onToggleMotionTrigger={handleToggleMotionTrigger}
              onToggleVolumeTrigger={handleToggleVolumeTrigger}
              onToggleAudioCue={(val) => {
                if (val) getAudioCtx();
                setDzikirAudioCue(val);
                localStorage.setItem('dzikirAudioCue', String(val));
              }}
              onChangeTasbihSoundStyle={(style) => {
                getAudioCtx();
                setTasbihSoundStyle(style);
                localStorage.setItem('tasbihSoundStyle', style);
              }}
              onChangeSensitivity={(val) => {
                setDzikirSensitivity(val);
                localStorage.setItem('dzikirSensitivity', val);
              }}
              onOpenSurah={handleOpenWisdomSurah}
              sedekahAmanah={sedekahAmanah}
              onUpdateSedekahAmanah={handleUpdateSedekahAmanah}
              qadhaSholat={qadhaSholat}
              onChangeQadhaSholat={handleChangeQadhaSholat}
              qadhaPuasa={qadhaTracker}
              onChangeQadhaPuasa={handleChangeQadhaPuasaDelta}
              rawatib={rawatib}
              onToggleRawatibSlot={handleToggleRawatibSlot}
              nightRoutine={nightRoutine}
              onUpdateNightRoutine={handleUpdateNightRoutine}
              tahajudReminderEnabled={extraReminders.tahajudReminder}
              onEnableTahajudReminder={handleEnableTahajudReminder}
              onToast={showToast}
              />
            </Suspense>
          )}

          {activeTab === 'kiblat' && (
            <Suspense fallback={<PanelSkeleton rows={3} />}>
              <KiblatPanel
                locationName={locationName}
                lat={coords.lat}
                lon={coords.lon}
                isApprox={coords.isApprox}
                qiblaBearing={qiblaBearing}
                qiblaDistanceKm={qiblaDistanceKm}
                gpsLoading={gpsLoading}
                onUseGps={handleUseGps}
                onToast={showToast}
              />
            </Suspense>
          )}

          {activeTab === 'kajian' && (
            <Suspense fallback={<PanelSkeleton rows={4} />}>
              <KajianPanel
                activeTvId={activeTvId}
                deadTvIds={deadTvIds}
                onPlayChannel={handlePlayTvChannel}
                onPlayCustomUrl={(title, url) => handlePlayCustomUrl(title, url)}
                onChannelsLoaded={setAllTvChannels}
                onToast={showToast}
              />
            </Suspense>
          )}
          </TabErrorBoundary>
          </motion.div>

          {/* Subtle Creator & App Footer (especially useful on mobile since top bar is kept minimal) */}
          <footer className="pt-1 pb-2 flex items-center justify-center lg:hidden">
            <button
              type="button"
              onClick={() => setFamilyModalOpen(true)}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs text-slate-500 dark:text-slate-400 hover:text-emerald-700 dark:hover:text-emerald-300 transition-colors"
            >
              <img
                src="/assets/aistudio/file_00000000d7ac8207b61bf6532464a421_e96ed9d6.png"
                alt="Keluarga Fajrul Mubarok"
                className="w-5 h-5 rounded-md object-cover object-top shrink-0"
              />
              <span>Muslim Companion · Dibuat oleh Fajrul Mubarok</span>
            </button>
          </footer>
        </div>
      </div>

      {/* Mobile Bottom Navigation Bar (Compact Thumb Zone with Safe Area) */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 px-1.5 pt-1 pb-[max(0.375rem,env(safe-area-inset-bottom))]">
        <div className="grid grid-cols-6 gap-0.5 max-w-xl mx-auto">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <motion.button
                key={item.id}
                whileTap={{ scale: 0.92 }}
                type="button"
                onClick={() => {
                  triggerHaptic('tab', appHapticsEnabled);
                  setActiveTab(item.id);
                }}
                onPointerEnter={() => prefetchTab(item.id)}
                onFocus={() => prefetchTab(item.id)}
                className={`relative min-h-[46px] px-1 py-1 rounded-xl flex flex-col items-center justify-center gap-0.5 transition-colors duration-150 ${
                  active
                    ? 'accent-text accent-soft-surface font-bold'
                    : 'text-slate-500 dark:text-slate-400 font-medium hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="mobileTabIndicator"
                    transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                    className="accent-bar absolute top-0.5 w-5 h-0.5 rounded-full"
                  />
                )}
                <motion.span
                  animate={{ y: active ? -1 : 0, scale: active ? 1.05 : 1 }}
                  transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                  className="inline-flex"
                >
                  {item.icon}
                </motion.span>
                <span className="text-[10px] leading-tight truncate max-w-full whitespace-nowrap">
                  {item.label}
                </span>
              </motion.button>
            );
          })}
        </div>
      </nav>

      {/* Push Notification Center Drawer (Lazy-loaded when opened) */}
      {pushDrawerOpen && (
        <Suspense fallback={null}>
          <PushNotificationDrawer
            open={pushDrawerOpen}
        onClose={() => setPushDrawerOpen(false)}
        permissionState={notifPerm}
        alarmsEnabled={alarmsEnabled}
        preAdzanMinutes={preAdzanMinutes}
        history={pushHistory}
        wisdomConfig={wisdomConfig}
        currentWisdom={currentWisdom}
        onUpdateWisdomConfig={handleUpdateWisdomConfig}
        onCycleWisdom={handleCycleWisdom}
        onCopyWisdom={handleCopyWisdom}
        onOpenWisdomSurah={handleOpenWisdomSurah}
        lockscreenWallpaper={lockscreenWallpaper}
        onUpdateLockscreenWallpaper={handleUpdateLockscreenWallpaper}
        onOpenWallpaperStudio={handleOpenWallpaperStudio}
        onRequestPermission={async () => {
          const p = await requestPushPermission();
          setNotifPerm(p);
          showToast(p === 'granted' ? 'Izin push diaktifkan' : 'Izin notifikasi tidak diberikan');
        }}
        onToggleAlarms={handleToggleAlarms}
        onChangePreAdzan={(mins) => {
          setPreAdzanMinutes(mins);
          localStorage.setItem('preAdzanMinutes', String(mins));
          showToast(mins > 0 ? `Pengingat ${mins} menit sebelum sholat aktif` : 'Pengingat pra-adzan dimatikan');
        }}
        extraReminders={extraReminders}
        onChangeExtraReminders={handleChangeExtraReminders}
        onTriggerInstantPush={handleTriggerInstantPush}
        onMarkAllRead={() => {
          setPushHistory((prev) => {
            const next = prev.map((x) => ({ ...x, read: true }));
            savePushHistory(next);
            return next;
          });
        }}
        onClearHistory={() => {
          setPushHistory([]);
          savePushHistory([]);
        }}
        iqamahOffsets={iqamahOffsets}
        onChangeIqamahOffsets={handleChangeIqamahOffsets}
        autoBackupConfig={autoBackupConfig}
        onChangeAutoBackupConfig={handleChangeAutoBackupConfig}
        autoBackupSnapshots={autoBackupSnapshots}
        onRestoreAutoBackupSnapshot={handleRestoreAutoBackupSnapshot}
        onRunAutoBackupNow={handleRunAutoBackupNow}
        daysSinceLastBackup={daysSinceBackup}
        diagnosticsSummaryText={[
          `Lokasi: ${locationName} (${coords.lat ?? '-'}, ${coords.lon ?? '-'})`,
          `Zona Waktu: ${regionTimezoneLabel}`,
          `Auto GPS: ${autoGpsEnabled ? 'Aktif' : 'Nonaktif'}`,
          `Kota Keluarga: ${familyCities.map((c) => c.name).join(', ') || '-'}`,
          `Mode Safar: ${isSafar ? 'Ya' : 'Tidak'}`,
          `Status Wallpaper: ${wallpaperStatus ? `${wallpaperStatus.status} (${wallpaperStatus.error || 'ok'})` : 'Belum disinkron'}`,
        ].join('\n')}
          />
        </Suspense>
      )}

      {/* Unified Global Search Modal (Lazy-loaded when opened) */}
      {globalSearchOpen && (
        <Suspense fallback={null}>
          <GlobalSearchModal
            open={globalSearchOpen}
            onClose={() => setGlobalSearchOpen(false)}
            onOpenSurah={handleOpenWisdomSurah}
            onOpenPanduan={() => setActiveTab('panduan')}
            onSelectKemenagCity={handleSelectKemenagCity}
            onSelectCoords={handleSelectCoords}
          />
        </Suspense>
      )}

      {/* In-App Edit Name Modal */}
      {nameModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">Ubah Nama Sapaan</h2>
              <button
                type="button"
                onClick={() => setNameModalOpen(false)}
                aria-label="Tutup dialog"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="text"
              value={nameDraft}
              onChange={(e) => setNameDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && nameDraft.trim()) {
                  setUserName(nameDraft.trim());
                  localStorage.setItem('userName', nameDraft.trim());
                  setNameModalOpen(false);
                  showToast('Nama sapaan diperbarui');
                }
              }}
              placeholder="Masukkan nama Anda"
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setNameModalOpen(false)}
                className="min-h-[40px] px-4 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  if (nameDraft.trim()) {
                    setUserName(nameDraft.trim());
                    localStorage.setItem('userName', nameDraft.trim());
                    setNameModalOpen(false);
                    showToast('Nama sapaan diperbarui');
                  }
                }}
                className="min-h-[40px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
              >
                Simpan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Family & Creator Modal */}
      {familyModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setFamilyModalOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
              <div>
                <div className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                  Pembuat Aplikasi
                </div>
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  Fajrul Mubarok &amp; Keluarga
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setFamilyModalOpen(false)}
                aria-label="Tutup"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 space-y-3">
              <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 aspect-square bg-slate-100 dark:bg-slate-950">
                <img
                  src="/assets/aistudio/file_00000000d7ac8207b61bf6532464a421_e96ed9d6.png"
                  alt="Foto Keluarga Fajrul Mubarok"
                  className="w-full h-full object-cover object-top"
                />
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed text-center">
                Dibuat dengan sepenuh hati oleh <strong className="text-slate-900 dark:text-slate-100">Fajrul Mubarok</strong>. Semoga menjadi amal jariyah dan sahabat ibadah sehari-hari bagi keluarga serta kaum Muslimin.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      {toastMsg && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-slate-800 text-white border border-emerald-500/60 text-xs font-semibold shadow-xl max-w-[90vw] text-center"
        >
          {toastMsg}
        </div>
      )}
      {bedsideClockOpen && (
        <Suspense fallback={null}>
          <BedsideClockModal
            open={bedsideClockOpen}
            onClose={() => setBedsideClockOpen(false)}
            timings={timings}
            nextPrayer={derived.nextPrayer}
            hijriOffset={hijriOffset}
            regionTimezoneLabel={regionTimezoneLabel}
            locationName={locationName}
            currentWisdom={currentWisdom}
          />
        </Suspense>
      )}
      {prayerFocusOpen && (
        <Suspense fallback={null}>
          <PrayerFocusModal
            open={prayerFocusOpen}
            onClose={() => setPrayerFocusOpen(false)}
            prayerKey={derived.nextPrayer?.key || null}
            prayerLabel={derived.nextPrayer?.label}
            onMarkPrayerDone={(key) => {
              if (!dailyIbadah.prayersDone[key]) handleTogglePrayerDone(key);
            }}
          />
        </Suspense>
      )}
      {mosqueDisplayOpen && (
        <Suspense fallback={null}>
          <MosqueDisplayModal
            open={mosqueDisplayOpen}
            onClose={() => setMosqueDisplayOpen(false)}
            locationName={locationName}
            timezoneLabel={regionTimezoneLabel}
            timings={timings}
            nextPrayer={derived.nextPrayer}
            iqamahOffsets={iqamahOffsets}
            hijriDateText={derived.hijriSummaryText.split(' · ')[0] || derived.hijriSummaryText}
            gregorianDateText={new Date().toLocaleDateString('id-ID', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            })}
            pasaranText={derived.hijriSummaryText.split(' · ')[1] || ''}
          />
        </Suspense>
      )}
    </div>
    </MotionConfig>
  );
}
