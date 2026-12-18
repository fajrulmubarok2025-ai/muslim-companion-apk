import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeftRight, ChevronLeft, ChevronRight, Flame } from 'lucide-react';
import type { DailyIbadahState } from '../types/app';
import { getMonthlyIbadahStats } from '../utils/storage';
import {
  DAYS_ID,
  HIJRI_MONTHS,
  MASEHI_MONTHS,
  formatDateKey,
  getDaysInHijriMonth,
  getFastingAndIslamicStatus,
  getHijriDate,
  getHolidayInfo,
  getPasaran,
  toArabicNum,
} from '../utils/hijriCalendar';

interface KalenderPanelProps {
  hijriOffset: number;
  onChangeHijriOffset: (nextOffset: number) => void;
  dailyIbadah?: DailyIbadahState;
}

export const KalenderPanel: React.FC<KalenderPanelProps> = React.memo(({
  hijriOffset,
  onChangeHijriOffset,
  dailyIbadah,
}) => {
  const [today, setToday] = useState(() => new Date());
  const todayKey = useMemo(() => formatDateKey(today), [today]);
  const initH = useMemo(() => getHijriDate(today, hijriOffset), [today, hijriOffset]);

  useEffect(() => {
    const syncMidnight = () => {
      const now = new Date();
      if (formatDateKey(now) !== todayKey) {
        setToday(now);
      }
    };
    const timer = window.setInterval(syncMidnight, 60000);
    const onVis = () => {
      if (document.visibilityState === 'visible') syncMidnight();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [todayKey]);

  const [calMode, setCalMode] = useState<'hijri' | 'indonesia'>('hijri');
  const [viewGregYear, setViewGregYear] = useState(today.getFullYear());
  const [viewGregMonth, setViewGregMonth] = useState(today.getMonth());
  const [viewHijriYear, setViewHijriYear] = useState(initH.year);
  const [viewHijriMonth, setViewHijriMonth] = useState(initH.month);
  const [selectedDateKey, setSelectedDateKey] = useState(todayKey);
  const [convOpen, setConvOpen] = useState(false);
  const [convDir, setConvDir] = useState<'m2h' | 'h2m'>('m2h');
  const [convGregInput, setConvGregInput] = useState(todayKey);
  const [convHijriDay, setConvHijriDay] = useState(initH.day);
  const [convHijriMonth, setConvHijriMonth] = useState(initH.month);
  const [convHijriYear, setConvHijriYear] = useState(initH.year);

  const goPrev = () => {
    if (calMode === 'indonesia') {
      if (viewGregMonth === 0) {
        setViewGregMonth(11);
        setViewGregYear((y) => y - 1);
      } else {
        setViewGregMonth((m) => m - 1);
      }
    } else {
      if (viewHijriMonth === 1) {
        setViewHijriMonth(12);
        setViewHijriYear((y) => y - 1);
      } else {
        setViewHijriMonth((m) => m - 1);
      }
    }
  };

  const goNext = () => {
    if (calMode === 'indonesia') {
      if (viewGregMonth === 11) {
        setViewGregMonth(0);
        setViewGregYear((y) => y + 1);
      } else {
        setViewGregMonth((m) => m + 1);
      }
    } else {
      if (viewHijriMonth === 12) {
        setViewHijriMonth(1);
        setViewHijriYear((y) => y + 1);
      } else {
        setViewHijriMonth((m) => m + 1);
      }
    }
  };

  const goToday = () => {
    const n = new Date();
    setToday(n);
    const h = getHijriDate(n, hijriOffset);
    setViewGregYear(n.getFullYear());
    setViewGregMonth(n.getMonth());
    setViewHijriYear(h.year);
    setViewHijriMonth(h.month);
    setSelectedDateKey(formatDateKey(n));
  };

  const { cellsData, mainTitle, subTitle, leadingEmpties, monthlyHolidays, monthlyFasting } = useMemo(() => {
    let rawCells: Array<{ date: Date; hijri: ReturnType<typeof getHijriDate> }> = [];
    let title = '';
    let sub = '';

    if (calMode === 'indonesia') {
      title = `${MASEHI_MONTHS[viewGregMonth]} ${viewGregYear}`;
      const dc = new Date(viewGregYear, viewGregMonth + 1, 0).getDate();
      for (let d = 1; d <= dc; d++) {
        const doj = new Date(viewGregYear, viewGregMonth, d);
        rawCells.push({ date: doj, hijri: getHijriDate(doj, hijriOffset) });
      }
      const fH = rawCells[0].hijri;
      const lH = rawCells[rawCells.length - 1].hijri;
      sub =
        fH.month === lH.month
          ? `${fH.monthName} ${fH.year} H`
          : `${fH.day} ${fH.monthName} ${fH.year} – ${lH.day} ${lH.monthName} ${lH.year} H`;
    } else {
      rawCells = getDaysInHijriMonth(viewHijriYear, viewHijriMonth, hijriOffset);
      title = `${HIJRI_MONTHS[viewHijriMonth - 1]} ${viewHijriYear} H`;
      if (rawCells.length > 0) {
        const ds = rawCells[0].date;
        const de = rawCells[rawCells.length - 1].date;
        sub = `${ds.getDate()} ${MASEHI_MONTHS[ds.getMonth()]} ${ds.getFullYear()} – ${de.getDate()} ${MASEHI_MONTHS[de.getMonth()]} ${de.getFullYear()}`;
      }
    }

    const enriched = rawCells.map((item) => ({
      ...item,
      key: formatDateKey(item.date),
      hol: getHolidayInfo(item.date, item.hijri),
      st: getFastingAndIslamicStatus(item.date, item.hijri),
    }));

    const mHolidays: Array<{ date: Date; key: string; name: string; type: 'libur' | 'cuti' }> = [];
    const mFasting: Array<{
      date: Date;
      key: string;
      hijri: ReturnType<typeof getHijriDate>;
      status: ReturnType<typeof getFastingAndIslamicStatus>;
    }> = [];

    enriched.forEach((item) => {
      if (item.hol) mHolidays.push({ date: item.date, key: item.key, name: item.hol.name, type: item.hol.type });
      if (
        item.st.items.some((x) => x.label !== 'Puasa Senin' && x.label !== 'Puasa Kamis') ||
        item.st.events.length > 0
      ) {
        mFasting.push({ date: item.date, key: item.key, hijri: item.hijri, status: item.st });
      }
    });

    return {
      cellsData: enriched,
      mainTitle: title,
      subTitle: sub,
      leadingEmpties: enriched.length > 0 ? enriched[0].date.getDay() : 0,
      monthlyHolidays: mHolidays,
      monthlyFasting: mFasting,
    };
  }, [calMode, hijriOffset, viewGregMonth, viewGregYear, viewHijriMonth, viewHijriYear]);

  const selectedObj =
    cellsData.find((c) => c.key === selectedDateKey) ||
    cellsData.find((c) => c.key === todayKey) ||
    cellsData[0];

  const selHol = selectedObj ? selectedObj.hol : null;
  const selStatus = selectedObj ? selectedObj.st : null;

  const heatmapYear = selectedObj ? selectedObj.date.getFullYear() : viewGregYear;
  const heatmapMonth = selectedObj ? selectedObj.date.getMonth() : viewGregMonth;
  const monthlyHeatmap = useMemo(
    () =>
      dailyIbadah
        ? getMonthlyIbadahStats(dailyIbadah, heatmapYear, heatmapMonth)
        : null,
    [dailyIbadah, heatmapYear, heatmapMonth]
  );

  return (
    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4 shadow-xs">
      <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 gap-1 max-w-md">
        <button
          type="button"
          onClick={() => setCalMode('hijri')}
          className={`min-h-[40px] rounded-lg text-xs font-bold transition-colors ${
            calMode === 'hijri'
              ? 'bg-emerald-600 text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          Kalender Hijriah
        </button>
        <button
          type="button"
          onClick={() => setCalMode('indonesia')}
          className={`min-h-[40px] rounded-lg text-xs font-bold transition-colors ${
            calMode === 'indonesia'
              ? 'bg-emerald-600 text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          Kalender Indonesia
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column: Navigation + Monthly Grid + Legend */}
        <div className="lg:col-span-7 space-y-3.5">
          {/* Header Navigation */}
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={goPrev}
              aria-label="Bulan sebelumnya"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="text-center min-w-0 flex-1">
              <div className="text-sm sm:text-base font-extrabold text-emerald-700 dark:text-emerald-400 uppercase truncate">
                {mainTitle}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 truncate">{subTitle}</div>
            </div>
            <button
              type="button"
              onClick={goToday}
              className="min-h-[44px] px-3.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold shrink-0 transition-colors"
            >
              Hari Ini
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Bulan berikutnya"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Weekdays */}
          <div className="grid grid-cols-7 gap-1">
            {['AHD', 'SEN', 'SEL', 'RAB', 'KAM', 'JUM', 'SAB'].map((d, idx) => (
              <div
                key={d}
                className={`text-center text-[11px] font-bold py-1.5 rounded-lg ${
                  idx === 0
                    ? 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300'
                    : idx === 5
                      ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                      : 'bg-slate-100/90 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300'
                }`}
              >
                {d}
              </div>
            ))}
          </div>

          {/* Calendar Grid */}
          <div className="grid grid-cols-7 gap-1">
            {Array.from({ length: leadingEmpties }).map((_, idx) => (
              <div key={`empty-${idx}`} className="min-h-[58px]" />
            ))}
            {cellsData.map((item) => {
              const { date, hijri, key, hol, st } = item;
              const dow = date.getDay();
              const isToday = key === todayKey;
              const isSelected = selectedObj && selectedObj.key === key;

              const dots: string[] = [];
              if (calMode === 'hijri') {
                st.items.forEach((it) => {
                  if (it.type === 'haram') dots.push('bg-rose-500');
                  else if (it.type === 'wajib') dots.push('bg-purple-500');
                  else if (it.type === 'bidh') dots.push('bg-sky-500');
                  else dots.push('bg-emerald-500');
                });
              } else {
                if (hol?.type === 'libur') dots.push('bg-rose-500');
                if (hol?.type === 'cuti') dots.push('bg-amber-500');
                if (st.items.some((x) => x.type === 'bidh' || x.type === 'wajib')) dots.push('bg-sky-500');
                else if (st.items.some((x) => x.type === 'sunnah')) dots.push('bg-emerald-500');
              }

              const numColor =
                dow === 0 || hol?.type === 'libur'
                  ? 'text-rose-600 dark:text-rose-400'
                  : dow === 5
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : hol?.type === 'cuti'
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-slate-900 dark:text-slate-100';

              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSelectedDateKey(key)}
                  className={`min-h-[60px] p-1 sm:p-1.5 rounded-xl border flex flex-col justify-between text-left transition-colors ${
                    isSelected
                      ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50 ring-1 ring-emerald-500/20'
                      : isToday
                        ? 'border-amber-500 bg-amber-50/90 dark:bg-amber-950/40'
                        : 'border-transparent bg-slate-50/90 dark:bg-slate-800/45 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <div className="flex items-start justify-between w-full gap-0.5">
                    <span className={`text-xs sm:text-sm font-extrabold tabular-nums leading-none ${numColor}`}>
                      {calMode === 'indonesia' ? date.getDate() : hijri.day}
                    </span>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 leading-none">
                      {toArabicNum(hijri.day)}
                    </span>
                  </div>
                  <div className="flex justify-center gap-0.5 min-h-[5px]">
                    {dots.slice(0, 3).map((c, idx) => (
                      <span key={idx} className={`w-1.5 h-1.5 rounded-full ${c}`} />
                    ))}
                  </div>
                  <div className="text-[9px] text-center text-slate-500 dark:text-slate-400 truncate w-full">
                    {calMode === 'indonesia'
                      ? getPasaran(date)
                      : `${date.getDate()} ${MASEHI_MONTHS[date.getMonth()].slice(0, 3)}`}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Legend */}
          <div className="flex flex-wrap gap-x-4 gap-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
            {calMode === 'hijri' ? (
              <>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" /> Senin/Kamis/Sunnah
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-sky-500" /> Ayyamul Bidh (13-15)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-purple-500" /> Puasa Ramadhan
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-rose-500" /> Haram Puasa
                </span>
              </>
            ) : (
              <>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-rose-500" /> Libur Nasional
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-amber-500" /> Cuti Bersama
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" /> Puasa Sunnah
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-sky-500" /> Ayyamul Bidh/Wajib
                </span>
              </>
            )}
          </div>
        </div>

        {/* Right Column: Selected Date Detail + Monthly Agenda + Isbat Adjustment */}
        <div className="lg:col-span-5 space-y-4">
          {/* Selected Date Detail */}
          {selectedObj && (
            <div className="p-4 rounded-xl bg-slate-50/90 dark:bg-slate-800/45 border border-slate-200/80 dark:border-slate-800 text-xs sm:text-sm space-y-1.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                Detail Tanggal Terpilih
              </div>
              <div className="font-bold text-slate-900 dark:text-slate-100">
                {selectedObj.date.toLocaleDateString('id-ID', {
                  weekday: 'long',
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                })}{' '}
                <span className="font-medium text-slate-500 dark:text-slate-400">
                  · {DAYS_ID[selectedObj.date.getDay()]} {getPasaran(selectedObj.date)}
                </span>
              </div>
              <div className="text-slate-700 dark:text-slate-300">
                Hijriah:{' '}
                <strong>
                  {selectedObj.hijri.day} {selectedObj.hijri.monthName} {selectedObj.hijri.year} H
                </strong>
              </div>
              {selHol && (
                <div className="text-rose-600 dark:text-rose-400 font-semibold">
                  {selHol.type === 'cuti' ? 'Cuti Bersama' : 'Libur Nasional'}: {selHol.name}
                </div>
              )}
              {selStatus && selStatus.events.length > 0 && (
                <div className="text-purple-700 dark:text-purple-400 font-semibold">
                  Momen Islam: {selStatus.events.join(' · ')}
                </div>
              )}
              {selStatus && selStatus.items.length > 0 && (
                <div className="text-emerald-700 dark:text-emerald-400 font-semibold">
                  Status Puasa: {selStatus.items.map((x) => x.label).join(' · ')}
                </div>
              )}
              {!selHol && (!selStatus || (selStatus.events.length === 0 && selStatus.items.length === 0)) && (
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Tidak ada jadwal puasa khusus atau hari libur nasional.
                </div>
              )}
            </div>
          )}

          {/* Monthly Events */}
          <div className="space-y-2">
            <div className="text-xs font-bold text-slate-700 dark:text-slate-300">
              {calMode === 'hijri'
                ? `Agenda Puasa & Momen Bulan ${HIJRI_MONTHS[viewHijriMonth - 1]}`
                : `Tanggal Merah & Cuti Bersama (${MASEHI_MONTHS[viewGregMonth]} ${viewGregYear})`}
            </div>
            {calMode === 'hijri' ? (
              <div className="space-y-1.5 max-h-80 overflow-y-auto pr-0.5">
                <div className="flex justify-between gap-2 p-2.5 rounded-xl bg-slate-50/90 dark:bg-slate-800/45 text-xs">
                  <span className="font-bold text-emerald-700 dark:text-emerald-400">Setiap Senin &amp; Kamis</span>
                  <span className="text-slate-600 dark:text-slate-300">Puasa Sunnah</span>
                </div>
                {monthlyFasting.map((ev) => {
                  const isRowSelected = selectedObj && selectedObj.key === ev.key;
                  const lbls = [
                    ...ev.status.events,
                    ...ev.status.items
                      .filter((x) => x.label !== 'Puasa Senin' && x.label !== 'Puasa Kamis')
                      .map((x) => x.label),
                  ];
                  return (
                    <button
                      key={ev.key}
                      type="button"
                      onClick={() => setSelectedDateKey(ev.key)}
                      className={`w-full text-left flex flex-wrap justify-between gap-2 p-2.5 rounded-xl border text-xs transition-colors ${
                        isRowSelected
                          ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500'
                          : 'bg-slate-50/90 dark:bg-slate-800/45 border-transparent hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <span
                        className={`font-bold tabular-nums ${
                          ev.status.isHaram ? 'text-rose-600 dark:text-rose-400' : 'text-sky-700 dark:text-sky-400'
                        }`}
                      >
                        {ev.hijri.day} {ev.hijri.monthName.slice(0, 8)} ({ev.date.getDate()}{' '}
                        {MASEHI_MONTHS[ev.date.getMonth()].slice(0, 3)})
                      </span>
                      <span className="text-slate-700 dark:text-slate-300">{[...new Set(lbls)].join(' · ')}</span>
                    </button>
                  );
                })}
              </div>
            ) : monthlyHolidays.length === 0 ? (
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Tidak ada libur nasional atau cuti bersama pada bulan ini.
              </div>
            ) : (
              <div className="space-y-1.5 max-h-80 overflow-y-auto pr-0.5">
                {monthlyHolidays.map((h) => {
                  const isRowSelected = selectedObj && selectedObj.key === h.key;
                  return (
                    <button
                      key={h.key}
                      type="button"
                      onClick={() => setSelectedDateKey(h.key)}
                      className={`w-full text-left flex flex-wrap justify-between gap-2 p-2.5 rounded-xl border text-xs transition-colors ${
                        isRowSelected
                          ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500'
                          : 'bg-slate-50/90 dark:bg-slate-800/45 border-transparent hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <span
                        className={`font-bold tabular-nums ${
                          h.type === 'cuti' ? 'text-amber-600 dark:text-amber-400' : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {h.date.getDate()} {MASEHI_MONTHS[h.date.getMonth()].slice(0, 3)}
                      </span>
                      <span className="text-slate-700 dark:text-slate-300">
                        {h.name} ({h.type === 'cuti' ? 'Cuti Bersama' : 'Libur Nasional'})
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Sidang Isbat Offset */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
            <span>Koreksi Kalender Hijriah (Sidang Isbat):</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Kurangi koreksi hari Hijriah"
                onClick={() => hijriOffset > -2 && onChangeHijriOffset(hijriOffset - 1)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-900 dark:text-slate-100 font-bold text-base transition-colors"
              >
                −
              </button>
              <strong className="min-w-[44px] text-center tabular-nums text-slate-900 dark:text-slate-100">
                {hijriOffset > 0 ? `+${hijriOffset}` : hijriOffset} hr
              </strong>
              <button
                type="button"
                aria-label="Tambah koreksi hari Hijriah"
                onClick={() => hijriOffset < 2 && onChangeHijriOffset(hijriOffset + 1)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-900 dark:text-slate-100 font-bold text-base transition-colors"
              >
                +
              </button>
            </div>
          </div>

          {/* Bidirectional Gregorian <-> Hijri Converter & Pasaran Jawa Finder */}
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
            <button
              type="button"
              onClick={() => setConvOpen((v) => !v)}
              className="w-full min-h-[40px] px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center justify-between gap-2"
            >
              <span className="flex items-center gap-2">
                <ArrowLeftRight className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>Konverter Tanggal Masehi ↔ Hijriah &amp; Pasaran</span>
              </span>
              <span className="text-emerald-600 dark:text-emerald-400">{convOpen ? 'Tutup' : 'Buka'}</span>
            </button>

            {convOpen && (() => {
              let resultDate: Date | null = null;
              if (convDir === 'm2h') {
                const parsed = new Date(`${convGregInput}T12:00:00`);
                if (!Number.isNaN(parsed.getTime())) resultDate = parsed;
              } else {
                const cells = getDaysInHijriMonth(convHijriYear, convHijriMonth, hijriOffset);
                const match = cells.find((c) => c.hijri.day === convHijriDay) || cells[cells.length - 1];
                if (match) resultDate = match.date;
              }
              const resHijri = resultDate ? getHijriDate(resultDate, hijriOffset) : null;
              const resStatus = resultDate && resHijri ? getFastingAndIslamicStatus(resultDate, resHijri) : null;

              return (
                <div className="p-3.5 rounded-xl bg-slate-50/90 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-3">
                  <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                    <button
                      type="button"
                      onClick={() => setConvDir('m2h')}
                      className={`min-h-[34px] rounded-md text-xs font-bold transition-colors ${
                        convDir === 'm2h'
                          ? 'bg-emerald-600 text-white'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      Masehi → Hijriah
                    </button>
                    <button
                      type="button"
                      onClick={() => setConvDir('h2m')}
                      className={`min-h-[34px] rounded-md text-xs font-bold transition-colors ${
                        convDir === 'h2m'
                          ? 'bg-emerald-600 text-white'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      Hijriah → Masehi
                    </button>
                  </div>

                  {convDir === 'm2h' ? (
                    <label className="block space-y-1">
                      <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                        Pilih Tanggal Masehi
                      </span>
                      <input
                        type="date"
                        value={convGregInput}
                        onChange={(e) => setConvGregInput(e.target.value)}
                        className="w-full min-h-[40px] px-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-slate-100"
                      />
                    </label>
                  ) : (
                    <div className="grid grid-cols-3 gap-2">
                      <label className="space-y-1">
                        <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">Tgl (1–30)</span>
                        <input
                          type="number"
                          min={1}
                          max={30}
                          value={convHijriDay}
                          onChange={(e) => setConvHijriDay(Math.max(1, Math.min(30, Number(e.target.value) || 1)))}
                          className="w-full min-h-[40px] px-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold tabular-nums text-slate-900 dark:text-slate-100"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">Bulan</span>
                        <select
                          value={convHijriMonth}
                          onChange={(e) => setConvHijriMonth(Number(e.target.value))}
                          className="w-full min-h-[40px] px-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-slate-100"
                        >
                          {HIJRI_MONTHS.map((m, idx) => (
                            <option key={m} value={idx + 1}>
                              {idx + 1}. {m}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="space-y-1">
                        <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">Tahun H</span>
                        <input
                          type="number"
                          min={1300}
                          max={1600}
                          value={convHijriYear}
                          onChange={(e) => setConvHijriYear(Math.max(1300, Math.min(1600, Number(e.target.value) || initH.year)))}
                          className="w-full min-h-[40px] px-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold tabular-nums text-slate-900 dark:text-slate-100"
                        />
                      </label>
                    </div>
                  )}

                  {resultDate && resHijri && (
                    <div className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-800 space-y-1.5 text-xs">
                      <div className="font-bold text-slate-900 dark:text-slate-100">
                        {DAYS_ID[resultDate.getDay()]} {getPasaran(resultDate)}, {resultDate.getDate()}{' '}
                        {MASEHI_MONTHS[resultDate.getMonth()]} {resultDate.getFullYear()}
                      </div>
                      <div className="font-semibold text-emerald-700 dark:text-emerald-400">
                        Hijriah: {resHijri.day} {resHijri.monthName} {resHijri.year} H
                      </div>
                      {resStatus && resStatus.items.length > 0 && (
                        <div className="text-[11px] text-sky-700 dark:text-sky-400">
                          Puasa: {resStatus.items.map((x) => x.label).join(' · ')}
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setViewGregYear(resultDate!.getFullYear());
                          setViewGregMonth(resultDate!.getMonth());
                          setViewHijriYear(resHijri.year);
                          setViewHijriMonth(resHijri.month);
                          setSelectedDateKey(formatDateKey(resultDate!));
                        }}
                        className="mt-1 min-h-[34px] px-3 rounded-lg bg-emerald-600 text-white text-[11px] font-semibold"
                      >
                        Lihat di Kalender
                      </button>
                    </div>
                  )}
                </div>
              );
            })()}
          </div>

          {/* Monthly Worship Heatmap */}
          {monthlyHeatmap && (
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <Flame className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>
                    Heatmap Ibadah ({MASEHI_MONTHS[heatmapMonth]} {heatmapYear})
                  </span>
                </span>
                <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                  {monthlyHeatmap.perfectDays} hr penuh 5/5
                </span>
              </div>

              <div className="grid grid-cols-7 gap-1">
                {Array.from({
                  length: new Date(heatmapYear, heatmapMonth, 1).getDay(),
                }).map((_, idx) => (
                  <div key={`hm-emp-${idx}`} className="h-7" />
                ))}
                {monthlyHeatmap.days.map((d) => {
                  const tone =
                    d.wajibCount === 0
                      ? 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                      : d.wajibCount === 1
                        ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                        : d.wajibCount === 2
                          ? 'bg-emerald-200 dark:bg-emerald-900/70 text-emerald-900 dark:text-emerald-200'
                          : d.wajibCount <= 4
                            ? 'bg-emerald-400 dark:bg-emerald-700 text-white'
                            : 'bg-emerald-600 dark:bg-emerald-500 text-white';
                  return (
                    <button
                      key={d.dateKey}
                      type="button"
                      onClick={() => setSelectedDateKey(d.dateKey)}
                      title={`${d.dayNum} ${MASEHI_MONTHS[heatmapMonth]}: ${d.wajibCount}/5 Wajib${d.sunnahCount > 0 ? `, ${d.sunnahCount} Sunnah` : ''}`}
                      className={`h-7 rounded-md text-[10px] font-bold tabular-nums flex items-center justify-center ${tone} ${
                        selectedObj?.key === d.dateKey ? 'ring-2 ring-amber-500' : ''
                      }`}
                    >
                      {d.dayNum}
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-3 gap-2 text-[11px]">
                <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800/60">
                  <div className="text-slate-500 dark:text-slate-400">Sholat Wajib</div>
                  <div className="font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                    {monthlyHeatmap.totalWajibDone}/{monthlyHeatmap.totalWajibPossible}
                  </div>
                </div>
                <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800/60">
                  <div className="text-slate-500 dark:text-slate-400">Sunnah &amp; Dzikir</div>
                  <div className="font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                    {monthlyHeatmap.totalSunnah} · {monthlyHeatmap.totalDzikir}
                  </div>
                </div>
                <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800/60">
                  <div className="text-slate-500 dark:text-slate-400">Tilawah</div>
                  <div className="font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                    {monthlyHeatmap.totalQuranRead} sesi
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
});
