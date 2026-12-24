import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Moon,
  Sparkles,
  Volume2,
} from 'lucide-react';
import {
  MASEHI_MONTHS,
  formatDateKey,
  getDaysInHijriMonth,
  getDaysUntilRamadhan,
} from '../utils/hijriCalendar';
import { copyTextSafe, speakArabicOrIndo } from '../utils/notifications';
import { calculateOfflinePrayerTimes, inferIndonesiaTzOffsetHours } from '../utils/offlinePrayerTimes';
import { MiniProgressRing } from './UiPrimitives';

interface RamadhanHubSectionProps {
  hijriOffset: number;
  lat?: number;
  lon?: number;
  locationName?: string;
  onOpenSurah?: (surahNum: number, ayatNum?: number) => void;
  onToast: (msg: string) => void;
}

type RamadhanCheckKey =
  | 'sahur'
  | 'puasa'
  | 'wajib5'
  | 'tarawih'
  | 'tilawah'
  | 'dzikir'
  | 'sedekah';

const RAMADHAN_CHECKLIST_ITEMS: Array<{ key: RamadhanCheckKey; label: string; hint: string }> = [
  { key: 'sahur', label: 'Makan Sahur', hint: 'Mengakhirkan sahur penuh keberkahan' },
  { key: 'puasa', label: 'Menjaga Puasa', hint: 'Menahan lapar, dahaga, & lisan' },
  { key: 'wajib5', label: 'Sholat 5 Waktu', hint: 'Tepat waktu / berjamaah di masjid' },
  { key: 'tarawih', label: 'Tarawih & Witir', hint: 'Qiyam Ramadhan bersama imam/sendiri' },
  { key: 'tilawah', label: 'Tilawah Al-Qur’an', hint: 'Minimal 1 juz atau sesuai kemampuan' },
  { key: 'dzikir', label: 'Dzikir Pagi & Petang', hint: 'Doa mustajab menjelang berbuka' },
  { key: 'sedekah', label: 'Sedekah Harian', hint: 'Berbagi takjil, infaq, atau senyuman' },
];

const RAMADHAN_DOAS = [
  {
    title: 'Niat Puasa Ramadhan',
    arab: 'نَوَيْتُ صَوْمَ غَدٍ عَنْ أَدَاءِ فَرْضِ شَهْرِ رَمَضَانَ هٰذِهِ السَّنَةِ لِلّٰهِ تَعَالٰى',
    latin: 'Nawaitu ṣauma ghadin ‘an adā’i farḍi syahri ramaḍāna hāżihis-sanati lillāhi ta‘ālā.',
    arti: 'Aku niat berpuasa esok hari untuk menunaikan fardhu di bulan Ramadhan tahun ini karena Allah Ta’ala.',
    source: 'Lafadz niat ulama Syafi’iyah (cukup juga diniatkan dalam hati pada malam hari).',
  },
  {
    title: 'Doa Berbuka Puasa (Shahih)',
    arab: 'ذَهَبَ الظَّمَأُ وَابْتَلَّتِ الْعُرُوْقُ وَثَبَتَ الْأَجْرُ إِنْ شَاءَ اللّٰهُ',
    latin: 'Żahabaẓ-ẓama’u wabtallatil-‘urūqu wa ṡabatal-ajru in syā’allāh.',
    arti: 'Telah hilang rasa haus, telah basah urat-urat, dan telah tetap pahala insya Allah.',
    source: 'HR. Abu Dawud no. 2357',
  },
  {
    title: 'Doa Malam Lailatul Qadr',
    arab: 'اَللّٰهُمَّ إِنَّكَ عَفُوٌّ تُحِبُّ الْعَفْوَ فَاعْفُ عَنِّيْ',
    latin: 'Allāhumma innaka ‘afuwwun tuḥibbul-‘afwa fa‘fu ‘annī.',
    arti: 'Ya Allah, sesungguhnya Engkau Maha Pemaaf dan mencintai pemaafan, maka maafkanlah aku.',
    source: 'HR. Tirmidzi no. 3513',
  },
];

const CHECKLIST_STORAGE_KEY = 'ramadhanChecklistLog';

