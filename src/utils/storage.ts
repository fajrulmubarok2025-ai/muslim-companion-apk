import type {
  DailyIbadahState,
  PrayerTimings,
  PushNotificationEntry,
  SurahDetail,
  WajibPrayerKey,
} from '../types/app';
import { formatDateKey } from './hijriCalendar';

const DEFAULT_PRAYERS_DONE: Record<WajibPrayerKey, boolean> = {
  Fajr: false,
  Dhuhr: false,
  Asr: false,
  Maghrib: false,
  Isha: false,
};

export function loadDailyIbadah(): DailyIbadahState {
  const todayKey = formatDateKey(new Date());
  try {
    const raw = localStorage.getItem('dailyIbadahLog');
    if (raw) {
      const parsed = JSON.parse(raw) as DailyIbadahState;
      if (parsed.dateKey === todayKey) {
        return {
          dateKey: todayKey,
          prayersDone: { ...DEFAULT_PRAYERS_DONE, ...parsed.prayersDone },
          dzikirToday: parsed.dzikirToday || 0,
          quranReadToday: parsed.quranReadToday || 0,
        };
      }
    }
  } catch {
    // ignore corrupted cache
  }
  return {
    dateKey: todayKey,
    prayersDone: { ...DEFAULT_PRAYERS_DONE },
    dzikirToday: 0,
    quranReadToday: 0,
  };
}

export function saveDailyIbadah(state: DailyIbadahState): void {
  try {
    localStorage.setItem('dailyIbadahLog', JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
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

export async function saveCustomAdzanFile(file: File): Promise<{ buffer: ArrayBuffer; mimeType: string }> {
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
      'customAdzan'
    );
    tx.oncomplete = () => res();
    tx.onerror = () => rej(tx.error);
  });
  return { buffer, mimeType };
}

export async function loadSavedAdzanFile(): Promise<{
  name: string;
  type: string;
  buffer?: ArrayBuffer;
  blob?: Blob;
} | null> {
  try {
    const db = await openAdzanDB();
    return await new Promise((res) => {
      const rq = db.transaction('audio', 'readonly').objectStore('audio').get('customAdzan');
      rq.onsuccess = () => res(rq.result || null);
      rq.onerror = () => res(null);
    });
  } catch {
    return null;
  }
}

export async function clearSavedAdzanFile(): Promise<void> {
  try {
    const db = await openAdzanDB();
    await new Promise<void>((res) => {
      const tx = db.transaction('audio', 'readwrite');
      tx.objectStore('audio').delete('customAdzan');
      tx.oncomplete = () => res();
      tx.onerror = () => res();
    });
  } catch {
    // ignore
  }
}
