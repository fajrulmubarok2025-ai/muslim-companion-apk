import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { BookOpen, Clock, Moon, Sparkles, Sun, Sunrise } from 'lucide-react';
import type { NextPrayerInfo, PrayerTimings } from '../types/app';
import { getHijriDate } from '../utils/hijriCalendar';
import { isValidHHMM } from '../utils/prayerClock';
import type { WeatherInfo } from '../utils/weather';
import { MiniProgressRing } from './UiPrimitives';

interface ContextualWorshipCardProps {
  timings: PrayerTimings | null;
  nextPrayer: NextPrayerInfo | null;
  weather?: WeatherInfo | null;
  hijriOffset?: number;
  dailyWajibDone?: number;
  onOpenSurah: (surahNum: number, ayatNum?: number) => void;
  onOpenPanduan: () => void;
}

function toMin(hhmm?: string): number | null {
  if (!isValidHHMM(hhmm)) return null;
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

export const ContextualWorshipCard: React.FC<ContextualWorshipCardProps> = React.memo(
  ({ timings, nextPrayer, weather = null, hijriOffset = 0, dailyWajibDone, onOpenSurah, onOpenPanduan }) => {
    const [now, setNow] = useState<Date>(() => new Date());

    useEffect(() => {
      const tick = () => setNow(new Date());
      let timer: number | null = window.setInterval(tick, 30000);
      const onVis = () => {
        if (document.visibilityState === 'hidden') {
          if (timer !== null) {
            window.clearInterval(timer);
            timer = null;
          }
        } else {
          tick();
          if (timer === null) timer = window.setInterval(tick, 30000);
        }
      };
      document.addEventListener('visibilitychange', onVis);
      return () => {
        if (timer !== null) window.clearInterval(timer);
        document.removeEventListener('visibilitychange', onVis);
      };
    }, []);

    const nowMin = now.getHours() * 60 + now.getMinutes();
    const dow = now.getDay();
    const hijri = getHijriDate(now, hijriOffset);
    const isRamadhan = hijri.month === 9;

    const fajrMin = toMin(timings?.Fajr) ?? 270;
    const imsakMin = toMin(timings?.Imsak) ?? Math.max(0, fajrMin - 10);
    const dhuhaMin = toMin(timings?.Dhuha) ?? 390;
    const dhuhrMin = toMin(timings?.Dhuhr) ?? 720;
    const asrMin = toMin(timings?.Asr) ?? 915;
    const maghribMin = toMin(timings?.Maghrib) ?? 1080;
    const ishaMin = toMin(timings?.Isha) ?? 1155;

    let icon = <Sparkles className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />;
    let eyebrow = 'Amalan Saat Ini';
    let title = 'Jaga Dzikir & Tadabbur Harian';
    let subtitle = 'Luangkan beberapa menit untuk membaca Al-Qur’an atau berdzikir mengingat Allah.';
    let primaryLabel = 'Buka Panduan';
    let onPrimary = onOpenPanduan;
    let secondaryLabel: string | null = 'Baca Al-Fatihah';
    let onSecondary: (() => void) | null = () => onOpenSurah(1, 1);

    if (nextPrayer && nextPrayer.remainingSeconds > 0 && nextPrayer.remainingSeconds <= 600) {
      const minsLeft = Math.max(1, Math.ceil(nextPrayer.remainingSeconds / 60));
      icon = <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400" />;
      eyebrow = isRamadhan && nextPrayer.key === 'Maghrib' ? 'Menjelang Berbuka' : 'Waktu Sholat Mendekat';
      title = `${minsLeft} menit menuju ${nextPrayer.label} (${nextPrayer.timeStr})`;
      subtitle =
        isRamadhan && nextPrayer.key === 'Maghrib'
          ? 'Waktu mustajab berdoa menjelang berbuka puasa. Siapkan air dan kurma sesuai sunnah.'
          : 'Segera persiapkan wudhu, hentikan sejenak aktivitas, dan bersiap menyambut panggilan adzan.';
      primaryLabel = 'Dzikir & Doa';
      onPrimary = onOpenPanduan;
      secondaryLabel = null;
      onSecondary = null;
    } else if (isRamadhan && nowMin >= imsakMin - 90 && nowMin < fajrMin) {
      icon = <Moon className="w-4 h-4 text-amber-600 dark:text-amber-400" />;
      eyebrow = `Ramadhan Hari ke-${hijri.day} · Sahur`;
      title = 'Waktu Sahur & Perbanyak Istighfar';
      subtitle = `Batas Imsak ${timings?.Imsak || '-'} · Subuh ${timings?.Fajr || '-'}. Makan sahur penuh keberkahan.`;
      primaryLabel = 'Buka Ramadhan';
      onPrimary = onOpenPanduan;
      secondaryLabel = 'Tilawah';
      onSecondary = () => onOpenSurah(1, 1);
    } else if (dow === 5 && nowMin >= fajrMin && nowMin < maghribMin) {
      icon = <BookOpen className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />;
      eyebrow = 'Sunnah Hari Jumat';
      title = 'Saatnya Membaca QS. Al-Kahfi';
      subtitle = 'Perbanyak shalawat kepada Nabi ﷺ, mandi Jumat, dan manfaatkan waktu mustajab ba’da Ashar.';
      primaryLabel = 'Baca Al-Kahfi';
      onPrimary = () => onOpenSurah(18, 1);
      secondaryLabel = 'Checklist Jumat';
      onSecondary = onOpenPanduan;
    } else if (nowMin >= fajrMin && nowMin < dhuhrMin - 20) {
      icon = <Sunrise className="w-4 h-4 text-amber-600 dark:text-amber-400" />;
      eyebrow = nowMin >= dhuhaMin ? 'Waktu Dhuha & Pagi' : 'Waktu Pagi';
      title = nowMin >= dhuhaMin ? 'Dzikir Pagi & Sholat Dhuha' : 'Dzikir Pagi Pembuka Hari';
      subtitle =
        nowMin >= dhuhaMin
          ? 'Waktu Dhuha telah masuk. Kerjakan 2–4 rakaat dan sempurnakan dzikir pagi Anda.'
          : 'Awali aktivitas pagi dengan perlindungan dzikir pagi dan tilawah ringan.';
      primaryLabel = 'Buka Dzikir';
      onPrimary = onOpenPanduan;
      secondaryLabel = 'QS. Yasin';
      onSecondary = () => onOpenSurah(36, 1);
    } else if (nowMin >= asrMin && nowMin < maghribMin) {
      icon = <Sun className="w-4 h-4 text-orange-600 dark:text-orange-400" />;
      eyebrow = isRamadhan ? `Ramadhan Hari ke-${hijri.day} · Petang` : 'Waktu Petang';
      title = isRamadhan ? 'Dzikir Petang & Menjelang Buka' : 'Dzikir Petang Ba’da Ashar';
      subtitle = 'Penjaga ketenangan hati menjelang malam. Luangkan 5 menit untuk membaca dzikir petang.';
      primaryLabel = 'Dzikir Petang';
      onPrimary = onOpenPanduan;
      secondaryLabel = 'QS. Al-Mulk';
      onSecondary = () => onOpenSurah(67, 1);
    } else if (nowMin >= ishaMin || nowMin < fajrMin - 30) {
      icon = <Moon className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />;
      eyebrow = isRamadhan && hijri.day >= 21 ? '10 Malam Terakhir Ramadhan' : 'Amalan Malam';
      title =
        isRamadhan && hijri.day >= 21
          ? 'Hidupkan Malam Lailatul Qadr'
          : isRamadhan
            ? 'Tarawih, Tilawah & Al-Mulk'
            : 'QS. Al-Mulk & Tasbih Fatimah';
      subtitle =
        isRamadhan && hijri.day >= 21
          ? 'Perbanyak doa Allahumma innaka ‘afuwwun tuḥibbul-‘afwa fa‘fu ‘annī, qiyam & sedekah.'
          : 'Sebelum tidur, biasakan membaca Al-Mulk, Ayat Kursi, dan tasbih 33-33-34.';
      primaryLabel = 'Baca Al-Mulk';
      onPrimary = () => onOpenSurah(67, 1);
      secondaryLabel = 'Rutinitas Malam';
      onSecondary = onOpenPanduan;
    }

    const isWetWeather = weather?.kind === 'rain' || weather?.kind === 'storm';
    const showWeatherAlert =
      isWetWeather && nextPrayer !== null && nextPrayer.remainingSeconds > 0 && nextPrayer.remainingSeconds <= 5400;

    return (
      <motion.section
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, delay: 0.04, ease: [0.16, 1, 0.3, 1] }}
        aria-label="Rekomendasi Ibadah Saat Ini"
        className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-4 py-3.5 sm:px-5 sm:py-4 space-y-2.5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0 mt-0.5">
              {icon}
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                {eyebrow}
              </div>
              <div className="text-sm font-bold text-slate-900 dark:text-slate-100 leading-snug">
                {title}
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 leading-relaxed">
                {subtitle}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0 sm:justify-end">
            {typeof dailyWajibDone === 'number' && (
              <div className="flex items-center gap-1.5 pr-1">
                <MiniProgressRing
                  progress={(dailyWajibDone / 5) * 100}
                  size={40}
                  strokeWidth={3.5}
                  label={`${dailyWajibDone}/5`}
                  ariaLabel={`Sholat wajib selesai ${dailyWajibDone} dari 5`}
                />
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 sm:hidden">
                  Wajib
                </span>
              </div>
            )}
            <motion.button
              whileTap={{ scale: 0.96 }}
              type="button"
              onClick={onPrimary}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              {primaryLabel}
            </motion.button>
            {secondaryLabel && onSecondary && (
              <motion.button
                whileTap={{ scale: 0.96 }}
                type="button"
                onClick={onSecondary}
                className="min-h-[40px] px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                {secondaryLabel}
              </motion.button>
            )}
          </div>
        </div>
        {showWeatherAlert && nextPrayer && weather && (
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-xs text-sky-800 dark:text-sky-300">
            <strong>Info cuaca:</strong> Terpantau {weather.description.toLowerCase()} ({weather.tempC}°C) menjelang {nextPrayer.label} ({nextPrayer.timeStr}). Siapkan payung saat menuju masjid.
          </div>
        )}
      </motion.section>
    );
  }
);
