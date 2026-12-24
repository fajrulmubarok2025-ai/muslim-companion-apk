import type { FastingStatusItem, HijriDateInfo, HolidayInfo } from '../types/app';

export const HIJRI_MONTHS = [
  'Muharram',
  'Safar',
  'Rabiul Awal',
  'Rabiul Akhir',
  'Jumadil Awal',
  'Jumadil Akhir',
  'Rajab',
  "Sya'ban",
  'Ramadhan',
  'Syawal',
  "Dzulqa'dah",
  'Dzulhijjah',
];

export const MASEHI_MONTHS = [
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

export const DAYS_ID = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const PASARAN_CYCLE = ['Wage', 'Kliwon', 'Legi', 'Pahing', 'Pon'];
const ARABIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

export function toArabicNum(n: number | string): string {
  return String(n).replace(/\d/g, (d) => ARABIC_DIGITS[Number(d)] ?? d);
}

export function getPasaran(d: Date): string {
  const idx = ((Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000) % 5) + 5) % 5;
  return PASARAN_CYCLE[idx];
}

export function formatDateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const HOL_RAW = [
  '2025-01-01~Tahun Baru 2025 Masehi~L',
  '2025-01-27~Isra Mikraj Nabi Muhammad SAW~L',
  '2025-01-28~Cuti Bersama Tahun Baru Imlek~C',
  '2025-01-29~Tahun Baru Imlek 2576 Kongzili~L',
  '2025-03-28~Cuti Bersama Hari Suci Nyepi~C',
  '2025-03-29~Hari Suci Nyepi (Tahun Baru Saka 1947)~L',
  '2025-03-31~Hari Raya Idul Fitri 1446 H~L',
  '2025-04-01~Hari Raya Idul Fitri 1446 H~L',
  '2025-04-02~Cuti Bersama Idul Fitri 1446 H~C',
  '2025-04-03~Cuti Bersama Idul Fitri 1446 H~C',
  '2025-04-04~Cuti Bersama Idul Fitri 1446 H~C',
  '2025-04-07~Cuti Bersama Idul Fitri 1446 H~C',
  '2025-04-18~Wafat Yesus Kristus~L',
  '2025-04-20~Kebangkitan Yesus Kristus (Paskah)~L',
  '2025-05-01~Hari Buruh Internasional~L',
  '2025-05-12~Hari Raya Waisak 2569 BE~L',
  '2025-05-13~Cuti Bersama Hari Raya Waisak~C',
  '2025-05-29~Kenaikan Yesus Kristus~L',
  '2025-05-30~Cuti Bersama Kenaikan Yesus Kristus~C',
  '2025-06-01~Hari Lahir Pancasila~L',
  '2025-06-06~Hari Raya Idul Adha 1446 H~L',
  '2025-06-09~Cuti Bersama Idul Adha 1446 H~C',
  '2025-06-27~1 Muharam / Tahun Baru Islam 1447 H~L',
  '2025-08-17~Hari Proklamasi Kemerdekaan RI~L',
  '2025-09-05~Maulid Nabi Muhammad SAW~L',
  '2025-12-25~Kelahiran Yesus Kristus (Natal)~L',
  '2025-12-26~Cuti Bersama Kelahiran Yesus Kristus~C',
  '2026-01-01~Tahun Baru 2026 Masehi~L',
  '2026-01-16~Isra Mikraj Nabi Muhammad SAW~L',
  '2026-02-16~Cuti Bersama Tahun Baru Imlek 2577~C',
  '2026-02-17~Tahun Baru Imlek 2577 Kongzili~L',
  '2026-03-18~Cuti Bersama Hari Suci Nyepi~C',
  '2026-03-19~Hari Suci Nyepi (Tahun Baru Saka 1948)~L',
  '2026-03-20~Cuti Bersama Idul Fitri 1447 H~C',
  '2026-03-21~Hari Raya Idul Fitri 1447 H~L',
  '2026-03-22~Hari Raya Idul Fitri 1447 H~L',
  '2026-03-23~Cuti Bersama Idul Fitri 1447 H~C',
  '2026-03-24~Cuti Bersama Idul Fitri 1447 H~C',
  '2026-04-03~Wafat Yesus Kristus~L',
  '2026-04-05~Kebangkitan Yesus Kristus (Paskah)~L',
  '2026-05-01~Hari Buruh Internasional~L',
  '2026-05-14~Kenaikan Yesus Kristus~L',
  '2026-05-15~Cuti Bersama Kenaikan Yesus Kristus~C',
  '2026-05-27~Hari Raya Idul Adha 1447 H~L',
  '2026-05-28~Cuti Bersama Idul Adha 1447 H~C',
  '2026-05-31~Hari Raya Waisak 2570 BE~L',
  '2026-06-01~Hari Lahir Pancasila~L',
  '2026-06-16~1 Muharam / Tahun Baru Islam 1448 H~L',
  '2026-08-17~Hari Proklamasi Kemerdekaan RI~L',
  '2026-08-25~Maulid Nabi Muhammad SAW~L',
  '2026-12-24~Cuti Bersama Kelahiran Yesus Kristus~C',
  '2026-12-25~Kelahiran Yesus Kristus (Natal)~L',
  '2027-01-01~Tahun Baru 2027 Masehi~L',
  '2027-01-05~Isra Mikraj Nabi Muhammad SAW~L',
  '2027-02-05~Cuti Bersama Tahun Baru Imlek 2578~C',
  '2027-02-06~Tahun Baru Imlek 2578 Kongzili~L',
  '2027-03-08~Hari Suci Nyepi (Tahun Baru Saka 1949)~L',
  '2027-03-09~Cuti Bersama Idul Fitri 1448 H~C',
  '2027-03-10~Hari Raya Idul Fitri 1448 H~L',
  '2027-03-11~Hari Raya Idul Fitri 1448 H~L',
  '2027-03-12~Cuti Bersama Idul Fitri 1448 H~C',
  '2027-03-15~Cuti Bersama Idul Fitri 1448 H~C',
  '2027-03-25~Cuti Bersama Wafat Yesus Kristus~C',
  '2027-03-26~Wafat Yesus Kristus~L',
  '2027-03-28~Kebangkitan Yesus Kristus (Paskah)~L',
  '2027-05-01~Hari Buruh Internasional~L',
  '2027-05-06~Kenaikan Yesus Kristus~L',
  '2027-05-17~Hari Raya Idul Adha 1448 H~L',
  '2027-05-18~Cuti Bersama Idul Adha 1448 H~C',
  '2027-05-19~Cuti Bersama Hari Raya Waisak~C',
  '2027-05-20~Hari Raya Waisak 2571 BE~L',
  '2027-06-01~Hari Lahir Pancasila~L',
  '2027-06-06~1 Muharam / Tahun Baru Islam 1449 H~L',
  '2027-08-15~Maulid Nabi Muhammad SAW~L',
  '2027-08-17~Hari Proklamasi Kemerdekaan RI~L',
  '2027-12-24~Cuti Bersama Kelahiran Yesus Kristus~C',
  '2027-12-25~Kelahiran Yesus Kristus (Natal)~L',
  '2027-12-26~Isra Mikraj Nabi Muhammad SAW~L',
];

