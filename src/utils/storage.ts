import type {
  AdzanSlotTarget,
  AutoBackupConfig,
  AutoBackupSnapshot,
  DailyIbadahState,
  FamilyCityConfig,
  FavoriteCityPreset,
  FavoriteMosqueEntry,
  FridayChecklistState,
  HomeDomicileLocation,
  IbadahHistoryEntry,
  IqamahOffsets,
  LockscreenWallpaperConfig,
  NightRoutineState,
  PrayerTimings,
  PushNotificationEntry,
  QadhaPuasaTracker,
  QadhaSholatCounts,
  RawatibDailyState,
  RegionalLanguage,
  SedekahAmanahStore,
  SpeechRateOption,
  SunnahIbadahKey,
  SurahDetail,
  TahfidzItem,
  WajibPrayerKey,
  WidgetDisplayPrefs,
} from '../types/app';
import { formatDateKey } from './hijriCalendar';

const DEFAULT_PRAYERS_DONE: Record<WajibPrayerKey, boolean> = {
  Fajr: false,
  Dhuhr: false,
  Asr: false,
  Maghrib: false,
  Isha: false,
};

const DEFAULT_SUNNAH_DONE: Record<SunnahIbadahKey, boolean> = {
  dhuha: false,
  tahajud: false,
  rawatib: false,
  sedekah: false,
};

const HISTORY_STORAGE_KEY = 'ibadahHistoryLog';

function syncHistoryEntry(state: DailyIbadahState): void {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    const map = (raw ? JSON.parse(raw) : {}) as Record<string, IbadahHistoryEntry>;
    const wajibCount = Object.values(state.prayersDone).filter(Boolean).length;
    const sunnahCount = Object.values(state.sunnahDone || DEFAULT_SUNNAH_DONE).filter(Boolean).length;
    map[state.dateKey] = {
      dateKey: state.dateKey,
      wajibCount,
      sunnahCount,
      dzikir: state.dzikirToday,
      quranRead: state.quranReadToday,
    };
    const sortedKeys = Object.keys(map).sort();
    while (sortedKeys.length > 90) {
      const oldest = sortedKeys.shift();
      if (oldest) delete map[oldest];
    }
    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

export function loadDailyIbadah(): DailyIbadahState {
  const todayKey = formatDateKey(new Date());
  try {
    const raw = localStorage.getItem('dailyIbadahLog');
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<DailyIbadahState>;
      if (parsed.dateKey === todayKey) {
        const normalized: DailyIbadahState = {
          dateKey: todayKey,
          prayersDone: { ...DEFAULT_PRAYERS_DONE, ...parsed.prayersDone },
          sunnahDone: { ...DEFAULT_SUNNAH_DONE, ...parsed.sunnahDone },
          dzikirToday: parsed.dzikirToday || 0,
          quranReadToday: parsed.quranReadToday || 0,
        };
        syncHistoryEntry(normalized);
        return normalized;
      }
    }
  } catch {
    // ignore corrupted cache
  }
  const fresh: DailyIbadahState = {
    dateKey: todayKey,
    prayersDone: { ...DEFAULT_PRAYERS_DONE },
    sunnahDone: { ...DEFAULT_SUNNAH_DONE },
    dzikirToday: 0,
    quranReadToday: 0,
  };
  return fresh;
}

export function saveDailyIbadah(state: DailyIbadahState): void {
  try {
    localStorage.setItem('dailyIbadahLog', JSON.stringify(state));
    syncHistoryEntry(state);
  } catch {
    // ignore storage quota errors
  }
}

export function getWeeklyIbadahStats(todayState: DailyIbadahState): {
  days: Array<{ dateKey: string; shortLabel: string; wajibCount: number; isToday: boolean }>;
  streakDays: number;
} {
  let map: Record<string, IbadahHistoryEntry> = {};
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (raw) map = JSON.parse(raw) as Record<string, IbadahHistoryEntry>;
  } catch {
    map = {};
  }

  const todayWajib = Object.values(todayState.prayersDone).filter(Boolean).length;
  map[todayState.dateKey] = {
    dateKey: todayState.dateKey,
    wajibCount: todayWajib,
    sunnahCount: Object.values(todayState.sunnahDone || DEFAULT_SUNNAH_DONE).filter(Boolean).length,
    dzikir: todayState.dzikirToday,
    quranRead: todayState.quranReadToday,
  };

  const dayNames = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
  const now = new Date();
  const days: Array<{ dateKey: string; shortLabel: string; wajibCount: number; isToday: boolean }> = [];

  for (let offset = 6; offset >= 0; offset--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - offset);
    const key = formatDateKey(d);
    const entry = map[key];
    days.push({
      dateKey: key,
      shortLabel: dayNames[d.getDay()],
      wajibCount: entry ? Math.min(5, Math.max(0, entry.wajibCount)) : 0,
      isToday: offset === 0,
    });
  }

  let streakDays = 0;
  const startOffset = todayWajib === 5 ? 0 : 1;
  for (let off = startOffset; off < 45; off++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - off);
    const entry = map[formatDateKey(d)];
    if (entry && entry.wajibCount >= 5) {
      streakDays++;
    } else {
      break;
    }
  }

  return { days, streakDays };
}

export interface MonthlyDayStat {
  dayNum: number;
  dateKey: string;
  wajibCount: number;
  sunnahCount: number;
  dzikir: number;
  quranRead: number;
  isToday: boolean;
  isFuture: boolean;
}

