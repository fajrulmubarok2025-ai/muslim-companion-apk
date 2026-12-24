/**
 * Pure offline Kemenag-aligned astronomical prayer times (Imsak, Subuh, Dzuhur, Ashar, Maghrib, Isya)
 * used for the 30-day Ramadhan Imsakiyah table when offline or viewing future months.
 * Angles: Fajr -20°, Isha -18°, Sunrise/Maghrib -0.833°, Asr Shafi'i (shadow factor 1),
 * plus +2 minute ihtiyat and Imsak = Subuh - 10 min.
 */
export interface OfflineDayTimings {
  Imsak: string;
  Fajr: string;
  Dhuhr: string;
  Asr: string;
  Maghrib: string;
  Isha: string;
}

function normalizeMinutesToHHMM(totalMin: number): string {
  const wrapped = ((Math.round(totalMin) % 1440) + 1440) % 1440;
  const h = Math.floor(wrapped / 60);
  const m = wrapped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function inferIndonesiaTzOffsetHours(lonDeg: number): number {
  if (lonDeg >= 127.5) return 9; // WIT
  if (lonDeg >= 114.5) return 8; // WITA
  return 7; // WIB
}

export function calculateOfflinePrayerTimes(
  date: Date,
  latDeg: number,
  lonDeg: number,
  tzOffsetHours?: number
): OfflineDayTimings {
  const rad = Math.PI / 180;
  const deg = 180 / Math.PI;
  const tz = typeof tzOffsetHours === 'number' ? tzOffsetHours : inferIndonesiaTzOffsetHours(lonDeg);

  // Julian date at local noon
  const y0 = date.getFullYear();
  const m0 = date.getMonth() + 1;
  const d0 = date.getDate();
  const startOfYear = Date.UTC(y0, 0, 1);
  const dayOfYear = Math.floor((Date.UTC(y0, m0 - 1, d0) - startOfYear) / 86_400_000) + 1;

  const gamma = ((2 * Math.PI) / 365) * (dayOfYear - 1);
  const eqTime =
    229.18 *
    (0.000075 +
      0.001868 * Math.cos(gamma) -
      0.032077 * Math.sin(gamma) -
      0.014615 * Math.cos(2 * gamma) -
      0.040849 * Math.sin(2 * gamma));
  const decl =
    0.006918 -
    0.399912 * Math.cos(gamma) +
    0.070257 * Math.sin(gamma) -
    0.006758 * Math.cos(2 * gamma) +
    0.000907 * Math.sin(2 * gamma) -
    0.002697 * Math.cos(3 * gamma) +
    0.00148 * Math.sin(3 * gamma);

  const latRad = latDeg * rad;
  const noonMin = 720 - 4 * lonDeg - eqTime + tz * 60;

  const hourAngleForAltitude = (altDeg: number): number => {
    const cosH =
      (Math.sin(altDeg * rad) - Math.sin(latRad) * Math.sin(decl)) /
      (Math.cos(latRad) * Math.cos(decl));
    const clamped = Math.max(-1, Math.min(1, cosH));
    return Math.acos(clamped) * deg * 4; // in minutes
  };

  // Shafi'i Asr altitude: acot(1 + tan(|lat - decl|))
  const asrAltDeg = Math.atan(1 / (1 + Math.tan(Math.abs(latRad - decl)))) * deg;

  const fajrHa = hourAngleForAltitude(-20);
  const sunsetHa = hourAngleForAltitude(-0.833);
  const asrHa = hourAngleForAltitude(asrAltDeg);
  const ishaHa = hourAngleForAltitude(-18);

  const ihtiyat = 2;
  const fajrMin = noonMin - fajrHa + ihtiyat;
  const imsakMin = fajrMin - 10;
  const dhuhrMin = noonMin + ihtiyat;
  const asrMin = noonMin + asrHa + ihtiyat;
  const maghribMin = noonMin + sunsetHa + ihtiyat;
  const ishaMin = noonMin + ishaHa + ihtiyat;

  return {
    Imsak: normalizeMinutesToHHMM(imsakMin),
    Fajr: normalizeMinutesToHHMM(fajrMin),
    Dhuhr: normalizeMinutesToHHMM(dhuhrMin),
    Asr: normalizeMinutesToHHMM(asrMin),
    Maghrib: normalizeMinutesToHHMM(maghribMin),
    Isha: normalizeMinutesToHHMM(ishaMin),
  };
}

export interface RashdulQiblahInfo {
  nextDate: Date;
  daysUntil: number;
  label: string;
  timeWib: string;
  timeWita: string;
  timeWit: string;
  isToday: boolean;
}

/**
 * Global Rashdul Qiblah (Istiwa A'zam) occurs twice yearly when the sun passes directly above the Ka'bah:
 * ~27/28 May (16:18 WIB) and ~15/16 July (16:27 WIB).
 */
export function getNextRashdulQiblah(today: Date): RashdulQiblahInfo {
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const candidates: Array<{ date: Date; label: string; wib: string; wita: string; wit: string }> = [];
  for (const yr of [start.getFullYear(), start.getFullYear() + 1]) {
    const isLeap = (yr % 4 === 0 && yr % 100 !== 0) || yr % 400 === 0;
    const mayDay = isLeap ? 27 : 28;
    const julyDay = isLeap ? 15 : 16;
    candidates.push({
      date: new Date(yr, 4, mayDay),
      label: `${mayDay} Mei ${yr}`,
      wib: '16:18 WIB',
      wita: '17:18 WITA',
      wit: '18:18 WIT',
    });
    candidates.push({
      date: new Date(yr, 6, julyDay),
      label: `${julyDay} Juli ${yr}`,
      wib: '16:27 WIB',
      wita: '17:27 WITA',
      wit: '18:27 WIT',
    });
  }

  for (const c of candidates) {
    const diffDays = Math.round((c.date.getTime() - start.getTime()) / 86_400_000);
    if (diffDays >= 0) {
      return {
        nextDate: c.date,
        daysUntil: diffDays,
        label: c.label,
        timeWib: c.wib,
        timeWita: c.wita,
        timeWit: c.wit,
        isToday: diffDays === 0,
      };
    }
  }
  const fallback = candidates[0];
  return {
    nextDate: fallback.date,
    daysUntil: 0,
    label: fallback.label,
    timeWib: fallback.wib,
    timeWita: fallback.wita,
    timeWit: fallback.wit,
    isToday: false,
  };
}
