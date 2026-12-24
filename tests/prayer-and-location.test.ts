import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addMinutesToHHMM,
  applyPrayerOffsets,
  computeNextPrayer,
  computeSunBasedTheme,
} from '../src/utils/prayerClock.ts';
import type { PrayerTimings } from '../src/types/app.ts';

const SAMPLE_TIMINGS: PrayerTimings = {
  Imsak: '04:15',
  Fajr: '04:25',
  Sunrise: '05:42',
  Dhuha: '06:06',
  Dhuhr: '11:48',
  Asr: '15:10',
  Maghrib: '17:52',
  Isha: '19:04',
};

test('addMinutesToHHMM handles positive, negative, and midnight wrap-around', () => {
  assert.equal(addMinutesToHHMM('04:25', 2), '04:27');
  assert.equal(addMinutesToHHMM('05:42', -2), '05:40');
  assert.equal(addMinutesToHHMM('23:58', 5), '00:03');
  assert.equal(addMinutesToHHMM('00:02', -5), '23:57');
  assert.equal(addMinutesToHHMM('invalid', 5), '--:--');
});

test('applyPrayerOffsets applies clamped ±5 minute manual adjustments without mutating raw timings', () => {
  const adjusted = applyPrayerOffsets(SAMPLE_TIMINGS, {
    Fajr: 2,
    Maghrib: -2,
    Isha: 99, // clamped to +5
    Asr: -99, // clamped to -5
  });
  assert.ok(adjusted);
  assert.equal(adjusted.Fajr, '04:27');
  assert.equal(adjusted.Maghrib, '17:50');
  assert.equal(adjusted.Isha, '19:09');
  assert.equal(adjusted.Asr, '15:05');
  assert.equal(adjusted.Dhuhr, '11:48');
  assert.equal(SAMPLE_TIMINGS.Fajr, '04:25');
});

test('computeNextPrayer identifies upcoming prayer and tomorrow Fajr rollover', () => {
  const beforeMaghrib = new Date(2026, 11, 21, 17, 30, 0);
  const res1 = computeNextPrayer(SAMPLE_TIMINGS, beforeMaghrib);
  assert.ok(res1);
  assert.equal(res1.key, 'Maghrib');
  assert.equal(res1.isTomorrow, false);
  assert.equal(res1.remainingSeconds, 22 * 60);

  const afterIsha = new Date(2026, 11, 21, 21, 0, 0);
  const res2 = computeNextPrayer(SAMPLE_TIMINGS, afterIsha);
  assert.ok(res2);
  assert.equal(res2.key, 'Fajr');
  assert.equal(res2.isTomorrow, true);
});

test('computeSunBasedTheme follows sunrise and maghrib accurately', () => {
  assert.equal(
    computeSunBasedTheme(SAMPLE_TIMINGS, null, new Date(2026, 11, 21, 10, 0, 0)),
    'light'
  );
  assert.equal(
    computeSunBasedTheme(SAMPLE_TIMINGS, null, new Date(2026, 11, 21, 18, 30, 0)),
    'dark'
  );
  assert.equal(
    computeSunBasedTheme(SAMPLE_TIMINGS, null, new Date(2026, 11, 21, 4, 30, 0)),
    'dark'
  );
});

test('haversine distance between Kumai and Pangkalan Lada exceeds 1 km auto-GPS threshold', () => {
  // Kumai (-2.735, 111.720) vs Pangkalan Lada (-2.570, 111.685)
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(-2.570 - -2.735);
  const dLon = toRad(111.685 - 111.720);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(-2.735)) * Math.cos(toRad(-2.570)) * Math.sin(dLon / 2) ** 2;
  const distKm = R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  assert.ok(distKm > 15 && distKm < 25, `Expected ~18.7 km, got ${distKm.toFixed(2)} km`);
});

import {
  calculateOfflinePrayerTimes,
  getNextRashdulQiblah,
  inferIndonesiaTzOffsetHours,
} from '../src/utils/offlinePrayerTimes.ts';
import { getDaysUntilRamadhan } from '../src/utils/hijriCalendar.ts';

test('calculateOfflinePrayerTimes returns valid chronological HH:MM times for Indonesia coordinates', () => {
  assert.equal(inferIndonesiaTzOffsetHours(106.8456), 7); // WIB (Jakarta)
  assert.equal(inferIndonesiaTzOffsetHours(119.4327), 8); // WITA (Makassar)
  assert.equal(inferIndonesiaTzOffsetHours(140.7181), 9); // WIT (Jayapura)

  const t = calculateOfflinePrayerTimes(new Date(2026, 2, 1), -6.2088, 106.8456, 7);
  const toMin = (hhmm: string) => {
    const [h, m] = hhmm.split(':').map(Number);
    return h * 60 + m;
  };
  assert.match(t.Imsak, /^\d{2}:\d{2}$/);
  assert.ok(toMin(t.Imsak) < toMin(t.Fajr), 'Imsak must precede Fajr');
  assert.ok(toMin(t.Fajr) < toMin(t.Dhuhr), 'Fajr must precede Dhuhr');
  assert.ok(toMin(t.Dhuhr) < toMin(t.Asr), 'Dhuhr must precede Asr');
  assert.ok(toMin(t.Asr) < toMin(t.Maghrib), 'Asr must precede Maghrib');
  assert.ok(toMin(t.Maghrib) < toMin(t.Isha), 'Maghrib must precede Isha');
});

test('getNextRashdulQiblah returns May/July calibration dates accurately', () => {
  const beforeMay = getNextRashdulQiblah(new Date(2026, 4, 1));
  assert.equal(beforeMay.label, '28 Mei 2026');
  assert.equal(beforeMay.daysUntil, 27);
  assert.equal(beforeMay.isToday, false);

  const onJuly = getNextRashdulQiblah(new Date(2026, 6, 16));
  assert.equal(onJuly.label, '16 Juli 2026');
  assert.equal(onJuly.daysUntil, 0);
  assert.equal(onJuly.isToday, true);

  const afterJuly = getNextRashdulQiblah(new Date(2026, 11, 24));
  assert.equal(afterJuly.label, '28 Mei 2027');
  assert.ok(afterJuly.daysUntil > 150);
});

test('getDaysUntilRamadhan resolves countdown and active Ramadhan metadata cleanly', () => {
  const st = getDaysUntilRamadhan(new Date(2026, 11, 24), 0);
  assert.equal(typeof st.isRamadhan, 'boolean');
  assert.ok(st.ramadhanYear >= 1448);
  assert.ok(st.daysUntil >= 0 && st.daysUntil <= 365);
});