export interface MonthlyIbadahStats {
  year: number;
  month: number;
  monthLabel: string;
  leadingEmptyDays: number;
  days: MonthlyDayStat[];
  perfectDays: number;
  totalWajibDone: number;
  totalWajibPossible: number;
  totalSunnah: number;
  totalDzikir: number;
  totalQuranRead: number;
}

const MONTH_NAMES_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

export function getMonthlyIbadahStats(
  todayState: DailyIbadahState,
  year?: number,
  month?: number
): MonthlyIbadahStats {
  let map: Record<string, IbadahHistoryEntry> = {};
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (raw) map = JSON.parse(raw) as Record<string, IbadahHistoryEntry>;
  } catch {
    map = {};
  }

  const todayWajib = Object.values(todayState.prayersDone).filter(Boolean).length;
  map[todayState.dateKey] = {
    dateKey: todayState.dateKey,
    wajibCount: todayWajib,
    sunnahCount: Object.values(todayState.sunnahDone || DEFAULT_SUNNAH_DONE).filter(Boolean).length,
    dzikir: todayState.dzikirToday,
    quranRead: todayState.quranReadToday,
  };

  const now = new Date();
  const targetYear = year ?? now.getFullYear();
  const targetMonth = month ?? now.getMonth();
  const daysInMonth = new Date(targetYear, targetMonth + 1, 0).getDate();
  const leadingEmptyDays = new Date(targetYear, targetMonth, 1).getDay();

  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const days: MonthlyDayStat[] = [];
  let perfectDays = 0;
  let totalWajibDone = 0;
  let elapsedDays = 0;
  let totalSunnah = 0;
  let totalDzikir = 0;
  let totalQuranRead = 0;

  for (let d = 1; d <= daysInMonth; d++) {
    const cellDate = new Date(targetYear, targetMonth, d);
    const cellMs = cellDate.getTime();
    const isToday = cellMs === todayStart;
    const isFuture = cellMs > todayStart;
    const dateKey = formatDateKey(cellDate);
    const entry = map[dateKey];
    const wajibCount = !isFuture && entry ? Math.min(5, Math.max(0, entry.wajibCount)) : 0;
    const sunnahCount = !isFuture && entry ? Math.max(0, entry.sunnahCount || 0) : 0;
    const dzikir = !isFuture && entry ? Math.max(0, entry.dzikir || 0) : 0;
    const quranRead = !isFuture && entry ? Math.max(0, entry.quranRead || 0) : 0;

    if (!isFuture) {
      elapsedDays++;
      totalWajibDone += wajibCount;
      if (wajibCount >= 5) perfectDays++;
      totalSunnah += sunnahCount;
      totalDzikir += dzikir;
      totalQuranRead += quranRead;
    }

    days.push({
      dayNum: d,
      dateKey,
      wajibCount,
      sunnahCount,
      dzikir,
      quranRead,
      isToday,
      isFuture,
    });
  }

  return {
    year: targetYear,
    month: targetMonth,
    monthLabel: `${MONTH_NAMES_ID[targetMonth]} ${targetYear}`,
    leadingEmptyDays,
    days,
    perfectDays,
    totalWajibDone,
    totalWajibPossible: elapsedDays * 5,
    totalSunnah,
    totalDzikir,
    totalQuranRead,
  };
}

export function loadPushHistory(): PushNotificationEntry[] {
  try {
    const raw = localStorage.getItem('pushNotifHistory');
    return raw ? (JSON.parse(raw) as PushNotificationEntry[]) : [];
  } catch {
    return [];
  }
}

export function savePushHistory(list: PushNotificationEntry[]): void {
  try {
    localStorage.setItem('pushNotifHistory', JSON.stringify(list.slice(0, 30)));
  } catch {
    // ignore
  }
}

export function saveMonthlyScheduleCache(locKey: string, monthMap: Record<string, PrayerTimings>): void {
  try {
    const store = JSON.parse(localStorage.getItem('cachedMonthlySchedules') || '{}') as Record<
      string,
      { updatedAt: number; days: Record<string, PrayerTimings> }
    >;
    store[locKey] = { updatedAt: Date.now(), days: monthMap };
    const keys = Object.keys(store);
    if (keys.length > 3) {
      keys.sort((a, b) => (store[a].updatedAt || 0) - (store[b].updatedAt || 0));
      while (keys.length > 3) {
        const oldest = keys.shift();
        if (oldest) delete store[oldest];
      }
    }
    localStorage.setItem('cachedMonthlySchedules', JSON.stringify(store));
  } catch {
    // ignore
  }
}

export function getMonthlyCachedTimings(locKey: string, dateKey: string): PrayerTimings | null {
  try {
    const store = JSON.parse(localStorage.getItem('cachedMonthlySchedules') || '{}') as Record<
      string,
      { days?: Record<string, PrayerTimings> }
    >;
    return store[locKey]?.days?.[dateKey] || null;
  } catch {
    return null;
  }
}

export function getMonthlyScheduleDaysMap(locKey: string): Record<string, PrayerTimings> | null {
  try {
    const store = JSON.parse(localStorage.getItem('cachedMonthlySchedules') || '{}') as Record<
      string,
      { days?: Record<string, PrayerTimings> }
    >;
    return store[locKey]?.days || null;
  } catch {
    return null;
  }
}

