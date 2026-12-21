import type { NextPrayerInfo, PrayerKey, PrayerTimings, WajibPrayerKey } from '../types/app';

export const WAJIB_KEYS: WajibPrayerKey[] = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];
export const NON_ADZAN_KEYS: PrayerKey[] = ['Imsak', 'Sunrise', 'Dhuha'];

export const PRAYER_LABELS: Array<{ key: PrayerKey; label: string }> = [
  { key: 'Imsak', label: 'Imsak' },
  { key: 'Fajr', label: 'Subuh' },
  { key: 'Sunrise', label: 'Terbit' },
  { key: 'Dhuha', label: 'Dhuha' },
  { key: 'Dhuhr', label: 'Dzuhur' },
  { key: 'Asr', label: 'Ashar' },
  { key: 'Maghrib', label: 'Maghrib' },
  { key: 'Isha', label: 'Isya' },
];

export function isValidHHMM(s: unknown): s is string {
  return /^\d{1,2}:\d{2}$/.test(String(s || ''));
}

export function cleanTimeStr(val: unknown): string {
  return String(val || '').split(' ')[0].slice(0, 5);
}

export function addMinutesToHHMM(hhmm: string, mins: number): string {
  if (!isValidHHMM(hhmm)) return '--:--';
  const [h, m] = hhmm.split(':').map(Number);
  const t = (h * 60 + m + mins + 1440) % 1440;
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
}

export function applyPrayerOffsets(
  raw: PrayerTimings | null,
  offsets?: Partial<Record<PrayerKey, number>>
): PrayerTimings | null {
  if (!raw) return null;
  if (!offsets) return raw;
  const keys = Object.keys(raw) as PrayerKey[];
  let changed = false;
  const out = { ...raw };
  for (const k of keys) {
    const delta = Math.max(-5, Math.min(5, Math.round(Number(offsets[k] || 0))));
    if (delta !== 0 && isValidHHMM(raw[k])) {
      out[k] = addMinutesToHHMM(raw[k], delta);
      changed = true;
    }
  }
  return changed ? out : raw;
}

export function getTimezoneLabel(): string {
  const m = -new Date().getTimezoneOffset();
  return m === 420 ? 'WIB' : m === 480 ? 'WITA' : m === 540 ? 'WIT' : '';
}

export function computeNextPrayer(
  timings: PrayerTimings | null,
  now: Date
): NextPrayerInfo | null {
  if (!timings) return null;
  const nowSec = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();

  let nextKey: WajibPrayerKey = 'Fajr';
  let isTomorrow = true;
  let prevKey: WajibPrayerKey = 'Isha';

  for (let i = 0; i < WAJIB_KEYS.length; i++) {
    const k = WAJIB_KEYS[i];
    if (!isValidHHMM(timings[k])) continue;
    const [h, m] = timings[k].split(':').map(Number);
    if (h * 3600 + m * 60 > nowSec) {
      nextKey = k;
      isTomorrow = false;
      prevKey = i > 0 ? WAJIB_KEYS[i - 1] : 'Isha';
      break;
    }
  }

  const label = PRAYER_LABELS.find((p) => p.key === nextKey)?.label || nextKey;
  const prevLabel = PRAYER_LABELS.find((p) => p.key === prevKey)?.label || prevKey;
  const timeStr = isValidHHMM(timings[nextKey]) ? timings[nextKey] : '--:--';
  const prevTimeStr = isValidHHMM(timings[prevKey]) ? timings[prevKey] : '--:--';

  let remainingSeconds = 0;
  let countdown = '--:--:--';
  let progressPercent = 0;

  if (isValidHHMM(timeStr)) {
    const [nh, nm] = timeStr.split(':').map(Number);
    const tgt = new Date(now);
    tgt.setHours(nh, nm, 0, 0);
    if (isTomorrow) tgt.setDate(tgt.getDate() + 1);
    remainingSeconds = Math.max(0, Math.floor((tgt.getTime() - now.getTime()) / 1000));
    countdown = `-${String(Math.floor(remainingSeconds / 3600)).padStart(2, '0')}:${String(
      Math.floor((remainingSeconds % 3600) / 60)
    ).padStart(2, '0')}:${String(remainingSeconds % 60).padStart(2, '0')}`;

    if (isValidHHMM(prevTimeStr)) {
      const [ph, pm] = prevTimeStr.split(':').map(Number);
      const prevDt = new Date(now);
      prevDt.setHours(ph, pm, 0, 0);
      if (prevDt.getTime() > now.getTime()) {
        prevDt.setDate(prevDt.getDate() - 1);
      }
      const span = Math.max(60, Math.floor((tgt.getTime() - prevDt.getTime()) / 1000));
      const elapsed = Math.max(0, Math.floor((now.getTime() - prevDt.getTime()) / 1000));
      progressPercent = Math.min(100, Math.max(0, (elapsed / span) * 100));
    }
  }

  return {
    key: nextKey,
    label,
    timeStr,
    isTomorrow,
    countdown,
    remainingSeconds,
    progressPercent,
    prevLabel,
    prevTimeStr,
  };
}

export function computeSunBasedTheme(
  timings: PrayerTimings | null,
  weather: { isDay?: boolean } | null,
  now: Date
): 'light' | 'dark' {
  const nowMin = now.getHours() * 60 + now.getMinutes();
  if (timings && isValidHHMM(timings.Sunrise) && isValidHHMM(timings.Maghrib)) {
    const [sh, sm] = timings.Sunrise.split(':').map(Number);
    const [mh, mm] = timings.Maghrib.split(':').map(Number);
    const sunriseMin = sh * 60 + sm;
    const maghribMin = mh * 60 + mm;
    if (maghribMin > sunriseMin) {
      return nowMin >= sunriseMin && nowMin < maghribMin ? 'light' : 'dark';
    }
  }
  if (weather && typeof weather.isDay === 'boolean') {
    return weather.isDay ? 'light' : 'dark';
  }
  return now.getHours() >= 6 && now.getHours() < 18 ? 'light' : 'dark';
}

export interface SunnahWindowsInfo {
  ishraqStart: string;
  ishraqEnd: string;
  istiwaStart: string;
  istiwaEnd: string;
  isfirarStart: string;
  isfirarEnd: string;
  summaryText: string;
}

export function calculateSunnahWindows(timings: PrayerTimings | null): SunnahWindowsInfo | null {
  if (!timings || !isValidHHMM(timings.Sunrise) || !isValidHHMM(timings.Dhuhr) || !isValidHHMM(timings.Maghrib)) {
    return null;
  }
  const ishraqStart = timings.Sunrise;
  const ishraqEnd = addMinutesToHHMM(timings.Sunrise, 45);
  const istiwaStart = addMinutesToHHMM(timings.Dhuhr, -10);
  const istiwaEnd = timings.Dhuhr;
  const isfirarStart = addMinutesToHHMM(timings.Maghrib, -45);
  const isfirarEnd = timings.Maghrib;
  return {
    ishraqStart,
    ishraqEnd,
    istiwaStart,
    istiwaEnd,
    isfirarStart,
    isfirarEnd,
    summaryText: `Ishraq ${ishraqStart}–${ishraqEnd} · Istiwa ${istiwaStart}–${istiwaEnd} · Isfirar ${isfirarStart}–${isfirarEnd}`,
  };
}