const HOLIDAYS_ID: Record<string, HolidayInfo> = {};
HOL_RAW.forEach((row) => {
  const [k, n, t] = row.split('~');
  HOLIDAYS_ID[k] = { name: n, type: t === 'C' ? 'cuti' : 'libur' };
});

export function getHolidayInfo(date: Date, h: HijriDateInfo): HolidayInfo | null {
  const key = formatDateKey(date);
  if (HOLIDAYS_ID[key]) return HOLIDAYS_ID[key];
  const y = date.getFullYear();
  if (y < 2025 || y > 2027) {
    const fixed: Record<string, string> = {
      '01-01': 'Tahun Baru Masehi',
      '05-01': 'Hari Buruh Internasional',
      '06-01': 'Hari Lahir Pancasila',
      '08-17': 'Hari Proklamasi Kemerdekaan RI',
      '12-25': 'Hari Raya Natal',
    };
    if (fixed[key.slice(5)]) return { name: fixed[key.slice(5)], type: 'libur' };
    if (h.month === 1 && h.day === 1) return { name: '1 Muharam Tahun Baru Islam', type: 'libur' };
    if (h.month === 3 && h.day === 12) return { name: 'Maulid Nabi Muhammad SAW', type: 'libur' };
    if (h.month === 7 && h.day === 27) return { name: 'Isra Mikraj Nabi Muhammad SAW', type: 'libur' };
    if (h.month === 10 && (h.day === 1 || h.day === 2)) return { name: 'Hari Raya Idul Fitri', type: 'libur' };
    if (h.month === 12 && h.day === 10) return { name: 'Hari Raya Idul Adha', type: 'libur' };
  }
  return null;
}