function openQuranDB(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    if (!('indexedDB' in window)) return rej(new Error('No IDB'));
    const rq = indexedDB.open('QuranOfflineDB', 1);
    rq.onupgradeneeded = () => {
      const db = rq.result;
      if (!db.objectStoreNames.contains('surahs')) db.createObjectStore('surahs', { keyPath: 'nomor' });
      if (!db.objectStoreNames.contains('tafsir')) db.createObjectStore('tafsir', { keyPath: 'nomor' });
    };
    rq.onsuccess = () => res(rq.result);
    rq.onerror = () => rej(rq.error);
  });
}

export async function idbGetSurah(nomor: number): Promise<SurahDetail | null> {
  try {
    const db = await openQuranDB();
    return await new Promise((r) => {
      const rq = db.transaction('surahs', 'readonly').objectStore('surahs').get(nomor);
      rq.onsuccess = () => r((rq.result as SurahDetail) || null);
      rq.onerror = () => r(null);
    });
  } catch {
    return null;
  }
}

export async function idbPutSurah(data: SurahDetail): Promise<void> {
  try {
    const db = await openQuranDB();
    await new Promise<void>((r) => {
      const tx = db.transaction('surahs', 'readwrite');
      tx.objectStore('surahs').put(data);
      tx.oncomplete = () => r();
      tx.onerror = () => r();
    });
  } catch {
    // ignore
  }
}

export async function idbGetTafsir(
  nomor: number
): Promise<{ nomor: number; tafsir: Array<{ ayat: number; teks: string }> } | null> {
  try {
    const db = await openQuranDB();
    return await new Promise((r) => {
      const rq = db.transaction('tafsir', 'readonly').objectStore('tafsir').get(nomor);
      rq.onsuccess = () => r(rq.result || null);
      rq.onerror = () => r(null);
    });
  } catch {
    return null;
  }
}

export async function idbPutTafsir(data: {
  nomor: number;
  tafsir: Array<{ ayat: number; teks: string }>;
}): Promise<void> {
  try {
    const db = await openQuranDB();
    await new Promise<void>((r) => {
      const tx = db.transaction('tafsir', 'readwrite');
      tx.objectStore('tafsir').put(data);
      tx.oncomplete = () => r();
      tx.onerror = () => r();
    });
  } catch {
    // ignore
  }
}

export async function getCachedSurahIds(): Promise<Set<number>> {
  try {
    const db = await openQuranDB();
    const keys = await new Promise<number[]>((r) => {
      const rq = db.transaction('surahs', 'readonly').objectStore('surahs').getAllKeys();
      rq.onsuccess = () => r((rq.result as number[]) || []);
      rq.onerror = () => r([]);
    });
    return new Set(keys);
  } catch {
    return new Set();
  }
}

export async function getAllCachedSurahs(): Promise<SurahDetail[]> {
  try {
    const db = await openQuranDB();
    const rows = await new Promise<SurahDetail[]>((r) => {
      const rq = db.transaction('surahs', 'readonly').objectStore('surahs').getAll();
      rq.onsuccess = () => r((rq.result as SurahDetail[]) || []);
      rq.onerror = () => r([]);
    });
    return rows.sort((a, b) => a.nomor - b.nomor);
  } catch {
    return [];
  }
}

function openAdzanDB(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    if (!('indexedDB' in window)) return rej(new Error('No IndexedDB'));
    const req = indexedDB.open('AdzanAudioDB', 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains('audio')) {
        req.result.createObjectStore('audio');
      }
    };
    req.onsuccess = () => res(req.result);
    req.onerror = () => rej(req.error);
  });
}

function slotKey(slot: AdzanSlotTarget): string {
  return slot === 'subuh' ? 'customAdzanSubuh' : 'customAdzan';
}

export function inferAudioMimeType(fileName: string, rawType?: string): string {
  if (rawType && rawType.startsWith('audio/') && rawType !== 'audio/mp3') return rawType;
  const lower = fileName.toLowerCase();
  if (lower.endsWith('.mp3')) return 'audio/mpeg';
  if (lower.endsWith('.m4a') || lower.endsWith('.mp4')) return 'audio/mp4';
  if (lower.endsWith('.ogg') || lower.endsWith('.opus')) return 'audio/ogg';
  if (lower.endsWith('.wav')) return 'audio/wav';
  if (lower.endsWith('.aac')) return 'audio/aac';
  if (lower.endsWith('.flac')) return 'audio/flac';
  if (lower.endsWith('.webm')) return 'audio/webm';
  return 'audio/mpeg';
}

export async function saveCustomAdzanFile(
  file: File,
  slot: AdzanSlotTarget = 'regular'
): Promise<{ buffer: ArrayBuffer; mimeType: string }> {
  const buffer = await file.arrayBuffer();
  if (!buffer || buffer.byteLength === 0) {
    throw new Error('File audio kosong atau tidak dapat dibaca');
  }
  const mimeType = inferAudioMimeType(file.name, file.type);
  const db = await openAdzanDB();
  await new Promise<void>((res, rej) => {
    const tx = db.transaction('audio', 'readwrite');
    tx.objectStore('audio').put(
      { name: file.name, type: mimeType, buffer },
      slotKey(slot)
    );
    tx.oncomplete = () => res();
    tx.onerror = () => rej(tx.error);
  });
  return { buffer, mimeType };
}

