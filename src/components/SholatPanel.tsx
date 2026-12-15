import React, { useRef, useState } from 'react';
import {
  Bell,
  ChevronDown,
  Copy,
  Download,
  ExternalLink,
  FolderOpen,
  Loader2,
  LocateFixed,
  MapPin,
  RefreshCw,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { AdzanSlotTarget, PrayerKey, PrayerTimings } from '../types/app';
import { fetchAllKemenagCities } from '../utils/indonesiaLocation';
import {
  copyTextSafe,
  getNativeAppVersionInfo,
  isNativeAndroidApk,
  openExternalUrlSafe,
  setNativeAdzanPickTarget,
} from '../utils/notifications';
import { PRAYER_LABELS as SHARED_PRAYER_LABELS } from '../utils/prayerClock';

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
  sourceNote: string;
  timings: PrayerTimings | null;
  nextPrayerKey?: PrayerKey | null;
  selectedPresetValue: string;
  alarmsEnabled: boolean;
  webSoundMode: 'adzan_file' | 'chime' | 'silent';
  adzanVolume: number;
  adzanFileLabel: string;
  hasCustomAdzan: boolean;
  subuhFileLabel: string;
  hasCustomSubuh: boolean;
  adzanPlayingLabel: string | null;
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
  onToast: (msg: string) => void;
}

export const SholatPanel: React.FC<SholatPanelProps> = React.memo(({
  locationName,
  lat,
  lon,
  regionTimezoneLabel,
  gpsLoading = false,
  sourceNote,
  timings,
  nextPrayerKey,
  selectedPresetValue,
  alarmsEnabled,
  webSoundMode,
  adzanVolume,
  adzanFileLabel,
  hasCustomAdzan,
  subuhFileLabel,
  hasCustomSubuh,
  adzanPlayingLabel,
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
  onToast,
}) => {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<SearchResultItem[]>([]);
  const [showResults, setShowResults] = useState(false);
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [syncPanelOpen, setSyncPanelOpen] = useState(false);
  const [syncCodeDraft, setSyncCodeDraft] = useState('');
  const [updatePanelOpen, setUpdatePanelOpen] = useState(false);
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

  const handleSearch = async () => {
    const q = searchQuery.trim();
    if (q.length < 2) {
      onToast('Ketik minimal 2 huruf nama kota/kabupaten/kecamatan.');
      return;
    }
    setSearching(true);
    setShowResults(true);
    const cleanK = q.replace(/^(kabupaten|kab\.?|kota|kecamatan|kec\.?)\s+/i, '').trim();
    const [kr, gr, allCities] = await Promise.allSettled([
      fetch(`https://api.myquran.com/v2/sholat/kota/cari/${encodeURIComponent(cleanK)}`).then((r) => r.json()),
      fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=5&language=id`).then((r) =>
        r.json()
      ),
      fetchAllKemenagCities(),
    ]);

    const items: SearchResultItem[] = [];
    const seenKemenagIds = new Set<string>();
    if (kr.status === 'fulfilled' && kr.value?.status && Array.isArray(kr.value.data)) {
      kr.value.data.slice(0, 8).forEach((c: { id: string; lokasi: string }) => {
        seenKemenagIds.add(c.id);
        items.push({
          kind: 'kemenag',
          id: c.id,
          name: c.lokasi,
          subtitle: 'Data Resmi Bimas Islam Kemenag RI',
        });
      });
    }
    if (allCities.status === 'fulfilled' && Array.isArray(allCities.value)) {
      const needle = cleanK.toUpperCase();
      allCities.value
        .filter((c) => !seenKemenagIds.has(c.id) && c.lokasi.toUpperCase().includes(needle))
        .slice(0, 8)
        .forEach((c) => {
          seenKemenagIds.add(c.id);
          items.push({
            kind: 'kemenag',
            id: c.id,
            name: c.lokasi,
            subtitle: 'Data Resmi Bimas Islam Kemenag RI',
          });
        });
    }
    if (gr.status === 'fulfilled' && Array.isArray(gr.value?.results)) {
      gr.value.results.forEach(
        (p: { name: string; admin1?: string; country?: string; latitude: number; longitude: number }) => {
          const fn = [p.name, p.admin1, p.country].filter(Boolean).join(', ');
          items.push({
            kind: 'coords',
            name: fn,
            subtitle: `Koordinat (${p.latitude.toFixed(3)}, ${p.longitude.toFixed(3)})`,
            lat: p.latitude,
            lon: p.longitude,
          });
        }
      );
    }
    setSearchResults(items);
    setSearching(false);
  };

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

  return (
    <div className="h-full rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 flex flex-col justify-between gap-4 shadow-xs">
      {/* Location Header */}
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

        <div className="flex items-center gap-2 shrink-0">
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
            <span>{gpsLoading ? 'Mencari...' : 'GPS'}</span>
          </button>
        </div>
      </div>

      {/* Location Picker Drawer */}
      {drawerOpen && (
        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2.5">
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
              placeholder="Cari kab/kota/kecamatan (misal: Kumai)"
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
                <div className="p-2 text-xs text-slate-500">Mencari "{searchQuery}"...</div>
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
        </div>
      )}

      {/* 8 Prayer Grid */}
      {!timings ? (
        <div className="p-4 text-sm text-slate-500 text-center">Memuat jadwal sholat...</div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {PRAYER_LABELS.filter((p) => timings[p.key]).map((p) => {
            const isActive = nextPrayerKey === p.key;
            return (
              <div
                key={p.key}
                className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl border transition-colors ${
                  isActive
                    ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-500 dark:border-emerald-500 text-emerald-900 dark:text-emerald-100 ring-1 ring-emerald-500/20'
                    : 'bg-slate-50/90 dark:bg-slate-800/45 border-slate-200/75 dark:border-slate-800 text-slate-900 dark:text-slate-100'
                }`}
              >
                <div className="min-w-0">
                  {isActive && (
                    <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 leading-none mb-0.5">
                      Berikutnya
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
    </div>
  );
});
