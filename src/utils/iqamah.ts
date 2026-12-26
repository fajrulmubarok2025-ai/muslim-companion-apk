import type { IqamahOffsets, PrayerTimings, WajibPrayerKey } from '../types/app';
import { isValidHHMM } from './prayerClock';

export interface ActiveIqamahWindow {
  key: WajibPrayerKey;
  label: string;
  iqamahTimeStr: string;
  remainingSeconds: number;
  totalMinutes: number;
}

const LABELS: Record<WajibPrayerKey, string> = {
  Fajr: 'Subuh',
  Dhuhr: 'Dzuhur',
  Asr: 'Ashar',
  Maghrib: 'Maghrib',
  Isha: 'Isya',
};

const KEYS: WajibPrayerKey[] = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];

export function computeActiveIqamahWindow(
  timings: PrayerTimings | null,
  offsets: IqamahOffsets,
  now: Date
): ActiveIqamahWindow | null {
  if (!timings) return null;
  const nowSec = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
  for (const key of KEYS) {
    const mins = Math.max(0, Math.round(offsets[key] ?? 0));
    if (mins <= 0) continue;
    const raw = timings[key];
    if (!isValidHHMM(raw)) continue;
    const [h, m] = raw.split(':').map(Number);
    const startSec = h * 3600 + m * 60;
    const endSec = startSec + mins * 60;
    if (nowSec >= startSec && nowSec < endSec) {
      const endMinTotal = h * 60 + m + mins;
      const eh = String(Math.floor((endMinTotal % 1440) / 60)).padStart(2, '0');
      const em = String(endMinTotal % 60).padStart(2, '0');
      return {
        key,
        label: LABELS[key],
        iqamahTimeStr: `${eh}:${em}`,
        remainingSeconds: endSec - nowSec,
        totalMinutes: mins,
      };
    }
  }
  return null;
}

export function computeWeeklyInsight(
  days: Array<{ label: string; wajibCount: number; isFuture?: boolean }>
): {
  totalDone: number;
  totalPossible: number;
  perfectDays: number;
  pct: number;
  headline: string;
  advice: string;
} {
  const activeDays = days.filter((d) => !d.isFuture);
  const totalDone = activeDays.reduce((s, d) => s + Math.max(0, d.wajibCount), 0);
  const totalPossible = Math.max(1, activeDays.length * 5);
  const perfectDays = activeDays.filter((d) => d.wajibCount >= 5).length;
  const pct = Math.round((totalDone / totalPossible) * 100);

  let headline = 'Terus jaga ritme ibadah pekan ini.';
  let advice = 'Mulai dari menjaga Subuh & Maghrib tepat waktu setiap hari.';
  if (pct >= 90) {
    headline = `MasyaAllah! Konsistensi ${pct}% pekan ini.`;
    advice = 'Pertahankan 5 waktu penuh dan tambah 1 amalan sunnah seperti Dhuha atau Rawatib.';
  } else if (pct >= 70) {
    headline = `Bagus! ${totalDone}/${activeDays.length * 5} waktu tercatat (${pct}%).`;
    advice = 'Sedikit lagi menuju pekan sempurna—aktifkan peringatan akhir waktu sholat.';
  } else if (pct >= 40) {
    headline = `Progres ${pct}% · ${perfectDays} hari penuh.`;
    advice = 'Gunakan ceklis langsung dari widget layar depan agar pencatatan tidak terlewat.';
  }
  return {
    totalDone,
    totalPossible: activeDays.length * 5,
    perfectDays,
    pct,
    headline,
    advice,
  };
}