export async function loadSavedAdzanFile(slot: AdzanSlotTarget = 'regular'): Promise<{
  name: string;
  type: string;
  buffer?: ArrayBuffer;
  blob?: Blob;
} | null> {
  try {
    const db = await openAdzanDB();
    return await new Promise((res) => {
      const rq = db.transaction('audio', 'readonly').objectStore('audio').get(slotKey(slot));
      rq.onsuccess = () => res(rq.result || null);
      rq.onerror = () => res(null);
    });
  } catch {
    return null;
  }
}

export async function clearSavedAdzanFile(slot: AdzanSlotTarget = 'regular'): Promise<void> {
  try {
    const db = await openAdzanDB();
    await new Promise<void>((res) => {
      const tx = db.transaction('audio', 'readwrite');
      tx.objectStore('audio').delete(slotKey(slot));
      tx.oncomplete = () => res();
      tx.onerror = () => res();
    });
  } catch {
    // ignore
  }
}

const BACKUP_KEYS = [
  'userName',
  'hijriOffset',
  'appThemeMode',
  'widgetTheme',
  'widgetDisplayPrefs',
  'dailyIbadahLog',
  HISTORY_STORAGE_KEY,
  'quranLastRead',
  'quranFavoriteAyats',
  'quranCompletedJuz',
  'quranJuzProgress',
  'quranLastJuzNum',
  'quranSettings',
  'quranDailyTarget',
  'tasbihCount',
  'tasbihRound',
  'tasbihTotal',
  'tasbihTarget',
  'tasbihPhrase',
  'tasbihVibrate',
  'dzikirAudioCue',
  'dzikirSensitivity',
  'alarmsEnabled',
  'preAdzanMinutes',
  'webSoundMode',
  'adzanVolume',
  'extraRemindersConfig',
  'prayerSoundOverrides',
  'savedLocation',
  'homeDomicileLocation',
  'autoGpsEnabled',
  'favoriteCitiesList',
  'qadhaPuasaTracker',
  'sedekahAmanahData',
  'fridayChecklistData',
  'quranAyatNotes',
  'quranKhatamPlan',
  'appFontScale',
  'appAccentTheme',
  'prayerTimeOffsets',
  'dimOledMode',
  'zakatHaulDate',
  'quranKhatamStartAt',
  'tasbihSoundStyle',
  'simpleHomeMode',
  'compactHomeTrackers',
  'appHapticsEnabled',
  'githubUpdateRepo',
  'customKajianList',
  'savedKajianVideos',
  'pinnedTvIds',
  'pushNotifHistory',
  'lockscreenWisdomConfig',
  'lockscreenWallpaperConfig',
  'haditsArbainReadNums',
  'haditsArbainBookmarkedNums',
  'muhasabahJournalEntries',
  'ramadhanChecklistLog',
  'silaturahmiContacts',
  'communityAgendaList',
] as const;

export function loadQadhaPuasa(): QadhaPuasaTracker {
  try {
    const raw = localStorage.getItem('qadhaPuasaTracker');
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<QadhaPuasaTracker>;
      return {
        remaining: Math.max(0, Math.round(Number(parsed.remaining || 0))),
        completed: Math.max(0, Math.round(Number(parsed.completed || 0))),
        updatedAt: Number(parsed.updatedAt || Date.now()),
      };
    }
  } catch {
    // ignore
  }
  return { remaining: 0, completed: 0, updatedAt: Date.now() };
}

export function saveQadhaPuasa(next: QadhaPuasaTracker): void {
  try {
    localStorage.setItem('qadhaPuasaTracker', JSON.stringify(next));
  } catch {
    // ignore
  }
}

export function loadFavoriteCities(): FavoriteCityPreset[] {
  try {
    const raw = localStorage.getItem('favoriteCitiesList');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed as FavoriteCityPreset[];
    }
  } catch {
    // ignore
  }
  return [];
}

export function saveFavoriteCities(list: FavoriteCityPreset[]): void {
  try {
    localStorage.setItem('favoriteCitiesList', JSON.stringify(list.slice(0, 8)));
  } catch {
    // ignore
  }
}

export function loadAyatNotes(): Record<string, string> {
  try {
    const raw = localStorage.getItem('quranAyatNotes');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') return parsed as Record<string, string>;
    }
  } catch {
    // ignore
  }
  return {};
}

export function saveAyatNotes(notes: Record<string, string>): void {
  try {
    localStorage.setItem('quranAyatNotes', JSON.stringify(notes));
  } catch {
    // ignore
  }
}

export const LAST_BACKUP_STORAGE_KEY = 'lastBackupAt';

export function markBackupExported(): number {
  const now = Date.now();
  try {
    localStorage.setItem(LAST_BACKUP_STORAGE_KEY, String(now));
  } catch {
    // ignore
  }
  return now;
}

export function getDaysSinceLastBackup(): number | null {
  try {
    const raw = localStorage.getItem(LAST_BACKUP_STORAGE_KEY);
    if (!raw) return null;
    const ts = Number(raw);
    if (!Number.isFinite(ts) || ts <= 0) return null;
    return Math.floor((Date.now() - ts) / 86_400_000);
  } catch {
    return null;
  }
}

export function buildAppBackupJson(): string {
  const data: Record<string, string> = {};
  for (const key of BACKUP_KEYS) {
    const val = localStorage.getItem(key);
    if (val !== null) data[key] = val;
  }
  return JSON.stringify(
    {
      app: 'Muslim Companion',
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      data,
    },
    null,
    2
  );
}

