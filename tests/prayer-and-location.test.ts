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