let intlUmAlQuraSupported = false;
let intlHijriFormatter: Intl.DateTimeFormat | null = null;
try {
  const tf = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
    day: 'numeric',
    month: 'numeric',
    year: 'numeric',
  });
  const yr = parseInt(tf.formatToParts(new Date(2026, 10, 18)).find((p) => p.type === 'year')?.value || '', 10);
  if (!Number.isNaN(yr) && yr >= 1400 && yr <= 1500) {
    intlUmAlQuraSupported = true;
    intlHijriFormatter = tf;
  }
} catch {
  intlUmAlQuraSupported = false;
}

function gregorianToHijriTabular(date: Date): { year: number; month: number; day: number } {
  let day = date.getDate();
  let month = date.getMonth() + 1;
  let year = date.getFullYear();
  if (month < 3) {
    year -= 1;
    month += 12;
  }
  const a = Math.floor(year / 100);
  const b = 2 - a + Math.floor(a / 4);
  const jd = Math.floor(365.25 * (year + 4716)) + Math.floor(30.6001 * (month + 1)) + day + b - 1524;
  const iy0 = 10631 / 30;
  let z = jd - 1948084;
  const cyc = Math.floor(z / 10631);
  z -= 10631 * cyc;
  const j = Math.floor((z - 8.01 / 60) / iy0);
  const iy = 30 * cyc + j;
  z -= Math.floor(j * iy0 + 8.01 / 60);
  let im = Math.floor((z + 28.5001) / 29.5);
  if (im === 13) im = 12;
  return { year: iy, month: im, day: z - Math.floor(29.5001 * im - 29) };
}

export function getHijriDate(baseDate: Date, hijriOffset = 0, extraDays = 0): HijriDateInfo {
  const shifted = new Date(
    baseDate.getFullYear(),
    baseDate.getMonth(),
    baseDate.getDate() + hijriOffset + extraDays
  );
  if (intlUmAlQuraSupported && intlHijriFormatter) {
    try {
      const parts = intlHijriFormatter.formatToParts(shifted);
      const day = parseInt(parts.find((p) => p.type === 'day')?.value || '', 10);
      const month = parseInt(parts.find((p) => p.type === 'month')?.value || '', 10);
      const year = parseInt(parts.find((p) => p.type === 'year')?.value || '', 10);
      if (!Number.isNaN(day) && !Number.isNaN(year) && year >= 1300 && month >= 1 && month <= 12) {
        return { year, month, day, monthName: HIJRI_MONTHS[month - 1] };
      }
    } catch {
      // Fallback to tabular below
    }
  }
  const res = gregorianToHijriTabular(shifted);
  return { ...res, monthName: HIJRI_MONTHS[res.month - 1] };
}

/**
 * Repaired iterative convergence so any Hijri year/month (past or future) resolves accurately.
 */
export function getDaysInHijriMonth(
  hy: number,
  hm: number,
  hijriOffset = 0
): Array<{ date: Date; hijri: HijriDateInfo }> {
  const approx = (hy - 1448) * 354.367 + (hm - 1) * 29.53 + 15;
  let probe = new Date(2026, 5, 16 + Math.round(approx));
  for (let iter = 0; iter < 4; iter++) {
    const ph = getHijriDate(probe, hijriOffset);
    const diffMonths = (hy - ph.year) * 12 + (hm - ph.month);
    const diffDays = Math.round(diffMonths * 29.53 + (15 - ph.day));
    if (diffMonths === 0 && Math.abs(15 - ph.day) <= 2) break;
    probe = new Date(probe.getFullYear(), probe.getMonth(), probe.getDate() + diffDays);
  }
  const res: Array<{ date: Date; hijri: HijriDateInfo }> = [];
  for (let off = -22; off <= 22; off++) {
    const d = new Date(probe.getFullYear(), probe.getMonth(), probe.getDate() + off);
    const h = getHijriDate(d, hijriOffset);
    if (h.year === hy && h.month === hm) {
      res.push({ date: d, hijri: h });
    }
  }
  return res;
}