export function buildCompactSyncCode(): string {
  const data: Record<string, string> = {};
  for (const key of BACKUP_KEYS) {
    const val = localStorage.getItem(key);
    if (val !== null) data[key] = val;
  }
  const raw = JSON.stringify({
    app: 'Muslim Companion',
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    data,
  });
  const bytes = new TextEncoder().encode(raw);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return `MC1:${btoa(bin)}`;
}

export function restoreAppBackupJson(rawText: string): { restoredKeys: number } {
  let jsonText = rawText.trim();
  if (jsonText.startsWith('MC1:')) {
    try {
      const b64 = jsonText.slice(4).trim();
      const bin = atob(b64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      jsonText = new TextDecoder().decode(bytes);
    } catch {
      throw new Error('Kode sinkron tidak valid atau rusak.');
    }
  }
  const parsed = JSON.parse(jsonText) as {
    app?: string;
    data?: Record<string, unknown>;
  };
  if (!parsed || parsed.app !== 'Muslim Companion' || !parsed.data || typeof parsed.data !== 'object') {
    throw new Error('Format file cadangan Muslim Companion tidak valid.');
  }
  const allowed = new Set<string>(BACKUP_KEYS);
  let restoredKeys = 0;
  for (const [k, v] of Object.entries(parsed.data)) {
    if (allowed.has(k) && typeof v === 'string') {
      localStorage.setItem(k, v);
      restoredKeys++;
    }
  }
  if (restoredKeys === 0) {
    throw new Error('File cadangan tidak berisi data yang dapat dipulihkan.');
  }
  return { restoredKeys };
}

export const DEFAULT_WIDGET_DISPLAY_PREFS: WidgetDisplayPrefs = {
  opacity: 1,
  fontScale: 'normal',
  showWeather: true,
  showPasaran: true,
  highContrast: false,
  regionalLanguage: 'id',
  speechRate: 1,
};

export function loadWidgetDisplayPrefs(): WidgetDisplayPrefs {
  try {
    const raw = localStorage.getItem('widgetDisplayPrefs');
    if (raw) {
      const p = JSON.parse(raw) as Partial<WidgetDisplayPrefs>;
      const fs =
        p.fontScale === 'large' || p.fontScale === 'xlarge' ? p.fontScale : 'normal';
      const allowedLangs: RegionalLanguage[] = ['id', 'jw', 'su', 'ms', 'bnj', 'bug'];
      const rl: RegionalLanguage = allowedLangs.includes(p.regionalLanguage as RegionalLanguage)
        ? (p.regionalLanguage as RegionalLanguage)
        : 'id';
      const sr: SpeechRateOption =
        p.speechRate === 0.8 || p.speechRate === 1.2 ? p.speechRate : 1;
      return {
        opacity:
          typeof p.opacity === 'number' && Number.isFinite(p.opacity)
            ? Math.min(1, Math.max(0.55, p.opacity))
            : 1,
        fontScale: fs,
        showWeather: typeof p.showWeather === 'boolean' ? p.showWeather : true,
        showPasaran: typeof p.showPasaran === 'boolean' ? p.showPasaran : true,
        highContrast: Boolean(p.highContrast),
        regionalLanguage: rl,
        speechRate: sr,
      };
    }
  } catch {
    // ignore
  }
  return { ...DEFAULT_WIDGET_DISPLAY_PREFS };
}

export function saveWidgetDisplayPrefs(prefs: WidgetDisplayPrefs): void {
  try {
    localStorage.setItem('widgetDisplayPrefs', JSON.stringify(prefs));
  } catch {
    // ignore
  }
}

export function loadFamilyCityConfig(): FamilyCityConfig | null {
  try {
    const raw = localStorage.getItem('familyCityConfig');
    if (!raw) return null;
    const p = JSON.parse(raw) as Partial<FamilyCityConfig>;
    if (typeof p.lat === 'number' && typeof p.lon === 'number' && typeof p.name === 'string' && p.name.trim()) {
      return {
        name: p.name.trim(),
        lat: p.lat,
        lon: p.lon,
        timezoneLabel: typeof p.timezoneLabel === 'string' ? p.timezoneLabel : 'WIB',
      };
    }
  } catch {
    // ignore
  }
  return null;
}

export function saveFamilyCityConfig(cfg: FamilyCityConfig | null): void {
  try {
    if (!cfg) localStorage.removeItem('familyCityConfig');
    else localStorage.setItem('familyCityConfig', JSON.stringify(cfg));
  } catch {
    // ignore
  }
}

export function loadFamilyCities(): FamilyCityConfig[] {
  try {
    const raw = localStorage.getItem('familyCitiesList');
    if (raw) {
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) {
        const clean = arr
          .filter(
            (p): p is FamilyCityConfig =>
              p &&
              typeof p.name === 'string' &&
              p.name.trim().length > 0 &&
              typeof p.lat === 'number' &&
              typeof p.lon === 'number'
          )
          .slice(0, 3)
          .map((p) => ({
            name: p.name.trim(),
            lat: p.lat,
            lon: p.lon,
            timezoneLabel: typeof p.timezoneLabel === 'string' ? p.timezoneLabel : 'WIB',
          }));
        if (clean.length > 0) return clean;
      }
    }
  } catch {
    // ignore
  }
  const legacy = loadFamilyCityConfig();
  if (legacy) return [legacy];
  return [{ name: 'Makkah', lat: 21.4225, lon: 39.8262, timezoneLabel: 'AST' }];
}