type ChecklistLog = Record<string, Partial<Record<RamadhanCheckKey, boolean>>>;

function loadChecklistLog(): ChecklistLog {
  try {
    const raw = localStorage.getItem(CHECKLIST_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as ChecklistLog) : {};
  } catch {
    return {};
  }
}

export const RamadhanHubSection: React.FC<RamadhanHubSectionProps> = React.memo(({
  hijriOffset,
  lat = -6.2088,
  lon = 106.8456,
  locationName = 'Jakarta',
  onOpenSurah,
  onToast,
}) => {
  const today = useMemo(() => new Date(), []);
  const todayKey = formatDateKey(today);
  const ramadhanStatus = useMemo(
    () => getDaysUntilRamadhan(today, hijriOffset),
    [today, hijriOffset]
  );
  const [subTab, setSubTab] = useState<'imsakiyah' | 'amalan' | 'doa'>('imsakiyah');
  const [log, setLog] = useState<ChecklistLog>(() => loadChecklistLog());

  const todayChecks = log[todayKey] || {};
  const doneToday = RAMADHAN_CHECKLIST_ITEMS.filter((it) => todayChecks[it.key]).length;
  const donePct = Math.round((doneToday / RAMADHAN_CHECKLIST_ITEMS.length) * 100);

  const toggleItem = (key: RamadhanCheckKey) => {
    setLog((prev) => {
      const nextDay = { ...(prev[todayKey] || {}), [key]: !prev[todayKey]?.[key] };
      const next: ChecklistLog = { ...prev, [todayKey]: nextDay };
      try {
        localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore quota errors
      }
      return next;
    });
  };

  const tzOffset = inferIndonesiaTzOffsetHours(lon);
  const tzLabel = tzOffset === 9 ? 'WIT' : tzOffset === 8 ? 'WITA' : 'WIB';

  const imsakiyahRows = useMemo(() => {
    const days = getDaysInHijriMonth(ramadhanStatus.ramadhanYear, 9, hijriOffset);
    return days.map((entry) => ({
      dateKey: formatDateKey(entry.date),
      ramadhanDay: entry.hijri.day,
      gregLabel: `${entry.date.getDate()} ${MASEHI_MONTHS[entry.date.getMonth()].slice(0, 3)}`,
      timings: calculateOfflinePrayerTimes(entry.date, lat, lon, tzOffset),
    }));
  }, [hijriOffset, lat, lon, ramadhanStatus.ramadhanYear, tzOffset]);

  const handleCopySchedule = async () => {
    const lines = [
      `Jadwal Imsakiyah Ramadhan ${ramadhanStatus.ramadhanYear} H`,
      `Lokasi: ${locationName} (${tzLabel}) · Kalkulasi Kemenag`,
      'Hari | Tanggal | Imsak | Subuh | Dzuhur | Ashar | Buka | Isya',
      ...imsakiyahRows.map(
        (r) =>
          `${r.ramadhanDay} | ${r.gregLabel} | ${r.timings.Imsak} | ${r.timings.Fajr} | ${r.timings.Dhuhr} | ${r.timings.Asr} | ${r.timings.Maghrib} | ${r.timings.Isha}`
      ),
    ];
    const ok = await copyTextSafe(lines.join('\n'));
    onToast(ok ? 'Jadwal Imsakiyah 30 hari disalin' : 'Gagal menyalin jadwal');
  };

  return (
    <div className="space-y-4">
      {/* Banner Countdown / Status Ramadhan */}
      <div className="rounded-2xl hero-accent-bg text-white p-4 sm:p-5 space-y-2.5 border border-emerald-500/30">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5 min-w-0">
            <div className="text-[11px] font-bold uppercase tracking-wider text-amber-200 flex items-center gap-1.5">
              <Moon className="w-3.5 h-3.5" />
              <span>
                {ramadhanStatus.isRamadhan
                  ? ramadhanStatus.isLastTenNights
                    ? '10 Malam Terakhir · Lailatul Qadr'
                    : `Ramadhan ${ramadhanStatus.ramadhanYear} H`
                  : `Menuju Ramadhan ${ramadhanStatus.ramadhanYear} H`}
              </span>
            </div>
            <div className="text-lg sm:text-xl font-extrabold tabular-nums leading-snug">
              {ramadhanStatus.isRamadhan
                ? `Hari ke-${ramadhanStatus.dayOfRamadhan} Ramadhan`
                : `${ramadhanStatus.daysUntil} hari lagi menuju 1 Ramadhan`}
            </div>
            <div className="text-xs text-emerald-100/90">
              {ramadhanStatus.startDate
                ? `Perkiraan awal: ${ramadhanStatus.startDate.toLocaleDateString('id-ID', {
                    weekday: 'long',
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  })}`
                : 'Sesuaikan koreksi tanggal Hijriah bila mengikuti penetapan sidang isbat.'}
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <div className="bg-white/10 border border-white/20 rounded-xl px-3 py-2 text-center">
              <div className="text-[10px] uppercase tracking-wider text-emerald-100/80">Target Hari Ini</div>
              <div className="text-base font-extrabold tabular-nums text-amber-200">
                {doneToday}/{RAMADHAN_CHECKLIST_ITEMS.length}
              </div>
            </div>
          </div>
        </div>
        {onOpenSurah && (
          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={() => onOpenSurah(2, 183)}
              className="min-h-[34px] px-3 py-1 rounded-lg bg-white/15 hover:bg-white/25 border border-white/20 text-xs font-semibold transition-colors"
            >
              QS. Al-Baqarah: 183 (Ayat Puasa)
            </button>
            <button
              type="button"
              onClick={() => onOpenSurah(97, 1)}
              className="min-h-[34px] px-3 py-1 rounded-lg bg-white/15 hover:bg-white/25 border border-white/20 text-xs font-semibold transition-colors"
            >
              QS. Al-Qadr
            </button>
          </div>
        )}
      </div>

      {/* Sub-Tabs */}
      <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
        {(
          [
            { id: 'imsakiyah', label: 'Imsakiyah 30 Hr' },
            { id: 'amalan', label: 'Checklist Harian' },
            { id: 'doa', label: 'Niat & Doa' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id)}
            className={`min-h-[38px] px-2 rounded-lg text-xs font-bold transition-colors ${
              subTab === t.id
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {subTab === 'imsakiyah' && (
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs text-slate-600 dark:text-slate-400">
              Estimasi offline untuk <strong>{locationName}</strong> ({tzLabel}) · Sudut Kemenag RI
            </div>
            <button
              type="button"
              onClick={handleCopySchedule}
              className="min-h-[36px] px-3 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Salin Tabel</span>
            </button>
          </div>
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 overflow-x-auto bg-white dark:bg-slate-900">
            <table className="w-full text-xs text-left tabular-nums min-w-[500px]">
              <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300">
                <tr>
                  <th className="px-2.5 py-2.5 font-bold">Ram</th>
                  <th className="px-2.5 py-2.5 font-bold">Tanggal</th>
                  <th className="px-2.5 py-2.5 font-bold text-amber-700 dark:text-amber-300">Imsak</th>
                  <th className="px-2.5 py-2.5 font-bold">Subuh</th>
                  <th className="px-2.5 py-2.5 font-bold">Dzuhur</th>
                  <th className="px-2.5 py-2.5 font-bold">Ashar</th>
                  <th className="px-2.5 py-2.5 font-bold text-emerald-700 dark:text-emerald-400">Buka</th>
                  <th className="px-2.5 py-2.5 font-bold">Isya</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {imsakiyahRows.map((row) => {
                  const isToday = row.dateKey === todayKey;
                  const isLastTen = row.ramadhanDay >= 21;
                  return (
                    <tr
                      key={row.dateKey}
                      className={
                        isToday
                          ? 'bg-emerald-50 dark:bg-emerald-950/45 font-bold'
                          : isLastTen
                            ? 'bg-amber-50/35 dark:bg-amber-950/15'
                            : ''
                      }
                    >
                      <td className="px-2.5 py-2 font-bold text-slate-900 dark:text-slate-100">
                        {row.ramadhanDay}
                        {isToday ? ' *' : ''}
                      </td>
                      <td className="px-2.5 py-2 text-slate-600 dark:text-slate-400 whitespace-nowrap">
                        {row.gregLabel}
                      </td>
                      <td className="px-2.5 py-2 font-mono font-semibold text-amber-700 dark:text-amber-300">
                        {row.timings.Imsak}
                      </td>
                      <td className="px-2.5 py-2 font-mono text-slate-800 dark:text-slate-200">
                        {row.timings.Fajr}
                      </td>
                      <td className="px-2.5 py-2 font-mono text-slate-800 dark:text-slate-200">
                        {row.timings.Dhuhr}
                      </td>
                      <td className="px-2.5 py-2 font-mono text-slate-800 dark:text-slate-200">
                        {row.timings.Asr}
                      </td>
                      <td className="px-2.5 py-2 font-mono font-bold text-emerald-700 dark:text-emerald-400">
                        {row.timings.Maghrib}
                      </td>
                      <td className="px-2.5 py-2 font-mono text-slate-800 dark:text-slate-200">
                        {row.timings.Isha}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Catatan: Baris berlatar hangat menandai 10 hari terakhir Ramadhan. Pastikan tetap mencocokkan penetapan awal Ramadhan resmi setempat.
          </p>
        </div>
      )}

      {subTab === 'amalan' && (
        <div className="space-y-3">
          <div className="rounded-2xl surface-subtle border border-slate-200/80 dark:border-slate-800 p-3.5 flex items-center gap-3">
            <MiniProgressRing
              progress={donePct}
              size={48}
              strokeWidth={4}
              label={`${doneToday}/${RAMADHAN_CHECKLIST_ITEMS.length}`}
              ariaLabel={`Amalan Ramadhan hari ini ${doneToday} dari ${RAMADHAN_CHECKLIST_ITEMS.length}`}
            />
            <div>
              <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Checklist Amalan Harian
              </div>
              <div className="text-xs text-slate-600 dark:text-slate-400">
                {donePct === 100
                  ? 'Masya Allah, semua target hari ini selesai!'
                  : 'Tandai setiap kebaikan yang sudah dikerjakan hari ini.'}
              </div>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {RAMADHAN_CHECKLIST_ITEMS.map((item) => {
              const checked = Boolean(todayChecks[item.key]);
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => toggleItem(item.key)}
                  aria-pressed={checked}
                  className={`min-h-[54px] px-3.5 py-2.5 rounded-xl border text-left flex items-center justify-between gap-2 transition-colors ${
                    checked
                      ? 'bg-emerald-600 border-emerald-600 text-white'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800/70'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold">{item.label}</div>
                    <div
                      className={`text-[11px] truncate ${
                        checked ? 'text-white/85' : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {item.hint}
                    </div>
                  </div>
                  <span
                    className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 border ${
                      checked
                        ? 'bg-white/20 border-white/40 text-white'
                        : 'border-slate-300 dark:border-slate-600'
                    }`}
                  >
                    {checked && <Check className="w-3.5 h-3.5" />}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {subTab === 'doa' && (
        <div className="space-y-3">
          {RAMADHAN_DOAS.map((d) => (
            <article
              key={d.title}
              className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-sm font-bold text-slate-900 dark:text-slate-100">
                  <Sparkles className="w-4 h-4 text-amber-500 shrink-0" />
                  <span>{d.title}</span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => speakArabicOrIndo(d.arab, 'ar-SA')}
                    aria-label={`Dengar ${d.title}`}
                    className="min-h-[34px] px-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1"
                  >
                    <Volume2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const ok = await copyTextSafe(`${d.title}\n\n${d.arab}\n${d.latin}\n"${d.arti}"\n(${d.source})`);
                      onToast(ok ? 'Doa disalin ke clipboard' : 'Gagal menyalin');
                    }}
                    aria-label={`Salin ${d.title}`}
                    className="min-h-[34px] px-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <div className="arab-font text-xl text-right leading-[2.1] text-slate-900 dark:text-slate-100" dir="rtl">
                {d.arab}
              </div>
              <div className="text-xs italic text-emerald-700 dark:text-emerald-400">{d.latin}</div>
              <div className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                &ldquo;{d.arti}&rdquo;
              </div>
              <div className="text-[11px] font-semibold text-amber-700 dark:text-amber-400">
                {d.source}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
});
