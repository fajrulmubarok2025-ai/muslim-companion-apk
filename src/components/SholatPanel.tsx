import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';

const GoogleDriveBackupCard = lazy(() =>
  import('./GoogleDriveBackupCard').then((m) => ({ default: m.GoogleDriveBackupCard }))
);
import {
  Bell,
  BookOpen,
  CalendarDays,
  Check,
  ChevronDown,
  Compass,
  Copy,
  Download,
  ExternalLink,
  FolderOpen,
  Loader2,
  LocateFixed,
  Luggage,
  MapPin,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Star,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type {
  AdzanSlotTarget,
  AppAccentTheme,
  AppFontScale,
  FavoriteCityPreset,
  FridayChecklistState,
  HomeDomicileLocation,
  NightRoutineState,
  PrayerKey,
  PrayerSoundChoice,
  PrayerSoundOverrides,
  PrayerTimeOffsets,
  PrayerTimings,
  QadhaPuasaTracker,
  QadhaSholatCounts,
  RawatibDailyState,
  WajibPrayerKey,
} from '../types/app';
import { computeGeoDistanceKm, searchIndonesiaLocations } from '../utils/indonesiaLocation';
import {
  copyTextSafe,
  getNativeAppVersionInfo,
  getNativeBgLocationDiagnostics,
  hasNativeBackgroundLocationPermission,
  isNativeAndroidApk,
  openAndroidBatterySettings,
  openExternalUrlSafe,
  openNativeLocationSettings,
  requestNativeBackgroundLocationPermission,
  setNativeAdzanPickTarget,
  speakArabicOrIndo,
  triggerNativeBgLocationSyncNow,
  type BgLocationDiagnostics,
} from '../utils/notifications';
import { PRAYER_LABELS as SHARED_PRAYER_LABELS } from '../utils/prayerClock';
import type { WeatherInfo } from '../utils/weather';
import { CONTEXTUAL_DOAS, FRIDAY_SUNNAH_ITEMS, SAFAR_FIQH_SUMMARY } from '../data/hajjUmrahGuides';
import { IbadahRoutineHub } from './IbadahRoutineHub';
import { MasjidLanggananSection } from './MasjidLanggananSection';

export const PRESET_CITIES = [
  { value: '-2.6833,111.6167', kemenag: 'kotawaringin barat', label: 'Kab. Kotawaringin Barat (Pangkalan Bun)' },
  { value: '-6.2088,106.8456', kemenag: 'kota jakarta', label: 'Kota Jakarta' },
  { value: '5.5483,95.3238', kemenag: 'kota banda aceh', label: 'Kota Banda Aceh' },
  { value: '3.5952,98.6722', kemenag: 'kota medan', label: 'Kota Medan' },
  { value: '-2.9761,104.7754', kemenag: 'kota palembang', label: 'Kota Palembang' },
  { value: '-6.9175,107.6191', kemenag: 'kota bandung', label: 'Kota Bandung' },
  { value: '-7.7956,110.3695', kemenag: 'kota yogyakarta', label: 'Kota Yogyakarta' },
  { value: '-7.2575,112.7521', kemenag: 'kota surabaya', label: 'Kota Surabaya' },
  { value: '-8.6705,115.2126', kemenag: 'kota denpasar', label: 'Kota Denpasar' },
  { value: '-1.2379,116.8529', kemenag: 'kota balikpapan', label: 'Kota Balikpapan' },
  { value: '-5.1477,119.4327', kemenag: 'kota makassar', label: 'Kota Makassar' },
  { value: '1.4748,124.8421', kemenag: 'kota manado', label: 'Kota Manado' },
  { value: '-10.1772,123.6070', kemenag: 'kota kupang', label: 'Kota Kupang' },
  { value: '-3.6954,128.1814', kemenag: 'kota ambon', label: 'Kota Ambon' },
  { value: '-2.5337,140.7181', kemenag: 'kota jayapura', label: 'Kota Jayapura' },
];

export const PRAYER_LABELS: Array<{ key: PrayerKey; label: string }> = SHARED_PRAYER_LABELS;

interface SearchResultItem {
  kind: 'kemenag' | 'coords';
  id?: string;
  name: string;
  subtitle: string;
  lat?: number;
  lon?: number;
}

interface SholatPanelProps {
  locationName: string;
  lat?: number;
  lon?: number;
  regionTimezoneLabel?: string;
  gpsLoading?: boolean;
  autoGpsEnabled?: boolean;
  onToggleAutoGps?: (val: boolean) => void;
  sourceNote: string;
  timings: PrayerTimings | null;
  monthlyScheduleDays?: Array<{ dateKey: string; timings: PrayerTimings }>;
  nextPrayerKey?: PrayerKey | null;
  nextPrayerRemainingSec?: number;
  selectedPresetValue: string;
  favoriteCities?: FavoriteCityPreset[];
  onSaveCurrentCity?: () => void;
  onSelectFavoriteCity?: (city: FavoriteCityPreset) => void;
  onRemoveFavoriteCity?: (id: string) => void;
  alarmsEnabled: boolean;
  webSoundMode: 'adzan_file' | 'chime' | 'silent';
  prayerSoundOverrides: PrayerSoundOverrides;
  onChangePrayerSoundOverride: (prayer: WajibPrayerKey, choice: PrayerSoundChoice) => void;
  adzanVolume: number;
  adzanFileLabel: string;
  hasCustomAdzan: boolean;
  subuhFileLabel: string;
  hasCustomSubuh: boolean;
  adzanPlayingLabel: string | null;
  appFontScale: AppFontScale;
  onChangeFontScale: (scale: AppFontScale) => void;
  appAccentTheme: AppAccentTheme;
  onChangeAccentTheme: (theme: AppAccentTheme) => void;
  prayerTimeOffsets?: PrayerTimeOffsets;
  onChangePrayerTimeOffset?: (prayer: PrayerKey, delta: number) => void;
  onResetPrayerTimeOffsets?: () => void;
  simpleHomeMode: boolean;
  onToggleSimpleHomeMode: (val: boolean) => void;
  seniorMode?: boolean;
  onToggleSeniorMode?: (val: boolean) => void;
  dimOledMode?: boolean;
  onToggleDimOledMode?: (val: boolean) => void;
  appHapticsEnabled?: boolean;
  onToggleAppHaptics?: (val: boolean) => void;
  onSelectPreset: (value: string, kemenagQuery: string, label: string) => void;
  onUseGps: () => void;
  onSelectKemenagCity: (cityId: string, name: string) => void;
  onSelectCoords: (lat: number, lon: number, name: string) => void;
  onToggleAlarms: (val: boolean) => void;
  onChangeSoundMode: (mode: 'adzan_file' | 'chime' | 'silent') => void;
  onChangeAdzanVolume: (vol: number) => void;
  onPickAdzanFile: (file: File, slot: AdzanSlotTarget) => void;
  onClearAdzanFile: (slot: AdzanSlotTarget) => void;
  onTestSound: () => void;
  onStopAdzan: () => void;
  onExportBackup: () => void;
  onImportBackup: (file: File) => void;
  daysSinceBackup?: number | null;
  onCopySyncCode?: () => void;
  onRestoreSyncText?: (rawText: string) => void;
  domicile?: HomeDomicileLocation | null;
  onSetDomicileCurrent?: () => void;
  onClearDomicile?: () => void;
  safarPreview?: boolean;
  onToggleSafarPreview?: (val: boolean) => void;
  weather?: WeatherInfo | null;
  isFastingDay?: boolean;
  fridayChecklist?: FridayChecklistState;
  onToggleFridayItem?: (id: string) => void;
  onOpenSurahFromSholat?: (surahNum: number, ayatNum?: number) => void;
  qadhaSholat?: QadhaSholatCounts;
  onChangeQadhaSholat?: (prayer: WajibPrayerKey, delta: number) => void;
  qadhaPuasa?: QadhaPuasaTracker;
  onChangeQadhaPuasa?: (delta: number, isCompleted?: boolean) => void;
  rawatib?: RawatibDailyState;
  onToggleRawatibSlot?: (slotId: string) => void;
  nightRoutine?: NightRoutineState;
  onUpdateNightRoutine?: (next: NightRoutineState) => void;
  tahajudReminderEnabled?: boolean;
  onEnableTahajudReminder?: () => void;
  onToast: (msg: string) => void;
}

export const SholatPanel: React.FC<SholatPanelProps> = React.memo(({
  locationName,
  lat,
  lon,
  regionTimezoneLabel,
  gpsLoading = false,
  autoGpsEnabled = true,
  onToggleAutoGps,
  sourceNote,
  timings,
  monthlyScheduleDays = [],
  nextPrayerKey,
  nextPrayerRemainingSec,
  selectedPresetValue,
  favoriteCities = [],
  onSaveCurrentCity,
  onSelectFavoriteCity,
  onRemoveFavoriteCity,
  alarmsEnabled,
  webSoundMode,
  prayerSoundOverrides,
  onChangePrayerSoundOverride,
  adzanVolume,
  adzanFileLabel,
  hasCustomAdzan,
  subuhFileLabel,
  hasCustomSubuh,
  adzanPlayingLabel,
  appFontScale,
  onChangeFontScale,
  appAccentTheme,
  onChangeAccentTheme,
  prayerTimeOffsets,
  onChangePrayerTimeOffset,
  onResetPrayerTimeOffsets,
  simpleHomeMode,
  onToggleSimpleHomeMode,
  seniorMode = false,
  onToggleSeniorMode,
  dimOledMode = false,
  onToggleDimOledMode,
  appHapticsEnabled = true,
  onToggleAppHaptics,
  onSelectPreset,
  onUseGps,
  onSelectKemenagCity,
  onSelectCoords,
  onToggleAlarms,
  onChangeSoundMode,
  onChangeAdzanVolume,
  onPickAdzanFile,
  onClearAdzanFile,
  onTestSound,
  onStopAdzan,
  onExportBackup,
  onImportBackup,
  daysSinceBackup = null,
  onCopySyncCode,
  onRestoreSyncText,
  domicile = null,
  onSetDomicileCurrent,
  onClearDomicile,
  safarPreview = false,
  onToggleSafarPreview,
  weather = null,
  isFastingDay = false,
  fridayChecklist,
  onToggleFridayItem,
  onOpenSurahFromSholat,
  qadhaSholat,
  onChangeQadhaSholat,
  qadhaPuasa,
  onChangeQadhaPuasa,
  rawatib,
  onToggleRawatibSlot,
  nightRoutine,
  onUpdateNightRoutine,
  tahajudReminderEnabled = false,
  onEnableTahajudReminder,
  onToast,
}) => {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [monthlyScheduleOpen, setMonthlyScheduleOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [bgLocationGranted, setBgLocationGranted] = useState(() =>
    hasNativeBackgroundLocationPermission()
  );
  const [bgDiagnostics, setBgDiagnostics] = useState<BgLocationDiagnostics | null>(() =>
    getNativeBgLocationDiagnostics()
  );
  const [bgTesting, setBgTesting] = useState(false);

  useEffect(() => {
    if (!isNativeAndroidApk()) return;
    const syncBgState = () => {
      setBgLocationGranted(hasNativeBackgroundLocationPermission());
      setBgDiagnostics(getNativeBgLocationDiagnostics());
    };
    const onBgDiag = (e: Event) => {
      const detail = (e as CustomEvent<Partial<BgLocationDiagnostics>>).detail;
      setBgTesting(false);
      if (detail && typeof detail === 'object') {
        setBgLocationGranted(Boolean(detail.hasBg));
        setBgDiagnostics(getNativeBgLocationDiagnostics());
      } else {
        syncBgState();
      }
    };
    syncBgState();
    window.addEventListener('androidAppResumed', syncBgState);
    window.addEventListener('androidLocationGranted', syncBgState);
    window.addEventListener('androidBgLocationDiagnostics', onBgDiag);
    return () => {
      window.removeEventListener('androidAppResumed', syncBgState);
      window.removeEventListener('androidLocationGranted', syncBgState);
      window.removeEventListener('androidBgLocationDiagnostics', onBgDiag);
    };
  }, []);
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<SearchResultItem[]>([]);
  const [showResults, setShowResults] = useState(false);
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [syncPanelOpen, setSyncPanelOpen] = useState(false);
  const [syncCodeDraft, setSyncCodeDraft] = useState('');
  const [updatePanelOpen, setUpdatePanelOpen] = useState(false);
  const [safarExpanded, setSafarExpanded] = useState(false);
  const [fridayManualOpen, setFridayManualOpen] = useState(false);
  const [advancedToolsOpen, setAdvancedToolsOpen] = useState<boolean>(() => {
    try {
      return localStorage.getItem('sholatAdvancedToolsOpen') === 'true';
    } catch {
      return false;
    }
  });
  const [doaOffset, setDoaOffset] = useState(0);
  const [githubRepo, setGithubRepo] = useState(() => localStorage.getItem('githubUpdateRepo') || '');
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [updateResult, setUpdateResult] = useState<{
    status: 'latest' | 'available' | 'error';
    message: string;
    downloadUrl?: string;
    actionLabel?: string;
  } | null>(null);
  const regularFileInputRef = useRef<HTMLInputElement | null>(null);
  const subuhFileInputRef = useRef<HTMLInputElement | null>(null);
  const backupInputRef = useRef<HTMLInputElement | null>(null);
  const searchReqIdRef = useRef(0);

  const appVerInfo = getNativeAppVersionInfo();

  const normalizeGitHubRepo = (raw: string): string => {
    const trimmed = raw
      .trim()
      .replace(/^https?:\/\/github\.com\//i, '')
      .replace(/\.git$/i, '')
      .replace(/^\/+|\/+$/g, '');
    const parts = trimmed.split('/').filter(Boolean);
    return parts.length >= 2 ? `${parts[0]}/${parts[1]}` : '';
  };

  const handleCheckApkUpdate = async () => {
    const cleanRepo = normalizeGitHubRepo(githubRepo);
    if (!cleanRepo) {
      setUpdatePanelOpen(true);
      onToast('Isi username/nama-repo GitHub Anda (contoh: fajrul/muslim-companion-apk)');
      return;
    }
    localStorage.setItem('githubUpdateRepo', cleanRepo);
    setGithubRepo(cleanRepo);
    setCheckingUpdate(true);
    setUpdateResult(null);

    try {
      const relRes = await fetch(`https://api.github.com/repos/${cleanRepo}/releases/latest`, {
        headers: { Accept: 'application/vnd.github+json' },
      });
      if (relRes.ok) {
        const rel = (await relRes.json()) as {
          tag_name?: string;
          html_url?: string;
          assets?: Array<{ name?: string; browser_download_url?: string }>;
        };
        const latestTag = (rel.tag_name || '').replace(/^v/i, '');
        const apkAsset = rel.assets?.find((a) => a.name?.toLowerCase().endsWith('.apk'));
        const dlUrl = apkAsset?.browser_download_url || rel.html_url || `https://github.com/${cleanRepo}/releases`;
        const isSame = latestTag && latestTag === appVerInfo.versionName;
        setUpdateResult({
          status: isSame ? 'latest' : 'available',
          message: isSame
            ? `Versi v${appVerInfo.versionName} sudah paling baru.`
            : `Tersedia versi v${latestTag || 'baru'}! Ketuk untuk mengunduh & pasang tanpa uninstall.`,
          downloadUrl: isSame ? undefined : dlUrl,
          actionLabel: apkAsset ? 'Unduh APK Baru' : 'Buka Rilis GitHub',
        });
        setCheckingUpdate(false);
        return;
      }

      const runsRes = await fetch(
        `https://api.github.com/repos/${cleanRepo}/actions/runs?status=success&per_page=1`,
        { headers: { Accept: 'application/vnd.github+json' } }
      );
      if (runsRes.ok) {
        const runsJson = (await runsRes.json()) as {
          workflow_runs?: Array<{ run_number?: number; html_url?: string }>;
        };
        const latestRun = runsJson.workflow_runs?.[0];
        if (latestRun?.run_number) {
          const remoteCode = 100 + latestRun.run_number;
          const remoteVer = `1.3.${latestRun.run_number}`;
          const isNewer = remoteCode > appVerInfo.versionCode;
          setUpdateResult({
            status: isNewer ? 'available' : 'latest',
            message: isNewer
              ? `Build baru v${remoteVer} (code ${remoteCode}) tersedia di GitHub Actions!`
              : `APK Anda (v${appVerInfo.versionName}) sudah mutakhir.`,
            downloadUrl: isNewer
              ? latestRun.html_url || `https://github.com/${cleanRepo}/actions`
              : undefined,
            actionLabel: 'Buka Build APK di GitHub',
          });
          setCheckingUpdate(false);
          return;
        }
      }

      setUpdateResult({
        status: 'error',
        message: 'Repositori belum memiliki rilisan atau tidak publik. Periksa nama repo GitHub.',
        downloadUrl: `https://github.com/${cleanRepo}/actions`,
        actionLabel: 'Buka GitHub Actions',
      });
    } catch {
      setUpdateResult({
        status: 'error',
        message: 'Gagal menghubungi GitHub. Periksa koneksi internet Anda.',
      });
    } finally {
      setCheckingUpdate(false);
    }
  };

  const runLocationSearch = async (rawQuery: string, silentIfShort = false) => {
    const q = rawQuery.trim();
    if (q.length < 2) {
      if (!silentIfShort) onToast('Ketik minimal 2 huruf nama kota/kabupaten/kecamatan.');
      return;
    }
    const myReq = ++searchReqIdRef.current;
    setSearching(true);
    setShowResults(true);
    try {
      const items = await searchIndonesiaLocations(q);
      if (searchReqIdRef.current === myReq) {
        setSearchResults(items);
      }
    } catch {
      if (searchReqIdRef.current === myReq) {
        setSearchResults([]);
      }
    } finally {
      if (searchReqIdRef.current === myReq) {
        setSearching(false);
      }
    }
  };

  const handleSearch = async () => {
    await runLocationSearch(searchQuery, false);
  };

  useEffect(() => {
    if (!drawerOpen) return;
    const q = searchQuery.trim();
    if (q.length < 3) {
      if (q.length === 0) {
        setSearchResults([]);
        setShowResults(false);
      }
      return;
    }
    const timer = window.setTimeout(() => {
      void runLocationSearch(q, true);
    }, 360);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchQuery, drawerOpen]);

  const handleCopySchedule = async () => {
    if (!timings) {
      onToast('Jadwal sholat belum tersedia.');
      return;
    }
    const tanggal = new Date().toLocaleDateString('id-ID', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
    const tz = regionTimezoneLabel ? ` (${regionTimezoneLabel})` : '';
    const lines = PRAYER_LABELS.filter((p) => timings[p.key]).map(
      (p) => `• ${p.label}: ${timings[p.key]}`
    );
    const text = `Jadwal Sholat — ${locationName}${tz}\n${tanggal}\n\n${lines.join('\n')}`;
    const ok = await copyTextSafe(text);
    onToast(ok ? 'Jadwal sholat hari ini disalin ke clipboard' : 'Gagal menyalin jadwal sholat.');
  };

  const handleFindNearestMosque = () => {
    const url =
      lat != null && lon != null
        ? `https://www.google.com/maps/search/masjid+terdekat/@${lat},${lon},15z`
        : 'https://www.google.com/maps/search/masjid+terdekat';
    openExternalUrlSafe(url);
  };

  const safarDistanceKm =
    domicile && lat != null && lon != null ? computeGeoDistanceKm(domicile.lat, domicile.lon, lat, lon) : null;
  const isSafarActive = Boolean(safarPreview || (safarDistanceKm !== null && safarDistanceKm >= 81));

  const nowDate = new Date();
  const nowHour = nowDate.getHours();
  const dow = nowDate.getDay();
  const isFridayWindow = (dow === 4 && nowHour >= 18) || (dow === 5 && nowHour < 15);
  const showFridayCard = isFridayWindow || fridayManualOpen;

  let khutbahCountdownText = '';
  if (dow === 5 && timings?.Dhuhr) {
    const [dh, dm] = timings.Dhuhr.split(':').map(Number);
    if (Number.isFinite(dh) && Number.isFinite(dm)) {
      const targetMins = dh * 60 + dm;
      const nowMins = nowHour * 60 + nowDate.getMinutes();
      const diffMins = targetMins - nowMins;
      if (diffMins > 0 && diffMins <= 360) {
        const hrs = Math.floor(diffMins / 60);
        const mins = diffMins % 60;
        khutbahCountdownText = hrs > 0 ? `${hrs}j ${mins}m menuju Khutbah (${timings.Dhuhr})` : `${mins}m menuju Khutbah (${timings.Dhuhr})`;
      } else if (diffMins <= 0 && diffMins >= -45) {
        khutbahCountdownText = `Sedang masuk waktu Sholat Jumat (${timings.Dhuhr})`;
      }
    }
  }

  const fridayDoneCount = fridayChecklist
    ? FRIDAY_SUNNAH_ITEMS.filter((item) => fridayChecklist.doneIds?.includes(item.id)).length
    : 0;

  const isStormCode = weather?.kind === 'storm';
  const orderedContextualDoas = (() => {
    const priorityTags: string[] = [];
    if (isStormCode) priorityTags.push('storm', 'rain');
    else if (weather?.kind === 'rain') priorityTags.push('rain');
    if (isSafarActive) priorityTags.push('safar');
    if (isFastingDay) priorityTags.push('iftar');
    if (nowHour >= 4 && nowHour < 11) priorityTags.push('morning');
    else if (nowHour >= 15 && nowHour < 19) priorityTags.push('evening');
    priorityTags.push('general');

    const ranked = Object.values(CONTEXTUAL_DOAS).sort((a, b) => {
      const ia = priorityTags.indexOf(a.id);
      const ib = priorityTags.indexOf(b.id);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    });
    return ranked;
  })();
  const activeContextualDoa = orderedContextualDoas[doaOffset % orderedContextualDoas.length];

  return (
    <div className="h-full rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 flex flex-col justify-between gap-4 shadow-xs">
      {/* Location Header */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0 text-sm font-bold text-slate-900 dark:text-slate-100">
            <MapPin className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span className="truncate">{locationName}</span>
            {regionTimezoneLabel && (
              <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 shrink-0">
                · {regionTimezoneLabel}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {onSaveCurrentCity && (
              <button
                type="button"
                onClick={onSaveCurrentCity}
                title="Simpan kota ini ke daftar kota cepat"
                aria-label="Simpan kota favorit"
                className="min-h-[44px] min-w-[40px] px-2.5 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800/70 text-xs font-semibold flex items-center justify-center"
              >
                <Star className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setDrawerOpen((v) => !v)}
              className="min-h-[44px] px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs font-semibold flex items-center gap-1.5 hover:bg-slate-200 dark:hover:bg-slate-700 whitespace-nowrap"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>{drawerOpen ? 'Tutup' : 'Ganti Kota'}</span>
            </button>
            <button
              type="button"
              disabled={gpsLoading}
              title={
                autoGpsEnabled
                  ? 'GPS Otomatis aktif: lokasi & jadwal sholat mengikuti posisi perjalanan Anda'
                  : 'Aktifkan kembali GPS Otomatis'
              }
              onClick={() => {
                setDrawerOpen(false);
                onUseGps();
              }}
              className="min-h-[44px] px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-70 text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap active:scale-95 transition-all"
            >
              {gpsLoading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <LocateFixed className="w-3.5 h-3.5" />
              )}
              <span>{gpsLoading ? 'Mencari...' : autoGpsEnabled ? 'GPS Auto' : 'GPS'}</span>
              {!gpsLoading && autoGpsEnabled && (
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-200 shrink-0" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {favoriteCities.length > 0 && onSelectFavoriteCity && (
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {favoriteCities.map((fc) => {
              const isCurrent = fc.label === locationName;
              return (
                <div
                  key={fc.id}
                  className={`inline-flex items-center rounded-lg border text-[11px] shrink-0 ${
                    isCurrent
                      ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-400 text-emerald-800 dark:text-emerald-200'
                      : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectFavoriteCity(fc)}
                    className="min-h-[30px] pl-2.5 pr-1.5 font-semibold whitespace-nowrap"
                  >
                    {fc.label}
                  </button>
                  {onRemoveFavoriteCity && (
                    <button
                      type="button"
                      aria-label={`Hapus kota ${fc.label}`}
                      onClick={() => onRemoveFavoriteCity(fc.id)}
                      className="min-h-[30px] pr-2 pl-0.5 opacity-60 hover:text-rose-600 hover:opacity-100"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Location Picker Drawer */}
      {drawerOpen && (
        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2.5">
          {onToggleAutoGps && (
            <label className="flex items-start gap-2.5 p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={autoGpsEnabled}
                onChange={(e) => {
                  const next = e.target.checked;
                  onToggleAutoGps(next);
                  if (next) setDrawerOpen(false);
                }}
                className="mt-0.5 w-4 h-4 accent-emerald-600 shrink-0"
              />
              <div className="min-w-0">
                <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  GPS Otomatis Saat Bepergian
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                  Perbarui kecamatan/kota & jadwal sholat otomatis saat berpindah daerah tanpa mencari manual.
                </div>
              </div>
            </label>
          )}
          {isNativeAndroidApk() && autoGpsEnabled && (() => {
            const hasBg = bgDiagnostics?.hasBg ?? bgLocationGranted;
            const batteryOk = bgDiagnostics?.ignoringBattery ?? true;
            const gpsOn = bgDiagnostics?.deviceGpsOn ?? true;
            const allReady = hasBg && batteryOk && gpsOn;
            const lastSyncText = bgDiagnostics?.lastSyncAt
              ? new Date(bgDiagnostics.lastSyncAt).toLocaleTimeString('id-ID', {
                  hour: '2-digit',
                  minute: '2-digit',
                })
              : null;
            return (
              <div
                className={`p-3 rounded-xl border space-y-2 text-[11px] ${
                  allReady
                    ? 'bg-emerald-50/80 dark:bg-emerald-950/35 border-emerald-200 dark:border-emerald-800/60 text-emerald-950 dark:text-emerald-100'
                    : 'bg-amber-50 dark:bg-amber-950/35 border-amber-300 dark:border-amber-800/70 text-amber-950 dark:text-amber-100'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2 min-w-0">
                    <ShieldCheck
                      className={`w-4 h-4 shrink-0 mt-0.5 ${
                        allReady
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-amber-600 dark:text-amber-400'
                      }`}
                    />
                    <div className="min-w-0">
                      <div className="font-bold">
                        {allReady ? 'Lokasi Latar Siap Otomatis' : 'Pengaturan Lokasi Latar Belum Lengkap'}
                      </div>
                      <p className="opacity-85 leading-snug">
                        {allReady
                          ? 'Widget akan memperbarui kota & jadwal sholat otomatis di latar belakang.'
                          : 'Agar lokasi widget berubah tanpa membuka APK, aktifkan kedua izin di bawah ini.'}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5 pt-0.5">
                  <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-white/80 dark:bg-slate-900/70 border border-black/5 dark:border-white/10">
                    <span className="truncate">
                      Izin Lokasi:{' '}
                      <strong className={hasBg ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'}>
                        {hasBg ? 'Sepanjang waktu' : 'Belum sepanjang waktu'}
                      </strong>
                    </span>
                    {!hasBg && (
                      <button
                        type="button"
                        onClick={requestNativeBackgroundLocationPermission}
                        className="min-h-[28px] px-2.5 rounded-md bg-amber-600 hover:bg-amber-700 text-white font-bold whitespace-nowrap shrink-0"
                      >
                        Atur Izin
                      </button>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-white/80 dark:bg-slate-900/70 border border-black/5 dark:border-white/10">
                    <span className="truncate">
                      Baterai:{' '}
                      <strong className={batteryOk ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'}>
                        {batteryOk ? 'Tidak dibatasi' : 'Dibatasi (hemat daya)'}
                      </strong>
                    </span>
                    {!batteryOk && (
                      <button
                        type="button"
                        onClick={openAndroidBatterySettings}
                        className="min-h-[28px] px-2.5 rounded-md bg-amber-600 hover:bg-amber-700 text-white font-bold whitespace-nowrap shrink-0"
                      >
                        Buka
                      </button>
                    )}
                  </div>

                  {!gpsOn && (
                    <div className="px-2.5 py-1.5 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/60 text-red-800 dark:text-red-200 font-medium">
                      GPS/Lokasi sistem HP sedang mati. Nyalakan Lokasi di panel cepat HP.
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <div className="min-w-0 opacity-80 leading-snug truncate">
                    {bgDiagnostics?.detail
                      ? `${lastSyncText ? `[${lastSyncText}] ` : ''}${bgDiagnostics.detail}`
                      : lastSyncText
                        ? `Terakhir sinkron latar: ${lastSyncText}`
                        : 'Menunggu sinkronisasi latar pertama'}
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={bgTesting}
                      onClick={() => {
                        setBgTesting(true);
                        const ok = triggerNativeBgLocationSyncNow();
                        if (!ok) {
                          setBgTesting(false);
                          onToast('Sinkronisasi latar belum tersedia di perangkat ini.');
                        } else {
                          window.setTimeout(() => {
                            setBgTesting(false);
                            setBgDiagnostics(getNativeBgLocationDiagnostics());
                          }, 7000);
                        }
                      }}
                      className="min-h-[30px] px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold whitespace-nowrap"
                    >
                      {bgTesting ? 'Mengecek...' : 'Tes Sinkron'}
                    </button>
                    {!hasBg && (
                      <button
                        type="button"
                        onClick={openNativeLocationSettings}
                        className="min-h-[30px] px-2 rounded-lg bg-slate-200/80 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold whitespace-nowrap"
                      >
                        Info
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })()}
          <select
            value={selectedPresetValue}
            onChange={(e) => {
              const found = PRESET_CITIES.find((c) => c.value === e.target.value);
              if (found) {
                setDrawerOpen(false);
                onSelectPreset(found.value, found.kemenag, found.label);
              }
            }}
            className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
          >
            {PRESET_CITIES.map((city) => (
              <option key={city.value} value={city.value}>
                {city.label}
              </option>
            ))}
          </select>

          <div className="flex gap-2">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              placeholder="Cari kab/kota/kecamatan (misal: Kumai, Pangkalan Lada)"
              className="flex-1 min-w-0 min-h-[44px] px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
            />
            <button
              type="button"
              onClick={handleSearch}
              className="min-h-[44px] px-4 rounded-xl bg-slate-800 dark:bg-slate-700 text-white text-sm font-semibold flex items-center gap-1.5 hover:bg-slate-700 dark:hover:bg-slate-600 shrink-0"
            >
              <Search className="w-4 h-4" />
              <span>Cari</span>
            </button>
          </div>

          {showResults && (
            <div className="max-h-56 overflow-y-auto rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-1.5 space-y-1">
              {searching ? (
                <div className="p-1.5 space-y-1.5" aria-busy="true" aria-label="Mencari lokasi">
                  <div className="skeleton-shimmer h-11 rounded-lg" />
                  <div className="skeleton-shimmer h-11 rounded-lg" />
                </div>
              ) : searchResults.length === 0 ? (
                <div className="p-2 text-xs text-slate-500">Lokasi tidak ditemukan.</div>
              ) : (
                searchResults.map((item, idx) => (
                  <button
                    key={`${item.name}-${idx}`}
                    type="button"
                    onClick={() => {
                      setShowResults(false);
                      setDrawerOpen(false);
                      if (item.kind === 'kemenag' && item.id) {
                        onSelectKemenagCity(item.id, item.name);
                      } else if (item.lat != null && item.lon != null) {
                        onSelectCoords(item.lat, item.lon, item.name);
                      }
                    }}
                    className="w-full text-left px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  >
                    <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {item.name}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">{item.subtitle}</div>
                  </button>
                ))
              )}
            </div>
          )}

          {/* Kota Domisili & Mode Safar Settings */}
          {(onSetDomicileCurrent || onToggleSafarPreview) && (
            <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                    <Luggage className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span>Kota Domisili (Deteksi Safar ≥ 81 km)</span>
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {domicile
                      ? `${domicile.name}${safarDistanceKm !== null ? ` · Jarak saat ini ${Math.round(safarDistanceKm)} km` : ''}`
                      : 'Belum ditetapkan — tetapkan lokasi rumah agar Mode Safar otomatis aktif saat perjalanan jauh.'}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {onSetDomicileCurrent && (
                    <button
                      type="button"
                      onClick={onSetDomicileCurrent}
                      className="min-h-[36px] px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-[11px] font-semibold"
                    >
                      {domicile ? 'Perbarui Domisili' : 'Jadikan Domisili'}
                    </button>
                  )}
                  {domicile && onClearDomicile && (
                    <button
                      type="button"
                      onClick={onClearDomicile}
                      className="min-h-[36px] px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[11px] font-semibold"
                    >
                      Hapus
                    </button>
                  )}
                </div>
              </div>
              {onToggleSafarPreview && (
                <label className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 cursor-pointer">
                  <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    Tampilkan Panduan Safar (Jamak &amp; Qashar) sekarang
                  </span>
                  <input
                    type="checkbox"
                    checked={safarPreview}
                    onChange={(e) => onToggleSafarPreview(e.target.checked)}
                    className="w-4 h-4 accent-emerald-600"
                  />
                </label>
              )}
            </div>
          )}
        </div>
      )}

      {/* 8 Prayer Grid */}
      {!timings ? (
        <div className="p-4 text-sm text-slate-500 text-center">Memuat jadwal sholat...</div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {PRAYER_LABELS.filter((p) => timings[p.key]).map((p) => {
            const isActive = nextPrayerKey === p.key;
            const isNearAdzan =
              isActive &&
              typeof nextPrayerRemainingSec === 'number' &&
              nextPrayerRemainingSec > 0 &&
              nextPrayerRemainingSec <= 300;
            return (
              <div
                key={p.key}
                className={`stagger-item flex items-center justify-between px-3.5 py-2.5 rounded-xl border transition-colors ${
                  isActive
                    ? `bg-emerald-50 dark:bg-emerald-950/50 border-emerald-500 text-emerald-900 dark:text-emerald-100 ${
                        isNearAdzan ? 'prayer-soon-breathe' : ''
                      }`
                    : 'surface-subtle border-slate-200/50 dark:border-slate-800/70 text-slate-900 dark:text-slate-100'
                }`}
              >
                <div className="min-w-0">
                  {isActive && (
                    <div className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 leading-none mb-0.5">
                      {isNearAdzan ? 'Segera adzan' : 'Berikutnya'}
                    </div>
                  )}
                  <span className={`text-sm ${isActive ? 'font-bold text-emerald-800 dark:text-emerald-300' : 'font-medium'}`}>
                    {p.label}
                  </span>
                </div>
                <span className="font-mono text-sm font-extrabold tabular-nums">{timings[p.key]}</span>
              </div>
            );
          })}
        </div>
      )}

      {/* Playing Adzan Bar */}
      {adzanPlayingLabel && (
        <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-400 dark:border-emerald-700">
          <span className="text-sm font-semibold text-emerald-800 dark:text-emerald-200">
            Mengumandangkan Adzan {adzanPlayingLabel}...
          </span>
          <button
            type="button"
            onClick={onStopAdzan}
            className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold"
          >
            Stop Adzan
          </button>
        </div>
      )}

      {/* Mode Safar Otomatis (Jamak & Qashar >= 81 km) */}
      {isSafarActive && (
        <div className="rounded-xl bg-sky-50/90 dark:bg-sky-950/35 border border-sky-200 dark:border-sky-800/70 p-3.5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Luggage className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
              <div className="min-w-0">
                <div className="text-xs font-bold text-sky-950 dark:text-sky-100 truncate">
                  Mode Safar Aktif{safarDistanceKm !== null && safarDistanceKm >= 81 ? ` · ${Math.round(safarDistanceKm)} km dari ${domicile?.name}` : ' · Simulasi Perjalanan'}
                </div>
                <div className="text-[11px] text-sky-700 dark:text-sky-300">
                  Rukhsah Qashar (4 → 2 rakaat) &amp; Jamak Taqdim / Ta&apos;khir
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleFindNearestMosque}
                className="min-h-[34px] px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-sky-200 dark:border-sky-800 text-[11px] font-semibold text-sky-700 dark:text-sky-300 flex items-center gap-1"
              >
                <Compass className="w-3 h-3" />
                <span>Masjid Terdekat</span>
              </button>
              <button
                type="button"
                onClick={() => setSafarExpanded((v) => !v)}
                className="min-h-[34px] px-2.5 py-1 rounded-lg bg-sky-600 text-white text-[11px] font-semibold"
              >
                {safarExpanded ? 'Tutup Niat' : 'Panduan & Niat'}
              </button>
            </div>
          </div>

          {safarExpanded && (
            <div className="space-y-2.5 pt-2 border-t border-sky-200/80 dark:border-sky-800/70">
              <div className="space-y-1 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                <p><strong>Qashar ({SAFAR_FIQH_SUMMARY.minDistanceKm} km+):</strong> {SAFAR_FIQH_SUMMARY.qasharRules}</p>
                <p><strong>Jamak Taqdim:</strong> {SAFAR_FIQH_SUMMARY.jamakTaqdim}</p>
                <p><strong>Jamak Ta&apos;khir:</strong> {SAFAR_FIQH_SUMMARY.jamakTakhir}</p>
                <p className="text-[11px] text-amber-700 dark:text-amber-400 font-semibold">{SAFAR_FIQH_SUMMARY.dalil}</p>
              </div>
              <div className="grid grid-cols-1 gap-2">
                {[
                  {
                    title: 'Niat Sholat Qashar Dzuhur (2 Rakaat)',
                    arab: 'أُصَلِّيْ فَرْضَ الظُّهْرِ رَكْعَتَيْنِ قَصْرًا لِلّٰهِ تَعَالٰى',
                    latin: 'Uṣallī farḍaẓ-ẓuhri rak‘ataini qaṣran lillāhi ta‘ālā.',
                    arti: '“Aku berniat sholat fardhu Dzuhur dua rakaat secara qashar karena Allah Ta’ala.”',
                  },
                  {
                    title: 'Niat Jamak Taqdim Dzuhur & Ashar (Di Waktu Dzuhur)',
                    arab: 'أُصَلِّيْ فَرْضَ الظُّهْرِ مَجْمُوْعًا بِالْعَصْرِ جَمْعَ تَقْدِيْمٍ لِلّٰهِ تَعَالٰى',
                    latin: 'Uṣallī farḍaẓ-ẓuhri majmū‘an bil-‘aṣri jam‘a taqdīmin lillāhi ta‘ālā.',
                    arti: '“Aku berniat sholat fardhu Dzuhur digabung dengan Ashar jamak taqdim karena Allah Ta’ala.”',
                  },
                  {
                    title: 'Niat Jamak Ta’khir Maghrib & Isya (Di Waktu Isya)',
                    arab: 'أُصَلِّيْ فَرْضَ الْمَغْرِبِ مَجْمُوْعًا بِالْعِشَاءِ جَمْعَ تَأْخِيْرٍ لِلّٰهِ تَعَالٰى',
                    latin: 'Uṣallī farḍal-maghribi majmū‘an bil-‘isyā’i jam‘a ta’khīrin lillāhi ta‘ālā.',
                    arti: '“Aku berniat sholat fardhu Maghrib digabung dengan Isya jamak ta’khir karena Allah Ta’ala.”',
                  },
                ].map((n) => (
                  <div
                    key={n.title}
                    className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-sky-200/70 dark:border-sky-800/60 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-sky-800 dark:text-sky-300">{n.title}</span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => speakArabicOrIndo(n.arab, 'ar-SA')}
                          aria-label={`Dengar ${n.title}`}
                          className="min-h-[30px] px-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px] font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1"
                        >
                          <Volume2 className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            const ok = await copyTextSafe(`${n.title}\n${n.arab}\n${n.latin}\n${n.arti}`);
                            onToast(ok ? 'Niat safar disalin' : 'Gagal menyalin');
                          }}
                          className="min-h-[30px] px-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px] font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1"
                        >
                          <Copy className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                    <div className="arab-font text-lg leading-loose text-right text-slate-900 dark:text-slate-100" dir="rtl">
                      {n.arab}
                    </div>
                    <div className="text-[11px] italic text-emerald-700 dark:text-emerald-400">{n.latin}</div>
                    <div className="text-[11px] text-slate-600 dark:text-slate-400">{n.arti}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Contextual Doa Card */}
      {!simpleHomeMode && activeContextualDoa && (
        <div className="rounded-xl bg-slate-50/90 dark:bg-slate-800/45 border border-slate-200/80 dark:border-slate-800 p-3.5 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-400 min-w-0">
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">
                Doa Kontekstual · {activeContextualDoa.triggerLabel}
              </span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => speakArabicOrIndo(activeContextualDoa.arab, 'ar-SA')}
                aria-label="Dengar bacaan doa"
                className="min-h-[32px] px-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1"
              >
                <Volume2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                <span>Dengar</span>
              </button>
              <button
                type="button"
                onClick={async () => {
                  const ok = await copyTextSafe(
                    `${activeContextualDoa.title}\n\n${activeContextualDoa.arab}\n${activeContextualDoa.latin}\n"${activeContextualDoa.arti}"\n(${activeContextualDoa.dalil})`
                  );
                  onToast(ok ? 'Doa disalin ke clipboard' : 'Gagal menyalin doa');
                }}
                className="min-h-[32px] px-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1"
              >
                <Copy className="w-3 h-3" />
                <span>Salin</span>
              </button>
              <button
                type="button"
                onClick={() => setDoaOffset((v) => v + 1)}
                aria-label="Ganti doa kontekstual"
                className="min-h-[32px] px-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-600 dark:text-slate-300"
              >
                Lainnya
              </button>
            </div>
          </div>
          <div className="text-xs font-bold text-slate-900 dark:text-slate-100">{activeContextualDoa.title}</div>
          <div className="arab-font text-lg leading-[2.0] text-right text-slate-900 dark:text-slate-100" dir="rtl">
            {activeContextualDoa.arab}
          </div>
          <div className="text-[11px] italic text-emerald-700 dark:text-emerald-400">{activeContextualDoa.latin}</div>
          <div className="text-xs text-slate-600 dark:text-slate-300">
            &ldquo;{activeContextualDoa.arti}&rdquo; · <span className="text-amber-700 dark:text-amber-400 font-semibold">{activeContextualDoa.dalil}</span>
          </div>
        </div>
      )}

      {/* Checklist Sunnah Hari Jumat & Countdown Khutbah */}
      {!simpleHomeMode && onToggleFridayItem && (
        showFridayCard ? (
          <div className="rounded-xl bg-emerald-50/75 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/70 p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-bold text-emerald-900 dark:text-emerald-200">
                  Checklist Sunnah Jumat ({fridayDoneCount}/{FRIDAY_SUNNAH_ITEMS.length})
                  {khutbahCountdownText ? ` · ${khutbahCountdownText}` : ''}
                </div>
                <div className="text-[11px] text-emerald-700 dark:text-emerald-400">
                  Amalan utama malam &amp; hari Jumat sesuai Sunnah Shahih
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                {onOpenSurahFromSholat && (
                  <button
                    type="button"
                    onClick={() => onOpenSurahFromSholat(18, 1)}
                    className="min-h-[34px] px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold flex items-center gap-1"
                  >
                    <BookOpen className="w-3 h-3" />
                    <span>Buka Al-Kahfi</span>
                  </button>
                )}
                {!isFridayWindow && (
                  <button
                    type="button"
                    onClick={() => setFridayManualOpen(false)}
                    className="min-h-[34px] px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-800 text-[11px] font-semibold text-slate-600 dark:text-slate-300"
                  >
                    Tutup
                  </button>
                )}
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {FRIDAY_SUNNAH_ITEMS.map((item) => {
                const checked = Boolean(fridayChecklist?.doneIds?.includes(item.id));
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onToggleFridayItem(item.id)}
                    className={`min-h-[40px] px-3 py-1.5 rounded-lg border text-left flex items-center justify-between gap-2 transition-colors ${
                      checked
                        ? 'bg-emerald-600 border-emerald-600 text-white'
                        : 'bg-white dark:bg-slate-900 border-emerald-200/80 dark:border-emerald-800/60 text-slate-800 dark:text-slate-200'
                    }`}
                  >
                    <span className="text-xs font-semibold truncate">{item.label}</span>
                    {checked && <Check className="w-3.5 h-3.5 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setFridayManualOpen(true)}
              className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 hover:underline flex items-center gap-1"
            >
              <span>Buka Checklist Sunnah Jumat ({fridayDoneCount}/{FRIDAY_SUNNAH_ITEMS.length})</span>
            </button>
          </div>
        )
      )}

      {/* Collapsible Alat Ibadah Lanjutan (Masjid Langganan, Iqomah, Rawatib, Qadha & Rutinitas Malam) */}
      {!simpleHomeMode && (
        <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 overflow-hidden surface-subtle">
          <button
            type="button"
            aria-expanded={advancedToolsOpen}
            onClick={() => {
              setAdvancedToolsOpen((prev) => {
                const next = !prev;
                try {
                  localStorage.setItem('sholatAdvancedToolsOpen', next ? 'true' : 'false');
                } catch {
                  // ignore
                }
                return next;
              });
            }}
            className="w-full min-h-[48px] px-3.5 py-2.5 flex items-center justify-between gap-2 text-left hover:bg-slate-100/80 dark:hover:bg-slate-800/60 transition-colors"
          >
            <div className="min-w-0">
              <div className="text-xs font-bold text-slate-800 dark:text-slate-100">
                Alat Ibadah Lanjutan
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                Masjid langganan, Iqomah, Rawatib 12 rakaat, Qadha &amp; Rutinitas Malam
              </div>
            </div>
            <ChevronDown
              className={`w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0 transition-transform duration-200 ${
                advancedToolsOpen ? 'rotate-180' : ''
              }`}
            />
          </button>
          {advancedToolsOpen && (
            <div className="px-3 pb-3 pt-1 space-y-3 border-t border-slate-200/70 dark:border-slate-800">
              <MasjidLanggananSection timings={timings} onToast={onToast} />
              {qadhaSholat && onChangeQadhaSholat && qadhaPuasa && onChangeQadhaPuasa && rawatib && onToggleRawatibSlot && nightRoutine && onUpdateNightRoutine && (
                <IbadahRoutineHub
                  qadhaSholat={qadhaSholat}
                  onChangeQadhaSholat={onChangeQadhaSholat}
                  qadhaPuasa={qadhaPuasa}
                  onChangeQadhaPuasa={onChangeQadhaPuasa}
                  rawatib={rawatib}
                  onToggleRawatibSlot={onToggleRawatibSlot}
                  nightRoutine={nightRoutine}
                  onUpdateNightRoutine={onUpdateNightRoutine}
                  tahajudReminderEnabled={tahajudReminderEnabled}
                  onEnableTahajudReminder={onEnableTahajudReminder || (() => {})}
                  onOpenSurah={onOpenSurahFromSholat}
                  onToast={onToast}
                />
              )}
            </div>
          )}
        </div>
      )}

      {/* Daily Prayer Quick Actions + Collapsible Advanced Audio & Data Settings */}
      <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="flex items-center gap-2.5 cursor-pointer min-h-[44px]">
            <input
              type="checkbox"
              checked={alarmsEnabled}
              onChange={(e) => onToggleAlarms(e.target.checked)}
              className="w-4 h-4 accent-emerald-600"
            />
            <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              Pengingat Waktu Sholat
            </span>
          </label>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleFindNearestMosque}
              className="min-h-[40px] px-3 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/70 text-xs font-semibold flex items-center gap-1.5 hover:bg-amber-100 dark:hover:bg-amber-900/60 whitespace-nowrap"
            >
              <MapPin className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              <span>Masjid Terdekat</span>
            </button>
            {timings && (
              <button
                type="button"
                onClick={handleCopySchedule}
                className="min-h-[40px] px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs font-semibold flex items-center gap-1.5 hover:bg-slate-200 dark:hover:bg-slate-700 whitespace-nowrap"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Salin Jadwal</span>
              </button>
            )}
            {monthlyScheduleDays.length > 0 && (
              <button
                type="button"
                onClick={() => setMonthlyScheduleOpen(true)}
                className="min-h-[40px] px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-emerald-700 dark:text-emerald-400 border border-slate-200 dark:border-slate-700 text-xs font-semibold flex items-center gap-1.5 hover:bg-slate-200 dark:hover:bg-slate-700 whitespace-nowrap"
              >
                <CalendarDays className="w-3.5 h-3.5" />
                <span>Jadwal 1 Bulan</span>
              </button>
            )}
            <button
              type="button"
              onClick={onTestSound}
              className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs font-semibold flex items-center gap-1.5 hover:bg-slate-200 dark:hover:bg-slate-700 whitespace-nowrap"
            >
              <Bell className="w-3.5 h-3.5" />
              <span>{webSoundMode === 'adzan_file' ? 'Tes Adzan' : 'Tes Notif'}</span>
            </button>
          </div>
        </div>

        {/* Collapsible Audio, Backup & Update Drawer */}
        <div className="rounded-xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800 overflow-hidden">
          <button
            type="button"
            aria-expanded={advancedOpen}
            onClick={() => setAdvancedOpen((v) => !v)}
            className="w-full min-h-[44px] px-3.5 py-2 flex items-center justify-between gap-2 text-left hover:bg-slate-100/70 dark:hover:bg-slate-800/70 transition-colors"
          >
            <div className="flex items-center gap-2 min-w-0">
              {webSoundMode === 'silent' ? (
                <VolumeX className="w-4 h-4 text-slate-500 shrink-0" />
              ) : (
                <Volume2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              )}
              <div className="min-w-0">
                <div className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">
                  Pengaturan Suara Adzan, Cadangan &amp; Update APK
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate tabular-nums">
                  {webSoundMode === 'adzan_file'
                    ? `MP3 Adzan · Vol ${Math.round(adzanVolume * 100)}%`
                    : webSoundMode === 'chime'
                      ? `Nada Lembut · Vol ${Math.round(adzanVolume * 100)}%`
                      : 'Mode Senyap'}
                  {` · v${appVerInfo.versionName}`}
                </div>
              </div>
            </div>
            <ChevronDown
              className={`w-4 h-4 text-slate-500 shrink-0 transition-transform duration-200 ${
                advancedOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {advancedOpen && (
            <div className="px-3.5 pb-3.5 pt-2.5 border-t border-slate-200/70 dark:border-slate-700/70 space-y-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                  {webSoundMode === 'silent' ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                  <span>Suara:</span>
                </div>
                <select
                  value={webSoundMode}
                  onChange={(e) => onChangeSoundMode(e.target.value as 'adzan_file' | 'chime' | 'silent')}
                  className="min-h-[40px] px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-900 dark:text-slate-100"
                >
                  <option value="adzan_file">Suara Adzan (MP3)</option>
                  <option value="chime">Nada Lembut (Bawaan)</option>
                  <option value="silent">Tanpa Suara (Notif saja)</option>
                </select>

                {webSoundMode !== 'silent' && (
                  <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 ml-auto">
                    <span>Vol {Math.round(adzanVolume * 100)}%</span>
                    <input
                      type="range"
                      min={10}
                      max={100}
                      step={5}
                      value={Math.round(adzanVolume * 100)}
                      onChange={(e) => onChangeAdzanVolume(Number(e.target.value) / 100)}
                      aria-label="Volume suara adzan"
                      className="w-24 accent-emerald-600"
                    />
                  </label>
                )}
              </div>

              {webSoundMode === 'adzan_file' && (
                <div className="space-y-2 rounded-xl bg-white/80 dark:bg-slate-900/60 p-3 border border-slate-200/70 dark:border-slate-700/60">
                  {/* Primary 4-Prayer Adzan Picker */}
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      ref={regularFileInputRef}
                      type="file"
                      accept="audio/*,.mp3,.m4a,.wav,.ogg,.aac"
                      tabIndex={-1}
                      aria-hidden="true"
                      className="sr-only"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) onPickAdzanFile(f, 'regular');
                        e.target.value = '';
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setNativeAdzanPickTarget('regular');
                        regularFileInputRef.current?.click();
                      }}
                      className="min-h-[38px] px-3 py-1 rounded-lg bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <FolderOpen className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      <span>Adzan Utama</span>
                    </button>
                    <span className="text-xs text-slate-500 dark:text-slate-400 truncate flex-1 min-w-[120px]">
                      {adzanFileLabel}
                    </span>
                    {hasCustomAdzan && (
                      <button
                        type="button"
                        onClick={() => onClearAdzanFile('regular')}
                        className="min-h-[36px] px-2.5 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 text-xs font-semibold flex items-center gap-1 whitespace-nowrap"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Reset</span>
                      </button>
                    )}
                  </div>

                  {/* Dedicated Subuh Adzan Picker */}
                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200/70 dark:border-slate-700/60">
                    <input
                      ref={subuhFileInputRef}
                      type="file"
                      accept="audio/*,.mp3,.m4a,.wav,.ogg,.aac"
                      tabIndex={-1}
                      aria-hidden="true"
                      className="sr-only"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) onPickAdzanFile(f, 'subuh');
                        e.target.value = '';
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setNativeAdzanPickTarget('subuh');
                        subuhFileInputRef.current?.click();
                      }}
                      className="min-h-[38px] px-3 py-1 rounded-lg bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <FolderOpen className="w-3.5 h-3.5 text-amber-500" />
                      <span>Adzan Subuh</span>
                    </button>
                    <span className="text-xs text-slate-500 dark:text-slate-400 truncate flex-1 min-w-[120px]">
                      {subuhFileLabel}
                    </span>
                    {hasCustomSubuh && (
                      <button
                        type="button"
                        onClick={() => onClearAdzanFile('subuh')}
                        className="min-h-[36px] px-2.5 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 text-xs font-semibold flex items-center gap-1 whitespace-nowrap"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Reset</span>
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Per-Prayer Sound Override Matrix */}
              <div className="p-3 rounded-xl bg-white/80 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-700/60 space-y-2">
                <div className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
                  Suara Khusus Per Waktu Sholat
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                  {(
                    [
                      { key: 'Fajr', label: 'Subuh' },
                      { key: 'Dhuhr', label: 'Dzuhur' },
                      { key: 'Asr', label: 'Ashar' },
                      { key: 'Maghrib', label: 'Maghrib' },
                      { key: 'Isha', label: 'Isya' },
                    ] as Array<{ key: WajibPrayerKey; label: string }>
                  ).map((item) => (
                    <label key={item.key} className="space-y-0.5 text-[11px]">
                      <span className="block font-semibold text-slate-600 dark:text-slate-400">
                        {item.label}
                      </span>
                      <select
                        value={prayerSoundOverrides[item.key] || 'default'}
                        onChange={(e) =>
                          onChangePrayerSoundOverride(item.key, e.target.value as PrayerSoundChoice)
                        }
                        className="w-full min-h-[34px] px-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] font-medium text-slate-900 dark:text-slate-100"
                      >
                        <option value="default">Ikuti Utama</option>
                        <option value="adzan_file">Adzan MP3</option>
                        <option value="chime">Nada Lembut</option>
                        <option value="silent">Senyap</option>
                      </select>
                    </label>
                  ))}
                </div>
              </div>

              {/* Global Appearance, Text Size, Theme & Elderly Focus Mode */}
              <div className="p-3 rounded-xl bg-white/80 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-700/60 space-y-2.5">
                <div className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
                  Tampilan, Ukuran Teks &amp; Mode Sederhana
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">Ukuran Teks Global</span>
                    <div className="grid grid-cols-3 gap-1">
                      {(
                        [
                          { id: 'normal', label: 'Normal' },
                          { id: 'large', label: 'Besar' },
                          { id: 'xlarge', label: 'Ekstra' },
                        ] as const
                      ).map((sc) => (
                        <button
                          key={sc.id}
                          type="button"
                          onClick={() => onChangeFontScale(sc.id)}
                          className={`min-h-[34px] rounded-lg text-[11px] font-bold border ${
                            appFontScale === sc.id
                              ? 'bg-emerald-600 border-emerald-600 text-white'
                              : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {sc.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-1">
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">Tema Warna Utama</span>
                    <div className="grid grid-cols-3 gap-1">
                      {(
                        [
                          { id: 'emerald', label: 'Zamrud' },
                          { id: 'gold', label: 'Emas' },
                          { id: 'indigo', label: 'Malam' },
                        ] as const
                      ).map((th) => (
                        <button
                          key={th.id}
                          type="button"
                          onClick={() => onChangeAccentTheme(th.id)}
                          className={`min-h-[34px] rounded-lg text-[11px] font-bold border ${
                            appAccentTheme === th.id
                              ? 'accent-btn'
                              : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {th.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
                {onChangePrayerTimeOffset && (
                  <div className="pt-2 border-t border-slate-200/70 dark:border-slate-700/60 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <span className="block text-xs font-bold text-slate-800 dark:text-slate-200">
                          Koreksi Manual Waktu Sholat (±5 mnt)
                        </span>
                        <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                          Selaraskan jika adzan masjid sekitar berbeda 1–2 menit.
                        </span>
                      </div>
                      {onResetPrayerTimeOffsets && (
                        <button
                          type="button"
                          onClick={onResetPrayerTimeOffsets}
                          className="min-h-[32px] px-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-[11px] font-semibold text-slate-600 dark:text-slate-300 shrink-0"
                        >
                          Reset 0
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                      {(['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'] as const).map((pk) => {
                        const label = PRAYER_LABELS.find((p) => p.key === pk)?.label || pk;
                        const val = Number(prayerTimeOffsets?.[pk] || 0);
                        return (
                          <div
                            key={pk}
                            className="p-2 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 flex flex-col items-center gap-1"
                          >
                            <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200">
                              {label}
                            </span>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => onChangePrayerTimeOffset(pk, -1)}
                                disabled={val <= -5}
                                aria-label={`Kurangi 1 menit ${label}`}
                                className="min-h-[30px] min-w-[30px] rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold disabled:opacity-40"
                              >
                                −
                              </button>
                              <span className="text-xs font-bold tabular-nums min-w-[28px] text-center text-slate-900 dark:text-slate-100">
                                {val > 0 ? `+${val}` : val}
                              </span>
                              <button
                                type="button"
                                onClick={() => onChangePrayerTimeOffset(pk, 1)}
                                disabled={val >= 5}
                                aria-label={`Tambah 1 menit ${label}`}
                                className="min-h-[30px] min-w-[30px] rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold disabled:opacity-40"
                              >
                                +
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
                <label className="flex items-center justify-between gap-2 pt-1 border-t border-slate-200/70 dark:border-slate-700/60 cursor-pointer min-h-[36px]">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Mode Sederhana / Orang Tua (ringkas dasbor Sholat)
                  </span>
                  <input
                    type="checkbox"
                    checked={simpleHomeMode}
                    onChange={(e) => onToggleSimpleHomeMode(e.target.checked)}
                    className="w-4 h-4 accent-emerald-600"
                  />
                </label>
                {onToggleSeniorMode && (
                  <label className="flex items-start justify-between gap-2 pt-2 border-t border-slate-200/70 dark:border-slate-700/60 cursor-pointer min-h-[42px]">
                    <div className="min-w-0">
                      <span className="block text-xs font-bold text-slate-800 dark:text-slate-200">
                        Mode Ramah Lansia (Teks Sangat Besar &amp; Kontras Tinggi)
                      </span>
                      <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                        Perbesar huruf, tombol minimal 50px, dan sederhanakan tampilan otomatis.
                      </span>
                    </div>
                    <input
                      type="checkbox"
                      checked={seniorMode}
                      onChange={(e) => onToggleSeniorMode(e.target.checked)}
                      className="mt-0.5 w-5 h-5 accent-emerald-600 shrink-0"
                    />
                  </label>
                )}
                {onToggleDimOledMode && (
                  <label className="flex items-start justify-between gap-2 pt-2 border-t border-slate-200/70 dark:border-slate-700/60 cursor-pointer min-h-[42px]">
                    <div className="min-w-0">
                      <span className="block text-xs font-bold text-slate-800 dark:text-slate-200">
                        Mode Dim OLED (Hitam Pekat Malam / Tahajud)
                      </span>
                      <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                        Latar hitam murni agar tidak menyilaukan mata dan lebih hemat baterai.
                      </span>
                    </div>
                    <input
                      type="checkbox"
                      checked={dimOledMode}
                      onChange={(e) => onToggleDimOledMode(e.target.checked)}
                      className="mt-0.5 w-5 h-5 accent-emerald-600 shrink-0"
                    />
                  </label>
                )}
                {onToggleAppHaptics && (
                  <label className="flex items-start justify-between gap-2 pt-2 border-t border-slate-200/70 dark:border-slate-700/60 cursor-pointer min-h-[42px]">
                    <div className="min-w-0">
                      <span className="block text-xs font-bold text-slate-800 dark:text-slate-200">
                        Umpan Balik Getar Halus (Haptic)
                      </span>
                      <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                        Getaran ringan saat menandai sholat selesai, sunnah, atau berpindah tab di perangkat mobile.
                      </span>
                    </div>
                    <input
                      type="checkbox"
                      checked={appHapticsEnabled}
                      onChange={(e) => onToggleAppHaptics(e.target.checked)}
                      className="mt-0.5 w-5 h-5 accent-emerald-600 shrink-0"
                    />
                  </label>
                )}
              </div>

              {/* Data Backup & Restore Strip + In-App APK Update Checker */}
              <div className="space-y-2.5 pt-2 border-t border-slate-200/70 dark:border-slate-700/70">
                {(daysSinceBackup === null || daysSinceBackup >= 7) && (
                  <div className="px-3 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-[11px] font-medium text-amber-800 dark:text-amber-200">
                    {daysSinceBackup === null
                      ? 'Belum pernah dicadangkan — simpan cadangan atau salin Kode Sinkron agar riwayat ibadah aman.'
                      : `Cadangan terakhir ${daysSinceBackup} hari lalu — simpan ulang agar data terbaru tetap aman.`}
                  </div>
                )}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="block text-xs text-slate-600 dark:text-slate-300 font-medium">
                      Cadangkan riwayat ibadah, bookmark &amp; pengaturan
                    </span>
                    <span className="block text-[11px] text-slate-400 dark:text-slate-500 tabular-nums">
                      {isNativeAndroidApk()
                        ? `Versi APK v${appVerInfo.versionName} (code ${appVerInfo.versionCode}) · Update aman`
                        : `Versi v${appVerInfo.versionName} · Mendukung update APK tanpa hapus data`}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <input
                      ref={backupInputRef}
                      type="file"
                      accept=".json,application/json"
                      tabIndex={-1}
                      aria-hidden="true"
                      className="sr-only"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) onImportBackup(f);
                        e.target.value = '';
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => setUpdatePanelOpen((v) => !v)}
                      className="min-h-[38px] px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold flex items-center gap-1.5 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 whitespace-nowrap"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${checkingUpdate ? 'animate-spin' : ''}`} />
                      <span>Cek Update APK</span>
                    </button>
                    <button
                      type="button"
                      onClick={onExportBackup}
                      className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs font-semibold flex items-center gap-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Cadangkan</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => backupInputRef.current?.click()}
                      className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs font-semibold flex items-center gap-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Pulihkan</span>
                    </button>
                    {onCopySyncCode && onRestoreSyncText && (
                      <button
                        type="button"
                        onClick={() => setSyncPanelOpen((v) => !v)}
                        className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap ${
                          syncPanelOpen
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span>Kode Sinkron</span>
                      </button>
                    )}
                  </div>
                </div>

                {onRestoreSyncText && !isNativeAndroidApk() && (
                  <Suspense fallback={<div className="skeleton-shimmer h-16 rounded-xl" />}>
                    <GoogleDriveBackupCard
                      onRestoreBackupText={onRestoreSyncText}
                      onToast={onToast}
                    />
                  </Suspense>
                )}

                {syncPanelOpen && onCopySyncCode && onRestoreSyncText && (
                  <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                        Pindah data antar perangkat tanpa file via Kode Sinkron (MC1)
                      </span>
                      <button
                        type="button"
                        onClick={onCopySyncCode}
                        className="min-h-[34px] px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span>Salin Kode Sinkron</span>
                      </button>
                    </div>
                    <textarea
                      rows={2}
                      value={syncCodeDraft}
                      onChange={(e) => setSyncCodeDraft(e.target.value)}
                      placeholder="Tempel Kode Sinkron (MC1:...) atau JSON cadangan di sini..."
                      className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100 font-mono"
                    />
                    <div className="flex justify-end">
                      <button
                        type="button"
                        disabled={!syncCodeDraft.trim()}
                        onClick={() => {
                          onRestoreSyncText(syncCodeDraft);
                        }}
                        className="min-h-[34px] px-3.5 py-1 rounded-lg bg-slate-800 dark:bg-slate-700 hover:bg-slate-900 disabled:opacity-50 text-white text-xs font-semibold"
                      >
                        Pulihkan Kode
                      </button>
                    </div>
                  </div>
                )}

                {updatePanelOpen && (
                  <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-2">
                    <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                      Sumber Update GitHub (format: username/nama-repo)
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={githubRepo}
                        onChange={(e) => setGithubRepo(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && void handleCheckApkUpdate()}
                        placeholder="misal: fajrul/muslim-companion-apk"
                        className="flex-1 min-w-0 min-h-[38px] px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
                      />
                      <button
                        type="button"
                        disabled={checkingUpdate}
                        onClick={() => void handleCheckApkUpdate()}
                        className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-semibold shrink-0 flex items-center gap-1.5"
                      >
                        {checkingUpdate ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                        <span>Periksa</span>
                      </button>
                    </div>
                    {updateResult && (
                      <div
                        className={`flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg text-xs border ${
                          updateResult.status === 'available'
                            ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-200'
                            : updateResult.status === 'latest'
                              ? 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                              : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300'
                        }`}
                      >
                        <span className="font-medium flex-1 min-w-[160px]">{updateResult.message}</span>
                        {updateResult.downloadUrl && (
                          <button
                            type="button"
                            onClick={() => openExternalUrlSafe(updateResult.downloadUrl!)}
                            className="min-h-[34px] px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold flex items-center gap-1.5 shrink-0"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            <span>{updateResult.actionLabel || 'Unduh APK'}</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">{sourceNote}</p>

      {/* Full 1-Month Prayer Schedule Modal */}
      {monthlyScheduleOpen && monthlyScheduleDays.length > 0 && (
        <div
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Jadwal Sholat 1 Bulan"
          onClick={() => setMonthlyScheduleOpen(false)}
        >
          <div
            className="w-full sm:max-w-2xl max-h-[88vh] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-t-3xl sm:rounded-2xl flex flex-col overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
                  Jadwal Sholat 1 Bulan · {locationName}
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Menampilkan {monthlyScheduleDays.length} hari tersimpan ({regionTimezoneLabel || 'WIB'})
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={async () => {
                    const rows = monthlyScheduleDays.map(
                      (d) =>
                        `${d.dateKey} | Imsak ${d.timings.Imsak} | Subuh ${d.timings.Fajr} | Dzuhur ${d.timings.Dhuhr} | Ashar ${d.timings.Asr} | Maghrib ${d.timings.Maghrib} | Isya ${d.timings.Isha}`
                    );
                    const ok = await copyTextSafe(`Jadwal Sholat 1 Bulan — ${locationName}\n\n${rows.join('\n')}`);
                    onToast(ok ? 'Jadwal 1 bulan disalin' : 'Gagal menyalin jadwal');
                  }}
                  className="min-h-[36px] px-3 rounded-xl bg-emerald-600 text-white text-xs font-semibold inline-flex items-center gap-1"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Salin</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMonthlyScheduleOpen(false)}
                  aria-label="Tutup jadwal 1 bulan"
                  className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <div className="overflow-auto p-3 sm:p-4">
              <table className="w-full text-left border-collapse text-xs tabular-nums">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400">
                    <th className="py-2 pr-2 font-bold">Tanggal</th>
                    <th className="py-2 px-1.5 font-bold">Imsak</th>
                    <th className="py-2 px-1.5 font-bold">Subuh</th>
                    <th className="py-2 px-1.5 font-bold">Dzuhur</th>
                    <th className="py-2 px-1.5 font-bold">Ashar</th>
                    <th className="py-2 px-1.5 font-bold">Maghrib</th>
                    <th className="py-2 pl-1.5 font-bold">Isya</th>
                  </tr>
                </thead>
                <tbody>
                  {monthlyScheduleDays.map((row) => {
                    const todayIso = new Date().toISOString().slice(0, 10);
                    const isTodayRow = row.dateKey === todayIso;
                    return (
                      <tr
                        key={row.dateKey}
                        className={`border-b border-slate-100 dark:border-slate-800 ${
                          isTodayRow ? 'bg-emerald-50 dark:bg-emerald-950/40 font-bold' : ''
                        }`}
                      >
                        <td className="py-2 pr-2 whitespace-nowrap text-slate-700 dark:text-slate-200">
                          {row.dateKey.slice(5)}
                        </td>
                        <td className="py-2 px-1.5 text-slate-600 dark:text-slate-300">{row.timings.Imsak}</td>
                        <td className="py-2 px-1.5 text-slate-800 dark:text-slate-100">{row.timings.Fajr}</td>
                        <td className="py-2 px-1.5 text-slate-800 dark:text-slate-100">{row.timings.Dhuhr}</td>
                        <td className="py-2 px-1.5 text-slate-800 dark:text-slate-100">{row.timings.Asr}</td>
                        <td className="py-2 px-1.5 text-emerald-700 dark:text-emerald-400 font-semibold">
                          {row.timings.Maghrib}
                        </td>
                        <td className="py-2 pl-1.5 text-slate-800 dark:text-slate-100">{row.timings.Isha}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
});