export function saveFamilyCities(cities: FamilyCityConfig[]): void {
  const safe = cities.slice(0, 3);
  try {
    localStorage.setItem('familyCitiesList', JSON.stringify(safe));
    saveFamilyCityConfig(safe[0] || null);
  } catch {
    // ignore
  }
}

export const DEFAULT_IQAMAH_OFFSETS: IqamahOffsets = {
  Fajr: 12,
  Dhuhr: 10,
  Asr: 10,
  Maghrib: 7,
  Isha: 10,
};

export function loadIqamahOffsets(): IqamahOffsets {
  try {
    const raw = localStorage.getItem('iqamahOffsetsConfig');
    if (raw) {
      const p = JSON.parse(raw) as Partial<IqamahOffsets>;
      const clamp = (v: unknown, def: number) => {
        const n = Number(v);
        return Number.isFinite(n) ? Math.min(30, Math.max(0, Math.round(n))) : def;
      };
      return {
        Fajr: clamp(p.Fajr, DEFAULT_IQAMAH_OFFSETS.Fajr),
        Dhuhr: clamp(p.Dhuhr, DEFAULT_IQAMAH_OFFSETS.Dhuhr),
        Asr: clamp(p.Asr, DEFAULT_IQAMAH_OFFSETS.Asr),
        Maghrib: clamp(p.Maghrib, DEFAULT_IQAMAH_OFFSETS.Maghrib),
        Isha: clamp(p.Isha, DEFAULT_IQAMAH_OFFSETS.Isha),
      };
    }
  } catch {
    // ignore
  }
  return { ...DEFAULT_IQAMAH_OFFSETS };
}

export function saveIqamahOffsets(offsets: IqamahOffsets): void {
  try {
    localStorage.setItem('iqamahOffsetsConfig', JSON.stringify(offsets));
  } catch {
    // ignore
  }
}

export function loadAutoBackupConfig(): AutoBackupConfig {
  try {
    const raw = localStorage.getItem('autoBackupConfig');
    if (raw) {
      const p = JSON.parse(raw) as Partial<AutoBackupConfig>;
      const interval: 1 | 7 | 30 =
        p.intervalDays === 1 || p.intervalDays === 30 ? p.intervalDays : 7;
      return {
        enabled: Boolean(p.enabled),
        intervalDays: interval,
        lastAutoBackupAt: typeof p.lastAutoBackupAt === 'number' ? p.lastAutoBackupAt : 0,
      };
    }
  } catch {
    // ignore
  }
  return { enabled: false, intervalDays: 7, lastAutoBackupAt: 0 };
}

export function saveAutoBackupConfig(cfg: AutoBackupConfig): void {
  try {
    localStorage.setItem('autoBackupConfig', JSON.stringify(cfg));
  } catch {
    // ignore
  }
}

export function loadAutoBackupSnapshots(): AutoBackupSnapshot[] {
  try {
    const raw = localStorage.getItem('autoBackupSnapshots');
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? (arr as AutoBackupSnapshot[]) : [];
  } catch {
    return [];
  }
}

export function saveAutoBackupSnapshot(json: string): AutoBackupSnapshot[] {
  const snap: AutoBackupSnapshot = {
    id: `auto-${Date.now()}`,
    createdAt: Date.now(),
    sizeBytes: json.length,
    json,
  };
  const next = [snap, ...loadAutoBackupSnapshots()].slice(0, 3);
  try {
    localStorage.setItem('autoBackupSnapshots', JSON.stringify(next));
  } catch {
    // ignore quota exceeded
  }
  return next;
}

export const DEFAULT_LOCKSCREEN_WALLPAPER_CONFIG: LockscreenWallpaperConfig = {
  enabled: false,
  scene: 'auto',
  showWisdom: true,
  showSchedule: true,
  showSunnahStrip: true,
  showLocationBadge: true,
  showRamadhanBadge: true,
  layoutStyle: 'centered',
  applyTarget: 'lock',
  autoRestore: true,
  safeZonePreset: 'default',
  showTomorrowAfterIsha: true,
  weatherAdaptive: true,
  personalNote: '',
  slideshowEnabled: false,
  lowBatteryGuard: true,
  overlayDim: 0.45,
};