export function getFastingAndIslamicStatus(
  date: Date,
  h: HijriDateInfo
): { items: FastingStatusItem[]; events: string[]; isHaram: boolean } {
  const dow = date.getDay();
  const items: FastingStatusItem[] = [];
  const events: string[] = [];
  let isHaram = false;

  if (h.month === 10 && h.day === 1) {
    isHaram = true;
    items.push({ label: 'Idul Fitri (Haram Puasa)', type: 'haram' });
  } else if (h.month === 12 && h.day === 10) {
    isHaram = true;
    items.push({ label: 'Idul Adha (Haram Puasa)', type: 'haram' });
  } else if (h.month === 12 && h.day >= 11 && h.day <= 13) {
    isHaram = true;
    items.push({ label: 'Hari Tasyrik (Haram Puasa)', type: 'haram' });
  }

  if (h.month === 9) items.push({ label: 'Puasa Wajib Ramadhan', type: 'wajib' });

  if (!isHaram && h.month !== 9) {
    if (h.month === 1 && h.day === 9) items.push({ label: "Puasa Tasu'a", type: 'sunnah' });
    if (h.month === 1 && h.day === 10) items.push({ label: 'Puasa Asyura', type: 'sunnah' });
    if (h.month === 10 && h.day >= 2 && h.day <= 7) items.push({ label: 'Puasa Syawal', type: 'sunnah' });
    if (h.month === 12 && h.day >= 1 && h.day <= 7) items.push({ label: 'Puasa Awal Dzulhijjah', type: 'sunnah' });
    if (h.month === 12 && h.day === 8) items.push({ label: 'Puasa Tarwiyah', type: 'sunnah' });
    if (h.month === 12 && h.day === 9) items.push({ label: 'Puasa Arafah', type: 'sunnah' });
    if (h.day >= 13 && h.day <= 15) items.push({ label: 'Puasa Ayyamul Bidh', type: 'bidh' });
    if (dow === 1) items.push({ label: 'Puasa Senin', type: 'sunnah' });
    if (dow === 4) items.push({ label: 'Puasa Kamis', type: 'sunnah' });
  }

  if (h.month === 1 && h.day === 1) events.push('Tahun Baru Islam');
  if (h.month === 1 && h.day === 10) events.push('Hari Asyura');
  if (h.month === 3 && h.day === 12) events.push('Maulid Nabi SAW');
  if (h.month === 7 && h.day === 27) events.push("Isra Mi'raj Nabi SAW");
  if (h.month === 8 && h.day === 15) events.push("Nisfu Sya'ban");
  if (h.month === 9 && h.day === 1) events.push('Awal Ramadhan');
  if (h.month === 9 && h.day === 17) events.push("Nuzulul Qur'an");
  if (h.month === 9 && h.day === 21) events.push('10 Malam Terakhir Ramadhan');
  if (h.month === 10 && h.day === 1) events.push('Hari Raya Idul Fitri');
  if (h.month === 12 && h.day === 9) events.push('Hari Arafah');
  if (h.month === 12 && h.day === 10) events.push('Hari Raya Idul Adha');

  return { items, events, isHaram };
}

export function getNextIslamicMilestone(today: Date, hijriOffset = 0): string {
  const ms = [
    { m: 1, d: 1, t: 'Tahun Baru Islam' },
    { m: 3, d: 12, t: 'Maulid Nabi SAW' },
    { m: 7, d: 27, t: "Peringatan Isra Mi'raj" },
    { m: 9, d: 1, t: 'Awal Ramadhan' },
    { m: 10, d: 1, t: 'Hari Raya Idul Fitri' },
    { m: 12, d: 10, t: 'Hari Raya Idul Adha' },
  ];
  for (let i = 0; i <= 360; i++) {
    const probe = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i);
    const h = getHijriDate(probe, hijriOffset);
    const found = ms.find((x) => x.m === h.month && x.d === h.day);
    if (found) {
      return i === 0 ? `Hari ini: ${found.t} (${h.year} H)` : `${i} hari lagi menuju ${found.t}`;
    }
  }
  return '';
}

export interface RamadhanStatus {
  isRamadhan: boolean;
  ramadhanYear: number;
  dayOfRamadhan: number | null;
  daysUntil: number;
  isLastTenNights: boolean;
  startDate: Date | null;
}

export function getDaysUntilRamadhan(today: Date, hijriOffset = 0): RamadhanStatus {
  const cur = getHijriDate(today, hijriOffset);
  if (cur.month === 9) {
    const startApprox = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate() - (cur.day - 1)
    );
    return {
      isRamadhan: true,
      ramadhanYear: cur.year,
      dayOfRamadhan: cur.day,
      daysUntil: 0,
      isLastTenNights: cur.day >= 21,
      startDate: startApprox,
    };
  }
  for (let i = 1; i <= 365; i++) {
    const probe = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i);
    const h = getHijriDate(probe, hijriOffset);
    if (h.month === 9 && h.day === 1) {
      return {
        isRamadhan: false,
        ramadhanYear: h.year,
        dayOfRamadhan: null,
        daysUntil: i,
        isLastTenNights: false,
        startDate: probe,
      };
    }
  }
  return {
    isRamadhan: false,
    ramadhanYear: cur.year + (cur.month > 9 ? 1 : 0),
    dayOfRamadhan: null,
    daysUntil: 0,
    isLastTenNights: false,
    startDate: null,
  };
}

