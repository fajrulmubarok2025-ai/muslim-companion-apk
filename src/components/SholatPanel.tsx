import React, { useEffect, useRef, useState } from 'react';
import { Bell, Copy, FolderOpen, Loader2, LocateFixed, MapPin, RotateCcw, Search, SlidersHorizontal, Volume2, VolumeX } from 'lucide-react';
import type { PrayerKey, PrayerTimings } from '../types/app';
import { fetchAllKemenagCities } from '../utils/indonesiaLocation';
import { copyTextSafe } from '../utils/notifications';
import { computeNextPrayer, PRAYER_LABELS as SHARED_PRAYER_LABELS } from '../utils/prayerClock';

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

const SholatNextBar: React.FC<{ timings: PrayerTimings | null }> = React.memo(({ timings }) => {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const nextPrayer = computeNextPrayer(timings, now);

  return (
    <div className="flex items-center justify-between gap-2 px-4 py-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60">
      <span className="text-sm text-slate-700 dark:text-slate-200">
        Berikutnya:{' '}
        <strong className="text-emerald-700 dark:text-emerald-400 font-bold">
          {nextPrayer ? nextPrayer.label : '-'}
        </strong>
      </span>
      <span className="text-base font-extrabold tabular-nums text-emerald-700 dark:text-emerald-400">
        {nextPrayer ? nextPrayer.countdown : '--:--:--'}
      </span>
    </div>
  );
});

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
  regionTimezoneLabel?: string;
  gpsLoading?: boolean;
  sourceNote: string;
  timings: PrayerTimings | null;
  nextPrayerKey?: PrayerKey | null;
  selectedPresetValue: string;
  alarmsEnabled: boolean;
  webSoundMode: 'adzan_file' | 'chime' | 'silent';
  adzanFileLabel: string;
  hasCustomAdzan: boolean;
  adzanPlayingLabel: string | null;
  onSelectPreset: (value: string, kemenagQuery: string, label: string) => void;
  onUseGps: () => void;
  onSelectKemenagCity: (cityId: string, name: string) => void;
  onSelectCoords: (lat: number, lon: number, name: string) => void;
  onToggleAlarms: (val: boolean) => void;
  onChangeSoundMode: (mode: 'adzan_file' | 'chime' | 'silent') => void;
  onPickAdzanFile: (file: File) => void;
  onClearAdzanFile: () => void;
  onTestSound: () => void;
  onStopAdzan: () => void;
  onToast: (msg: string) => void;
}

export const SholatPanel: React.FC<SholatPanelProps> = React.memo(({
  locationName,
  regionTimezoneLabel,
  gpsLoading = false,
  sourceNote,
  timings,
  nextPrayerKey,
  selectedPresetValue,
  alarmsEnabled,
  webSoundMode,
  adzanFileLabel,
  hasCustomAdzan,
  adzanPlayingLabel,
  onSelectPreset,
  onUseGps,
  onSelectKemenagCity,
  onSelectCoords,
  onToggleAlarms,
  onChangeSoundMode,
  onPickAdzanFile,
  onClearAdzanFile,
  onTestSound,
  onStopAdzan,
  onToast,
}) => {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<SearchResultItem[]>([]);
  const [showResults, setShowResults] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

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

      {/* Next Prayer Highlight (ticks locally every second) */}
      <SholatNextBar timings={timings} />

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
                className={`flex items-center justify-between px-3.5 py-3 rounded-xl border transition-colors ${
                  isActive
                    ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-500 dark:border-emerald-500 text-emerald-900 dark:text-emerald-100'
                    : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100'
                }`}
              >
                <span className={`text-sm ${isActive ? 'font-bold text-emerald-700 dark:text-emerald-400' : 'font-medium'}`}>
                  {p.label}
                </span>
                <span className="text-sm font-extrabold tabular-nums">{timings[p.key]}</span>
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

      {/* Alarm & Web Audio Config */}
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

          <div className="flex items-center gap-2">
            {timings && (
              <button
                type="button"
                onClick={handleCopySchedule}
                className="min-h-[44px] px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs font-semibold flex items-center gap-1.5 hover:bg-slate-200 dark:hover:bg-slate-700 whitespace-nowrap"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Salin Jadwal</span>
              </button>
            )}
            <button
              type="button"
              onClick={onTestSound}
              className="min-h-[44px] px-3.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs font-semibold flex items-center gap-1.5 hover:bg-slate-200 dark:hover:bg-slate-700 whitespace-nowrap"
            >
              <Bell className="w-3.5 h-3.5" />
              <span>{webSoundMode === 'adzan_file' ? 'Tes Adzan' : 'Tes Notif'}</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            {webSoundMode === 'silent' ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            <span>Nada Web:</span>
          </div>
          <select
            value={webSoundMode}
            onChange={(e) => onChangeSoundMode(e.target.value as 'adzan_file' | 'chime' | 'silent')}
            className="min-h-[44px] px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-900 dark:text-slate-100"
          >
            <option value="adzan_file">Suara Adzan (MP3)</option>
            <option value="chime">Nada Lembut (Bawaan)</option>
            <option value="silent">Tanpa Suara (Notif saja)</option>
          </select>

          {webSoundMode === 'adzan_file' && (
            <div className="flex flex-wrap items-center gap-2 flex-1">
              <input
                ref={fileInputRef}
                type="file"
                accept="audio/*,.mp3,.m4a,.wav,.ogg,.aac"
                tabIndex={-1}
                aria-hidden="true"
                className="sr-only"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) onPickAdzanFile(f);
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="min-h-[44px] px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap"
              >
                <FolderOpen className="w-3.5 h-3.5" />
                <span>Pilih MP3</span>
              </button>
              <span className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-[180px]">
                {adzanFileLabel}
              </span>
              {hasCustomAdzan && (
                <button
                  type="button"
                  onClick={onClearAdzanFile}
                  className="min-h-[44px] px-3 py-1 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 text-xs font-semibold flex items-center gap-1 whitespace-nowrap"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">{sourceNote}</p>
    </div>
  );
});