export function loadLockscreenWallpaperConfig(): LockscreenWallpaperConfig {
  try {
    const raw = localStorage.getItem('lockscreenWallpaperConfig');
    if (raw) {
      const p = JSON.parse(raw) as Partial<LockscreenWallpaperConfig>;
      const validScenes = new Set(['auto', 'sunset', 'night', 'dawn', 'emerald', 'ramadhan', 'oled']);
      const validSafeZones = new Set(['default', 'samsung', 'xiaomi', 'pixel']);
      return {
        enabled: typeof p.enabled === 'boolean' ? p.enabled : false,
        scene:
          typeof p.scene === 'string' && validScenes.has(p.scene)
            ? (p.scene as LockscreenWallpaperConfig['scene'])
            : 'auto',
        showWisdom: typeof p.showWisdom === 'boolean' ? p.showWisdom : true,
        showSchedule: typeof p.showSchedule === 'boolean' ? p.showSchedule : true,
        showSunnahStrip: typeof p.showSunnahStrip === 'boolean' ? p.showSunnahStrip : true,
        showLocationBadge: typeof p.showLocationBadge === 'boolean' ? p.showLocationBadge : true,
        showRamadhanBadge: typeof p.showRamadhanBadge === 'boolean' ? p.showRamadhanBadge : true,
        layoutStyle: p.layoutStyle === 'left' ? 'left' : 'centered',
        applyTarget: p.applyTarget === 'both' ? 'both' : 'lock',
        autoRestore: typeof p.autoRestore === 'boolean' ? p.autoRestore : true,
        safeZonePreset:
          typeof p.safeZonePreset === 'string' && validSafeZones.has(p.safeZonePreset)
            ? (p.safeZonePreset as LockscreenWallpaperConfig['safeZonePreset'])
            : 'default',
        showTomorrowAfterIsha:
          typeof p.showTomorrowAfterIsha === 'boolean' ? p.showTomorrowAfterIsha : true,
        weatherAdaptive: typeof p.weatherAdaptive === 'boolean' ? p.weatherAdaptive : true,
        personalNote: typeof p.personalNote === 'string' ? p.personalNote.slice(0, 80) : '',
        slideshowEnabled: typeof p.slideshowEnabled === 'boolean' ? p.slideshowEnabled : false,
        lowBatteryGuard: typeof p.lowBatteryGuard === 'boolean' ? p.lowBatteryGuard : true,
        overlayDim:
          typeof p.overlayDim === 'number' && Number.isFinite(p.overlayDim)
            ? Math.min(0.7, Math.max(0.15, p.overlayDim))
            : 0.45,
      };
    }
  } catch {
    // ignore
  }
  return { ...DEFAULT_LOCKSCREEN_WALLPAPER_CONFIG };
}

export function saveLockscreenWallpaperConfig(cfg: LockscreenWallpaperConfig): void {
  try {
    localStorage.setItem('lockscreenWallpaperConfig', JSON.stringify(cfg));
  } catch {
    // ignore
  }
}

export function loadCustomLockscreenPhoto(): string {
  try {
    return localStorage.getItem('lockscreenWallpaperPhoto') || '';
  } catch {
    return '';
  }
}

export function saveCustomLockscreenPhoto(dataUrl: string): boolean {
  try {
    if (!dataUrl) {
      localStorage.removeItem('lockscreenWallpaperPhoto');
    } else {
      localStorage.setItem('lockscreenWallpaperPhoto', dataUrl);
    }
    return true;
  } catch {
    return false;
  }
}

export function loadLockscreenSlideshowPhotos(): string[] {
  try {
    const raw = localStorage.getItem('lockscreenSlideshowPhotos');
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((x): x is string => typeof x === 'string' && x.length > 0).slice(0, 5);
  } catch {
    return [];
  }
}

export function saveLockscreenSlideshowPhotos(photos: string[]): boolean {
  try {
    const clean = photos.filter((x) => typeof x === 'string' && x.length > 0).slice(0, 5);
    if (clean.length === 0) {
      localStorage.removeItem('lockscreenSlideshowPhotos');
    } else {
      localStorage.setItem('lockscreenSlideshowPhotos', JSON.stringify(clean));
    }
    return true;
  } catch {
    return false;
  }
}

export function loadHomeDomicile(): HomeDomicileLocation | null {
  try {
    const raw = localStorage.getItem('homeDomicileLocation');
    if (!raw) return null;
    const p = JSON.parse(raw) as Partial<HomeDomicileLocation>;
    if (typeof p.lat === 'number' && typeof p.lon === 'number' && p.name) {
      return {
        lat: p.lat,
        lon: p.lon,
        name: p.name,
        updatedAt: Number(p.updatedAt || Date.now()),
      };
    }
  } catch {
    // ignore
  }
  return null;
}

export function saveHomeDomicile(loc: HomeDomicileLocation | null): void {
  try {
    if (!loc) localStorage.removeItem('homeDomicileLocation');
    else localStorage.setItem('homeDomicileLocation', JSON.stringify(loc));
  } catch {
    // ignore
  }
}

export function loadSedekahAmanah(): SedekahAmanahStore {
  const fallback: SedekahAmanahStore = {
    monthlyTarget: 300000,
    sedekahLogs: [],
    amanahList: [],
  };
  try {
    const raw = localStorage.getItem('sedekahAmanahData');
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<SedekahAmanahStore>;
    return {
      monthlyTarget:
        typeof parsed.monthlyTarget === 'number' && parsed.monthlyTarget >= 0
          ? parsed.monthlyTarget
          : 300000,
      sedekahLogs: Array.isArray(parsed.sedekahLogs) ? parsed.sedekahLogs : [],
      amanahList: Array.isArray(parsed.amanahList) ? parsed.amanahList : [],
    };
  } catch {
    return fallback;
  }
}

export function saveSedekahAmanah(store: SedekahAmanahStore): void {
  try {
    localStorage.setItem(
      'sedekahAmanahData',
      JSON.stringify({
        monthlyTarget: store.monthlyTarget,
        sedekahLogs: store.sedekahLogs.slice(0, 120),
        amanahList: store.amanahList.slice(0, 80),
      })
    );
  } catch {
    // ignore
  }
}

export function loadFridayChecklist(dateKey: string): FridayChecklistState {
  try {
    const raw = localStorage.getItem('fridayChecklistData');
    if (raw) {
      const p = JSON.parse(raw) as Partial<FridayChecklistState>;
      if (p.dateKey === dateKey && Array.isArray(p.doneIds)) {
        return { dateKey, doneIds: p.doneIds.filter((x): x is string => typeof x === 'string') };
      }
    }
  } catch {
    // ignore
  }
  return { dateKey, doneIds: [] };
}

export function saveFridayChecklist(state: FridayChecklistState): void {
  try {
    localStorage.setItem('fridayChecklistData', JSON.stringify(state));
  } catch {
    // ignore
  }
}

export function loadQadhaSholat(): QadhaSholatCounts {
  const def: QadhaSholatCounts = { Fajr: 0, Dhuhr: 0, Asr: 0, Maghrib: 0, Isha: 0 };
  try {
    const raw = localStorage.getItem('qadhaSholatCounts');
    if (!raw) return def;
    const p = JSON.parse(raw) as Partial<QadhaSholatCounts>;
    return {
      Fajr: Math.max(0, Number(p.Fajr || 0)),
      Dhuhr: Math.max(0, Number(p.Dhuhr || 0)),
      Asr: Math.max(0, Number(p.Asr || 0)),
      Maghrib: Math.max(0, Number(p.Maghrib || 0)),
      Isha: Math.max(0, Number(p.Isha || 0)),
    };
  } catch {
    return def;
  }
}

export function saveQadhaSholat(counts: QadhaSholatCounts): void {
  try {
    localStorage.setItem('qadhaSholatCounts', JSON.stringify(counts));
  } catch {
    // ignore
  }
}

export function loadRawatibState(dateKey: string): RawatibDailyState {
  try {
    const raw = localStorage.getItem('rawatibDailyState');
    if (raw) {
      const p = JSON.parse(raw) as Partial<RawatibDailyState>;
      if (p.dateKey === dateKey && p.slotsDone && typeof p.slotsDone === 'object') {
        return { dateKey, slotsDone: p.slotsDone };
      }
    }
  } catch {
    // ignore
  }
  return { dateKey, slotsDone: {} };
}

export function saveRawatibState(state: RawatibDailyState): void {
  try {
    localStorage.setItem('rawatibDailyState', JSON.stringify(state));
    const histRaw = localStorage.getItem('rawatibWeeklyLog');
    const hist = (histRaw ? JSON.parse(histRaw) : {}) as Record<string, number>;
    const countMap: Record<string, number> = {
      q_subuh: 2,
      q_dzuhur: 4,
      b_dzuhur: 2,
      b_maghrib: 2,
      b_isya: 2,
    };
    let totalRakaat = 0;
    for (const [k, v] of Object.entries(state.slotsDone)) {
      if (v) totalRakaat += countMap[k] || 2;
    }
    hist[state.dateKey] = totalRakaat;
    const keys = Object.keys(hist).sort();
    while (keys.length > 30) {
      const old = keys.shift();
      if (old) delete hist[old];
    }
    localStorage.setItem('rawatibWeeklyLog', JSON.stringify(hist));
  } catch {
    // ignore
  }
}

export function loadRawatibWeeklyHistory(): Record<string, number> {
  try {
    const raw = localStorage.getItem('rawatibWeeklyLog');
    return raw ? (JSON.parse(raw) as Record<string, number>) : {};
  } catch {
    return {};
  }
}

export function loadNightRoutine(dateKey: string): NightRoutineState {
  try {
    const raw = localStorage.getItem('nightRoutineState');
    if (raw) {
      const p = JSON.parse(raw) as Partial<NightRoutineState>;
      if (p.dateKey === dateKey) {
        return {
          dateKey,
          doneIds: Array.isArray(p.doneIds) ? p.doneIds : [],
          qulCounts: p.qulCounts && typeof p.qulCounts === 'object' ? p.qulCounts : {},
          tasbihFatimah: Number(p.tasbihFatimah || 0),
        };
      }
    }
  } catch {
    // ignore
  }
  return { dateKey, doneIds: [], qulCounts: {}, tasbihFatimah: 0 };
}

export function saveNightRoutine(state: NightRoutineState): void {
  try {
    localStorage.setItem('nightRoutineState', JSON.stringify(state));
  } catch {
    // ignore
  }
}

export function loadFavoriteMosques(): FavoriteMosqueEntry[] {
  try {
    const raw = localStorage.getItem('favoriteMosquesList');
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as FavoriteMosqueEntry[]) : [];
  } catch {
    return [];
  }
}

export function saveFavoriteMosques(list: FavoriteMosqueEntry[]): void {
  try {
    localStorage.setItem('favoriteMosquesList', JSON.stringify(list.slice(0, 20)));
  } catch {
    // ignore
  }
}

export function loadTahfidzList(): TahfidzItem[] {
  try {
    const raw = localStorage.getItem('quranTahfidzTracker');
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as TahfidzItem[]) : [];
  } catch {
    return [];
  }
}

export function saveTahfidzList(list: TahfidzItem[]): void {
  try {
    localStorage.setItem('quranTahfidzTracker', JSON.stringify(list.slice(0, 120)));
  } catch {
    // ignore
  }
}

export function loadVocabMastered(): string[] {
  try {
    const raw = localStorage.getItem('quranVocabMastered');
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as string[]) : [];
  } catch {
    return [];
  }
}

export function saveVocabMastered(ids: string[]): void {
  try {
    localStorage.setItem('quranVocabMastered', JSON.stringify(ids));
  } catch {
    // ignore
  }
}


