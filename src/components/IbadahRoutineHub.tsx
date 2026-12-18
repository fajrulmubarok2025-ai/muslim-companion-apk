import React, { useMemo, useState } from 'react';
import { Check, Moon, Plus, RotateCcw, Sparkles, Sun, Volume2 } from 'lucide-react';
import {
  NIGHT_ROUTINE_STEPS,
  OBLIGATORY_PRAYER_META,
  RAWATIB_SLOTS,
} from '../data/extendedIslamicGuides';
import type {
  NightRoutineState,
  QadhaPuasaTracker,
  QadhaSholatCounts,
  RawatibDailyState,
  WajibPrayerKey,
} from '../types/app';
import { formatDateKey } from '../utils/hijriCalendar';
import { speakArabicOrIndo } from '../utils/notifications';
import { loadRawatibWeeklyHistory } from '../utils/storage';

interface IbadahRoutineHubProps {
  qadhaSholat: QadhaSholatCounts;
  onChangeQadhaSholat: (prayer: WajibPrayerKey, delta: number) => void;
  qadhaPuasa: QadhaPuasaTracker;
  onChangeQadhaPuasa: (delta: number, isCompleted?: boolean) => void;
  rawatib: RawatibDailyState;
  onToggleRawatibSlot: (slotId: string) => void;
  nightRoutine: NightRoutineState;
  onUpdateNightRoutine: (next: NightRoutineState) => void;
  tahajudReminderEnabled: boolean;
  onEnableTahajudReminder: () => void;
  onOpenSurah?: (surahNum: number, ayatNum?: number) => void;
  onToast: (msg: string) => void;
}

export const IbadahRoutineHub: React.FC<IbadahRoutineHubProps> = React.memo(({
  qadhaSholat,
  onChangeQadhaSholat,
  qadhaPuasa,
  onChangeQadhaPuasa,
  rawatib,
  onToggleRawatibSlot,
  nightRoutine,
  onUpdateNightRoutine,
  tahajudReminderEnabled,
  onEnableTahajudReminder,
  onOpenSurah,
  onToast,
}) => {
  const [section, setSection] = useState<'rawatib' | 'qadha' | 'malam'>('rawatib');

  const rawatibRakaatDone = useMemo(
    () =>
      RAWATIB_SLOTS.reduce((sum, s) => sum + (rawatib.slotsDone[s.id] ? s.rakaat : 0), 0),
    [rawatib]
  );

  const weeklyRawatib = useMemo(() => {
    const hist = loadRawatibWeeklyHistory();
    const dayLabels = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
    const now = new Date();
    const out: Array<{ label: string; rakaat: number; isToday: boolean }> = [];
    for (let off = 6; off >= 0; off--) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - off);
      const k = formatDateKey(d);
      const r = off === 0 ? rawatibRakaatDone : Number(hist[k] || 0);
      out.push({ label: dayLabels[d.getDay()], rakaat: r, isToday: off === 0 });
    }
    return out;
  }, [rawatibRakaatDone]);

  const totalQadhaSholat = useMemo(
    () => Object.values(qadhaSholat).reduce((a, b) => a + b, 0),
    [qadhaSholat]
  );

  const handleTapTasbihFatimah = () => {
    const nextCount = nightRoutine.tasbihFatimah >= 100 ? 0 : nightRoutine.tasbihFatimah + 1;
    const nextDone =
      nextCount === 100 && !nightRoutine.doneIds.includes('tasbih_fatimah')
        ? [...nightRoutine.doneIds, 'tasbih_fatimah']
        : nightRoutine.doneIds;
    onUpdateNightRoutine({ ...nightRoutine, tasbihFatimah: nextCount, doneIds: nextDone });
    if (nextCount === 100) onToast('Alhamdulillah, Tasbih Fatimah 100x selesai');
  };

  const tasbihPhaseLabel =
    nightRoutine.tasbihFatimah < 33
      ? `Subhanallah (${nightRoutine.tasbihFatimah}/33)`
      : nightRoutine.tasbihFatimah < 66
        ? `Alhamdulillah (${nightRoutine.tasbihFatimah - 33}/33)`
        : nightRoutine.tasbihFatimah < 100
          ? `Allahu Akbar (${nightRoutine.tasbihFatimah - 66}/34)`
          : 'Selesai 100x (Subhanallah 33 · Alhamdulillah 33 · Allahu Akbar 34)';

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3.5 sm:p-4 space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>Amalan Rutin: Rawatib, Qadha &amp; Sebelum Tidur</span>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            {rawatibRakaatDone}/12 rakaat Rawatib · {totalQadhaSholat} sholat &amp; {qadhaPuasa.remaining} puasa qadha
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSection('rawatib')}
            className={`min-h-[36px] px-2.5 py-1 rounded-lg text-xs font-semibold ${
              section === 'rawatib'
                ? 'bg-emerald-600 text-white'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
            }`}
          >
            Rawatib 12 Rakaat
          </button>
          <button
            type="button"
            onClick={() => setSection('qadha')}
            className={`min-h-[36px] px-2.5 py-1 rounded-lg text-xs font-semibold ${
              section === 'qadha'
                ? 'bg-emerald-600 text-white'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
            }`}
          >
            Qadha
          </button>
          <button
            type="button"
            onClick={() => setSection('malam')}
            className={`min-h-[36px] px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1 ${
              section === 'malam'
                ? 'bg-amber-700 text-white'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
            }`}
          >
            <Moon className="w-3.5 h-3.5" />
            <span>Sebelum Tidur</span>
          </button>
        </div>
      </div>

      {section === 'rawatib' && (
        <div className="space-y-3">
          <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-800/60 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-emerald-800 dark:text-emerald-300">
                Target Hari Ini: {rawatibRakaatDone}/12 Rakaat
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                HR. Muslim no. 728 (dibangunkan rumah di surga)
              </span>
            </div>
            <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-emerald-600 transition-all duration-300"
                style={{ width: `${Math.min(100, Math.round((rawatibRakaatDone / 12) * 100))}%` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {RAWATIB_SLOTS.map((slot) => {
              const checked = Boolean(rawatib.slotsDone[slot.id]);
              return (
                <button
                  key={slot.id}
                  type="button"
                  onClick={() => onToggleRawatibSlot(slot.id)}
                  className={`min-h-[48px] p-3 rounded-xl border text-left flex items-center justify-between gap-2 transition-colors ${
                    checked
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-400 dark:border-emerald-700'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                      {slot.label}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {slot.timing}
                    </div>
                  </div>
                  <div
                    className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${
                      checked
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-400'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5" />
                  </div>
                </button>
              );
            })}
          </div>

          <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
            <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
              Konsistensi Rawatib 7 Hari Terakhir (Rakaat/Hari)
            </div>
            <div className="grid grid-cols-7 gap-1.5">
              {weeklyRawatib.map((d, idx) => (
                <div
                  key={`${d.label}-${idx}`}
                  className={`p-1.5 rounded-lg text-center border ${
                    d.rakaat >= 12
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : d.rakaat > 0
                        ? 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-200 border-emerald-300 dark:border-emerald-700'
                        : d.isToday
                          ? 'bg-slate-100 dark:bg-slate-800 border-slate-400 text-slate-700 dark:text-slate-200'
                          : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 text-slate-500'
                  }`}
                >
                  <div className="text-[10px] font-semibold">{d.label}</div>
                  <div className="text-xs font-bold tabular-nums">{d.rakaat}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {section === 'qadha' && (
        <div className="space-y-3">
          <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  Pelacak Qadha Sholat Wajib
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  Catat tanggungan sholat wajib yang terlewat dan lunasi bertahap setiap hari
                </div>
              </div>
              <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                Total: {totalQadhaSholat}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
              {OBLIGATORY_PRAYER_META.map((item) => (
                <div
                  key={item.key}
                  className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-1.5 text-center"
                >
                  <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    {item.label}
                  </div>
                  <div className="text-lg font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">
                    {qadhaSholat[item.key]}
                  </div>
                  <div className="flex items-center justify-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onChangeQadhaSholat(item.key, -1)}
                      disabled={qadhaSholat[item.key] <= 0}
                      title="Tandai 1 qadha telah ditunaikan"
                      className="min-h-[34px] px-2.5 rounded-lg bg-emerald-600 disabled:opacity-40 text-white text-xs font-bold"
                    >
                      Lunasi -1
                    </button>
                    <button
                      type="button"
                      onClick={() => onChangeQadhaSholat(item.key, 1)}
                      title="Tambah 1 qadha sholat"
                      className="min-h-[34px] px-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 text-xs font-bold text-slate-700 dark:text-slate-200"
                    >
                      +1
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                Qadha Puasa Ramadhan
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                Sisa tanggungan: <strong className="text-amber-700 dark:text-amber-400">{qadhaPuasa.remaining} hari</strong> · Sudah dilunasi:{' '}
                <strong className="text-emerald-700 dark:text-emerald-400">{qadhaPuasa.completed} hari</strong>
                {qadhaPuasa.remaining > 0
                  ? ` (jika rutin Senin & Kamis, selesai ~${Math.ceil(qadhaPuasa.remaining / 2)} minggu)`
                  : ''}
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onChangeQadhaPuasa(-1, true)}
                disabled={qadhaPuasa.remaining <= 0}
                className="min-h-[36px] px-3 rounded-lg bg-emerald-600 disabled:opacity-40 text-white text-xs font-bold"
              >
                Bayar 1 Hari
              </button>
              <button
                type="button"
                onClick={() => onChangeQadhaPuasa(1, false)}
                className="min-h-[36px] px-3 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Hutang</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {section === 'malam' && (
        <div className="rounded-xl bg-gradient-to-br from-slate-900 via-amber-950/60 to-slate-950 border border-amber-800/40 p-3.5 sm:p-4 text-amber-50 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-sm font-bold text-amber-200 flex items-center gap-1.5">
                <Moon className="w-4 h-4 text-amber-300" />
                <span>Paket Amalan Sebelum Tidur (Mode Redup Hangat)</span>
              </div>
              <p className="text-[11px] text-amber-100/75 mt-0.5">
                Urutan sunnah menjelang tidur sesuai hadits shahih agar malam terjaga hingga Subuh.
              </p>
            </div>
            <button
              type="button"
              onClick={onEnableTahajudReminder}
              className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 ${
                tahajudReminderEnabled
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-amber-900/60 border border-amber-600/50 text-amber-100 hover:bg-amber-800/70'
              }`}
            >
              <Sun className="w-3.5 h-3.5" />
              <span>{tahajudReminderEnabled ? 'Alarm Tahajud Aktif' : 'Aktifkan Alarm Tahajud'}</span>
            </button>
          </div>

          <div className="space-y-2.5">
            {NIGHT_ROUTINE_STEPS.map((st) => {
              const isDone = nightRoutine.doneIds.includes(st.id);
              const qCount = nightRoutine.qulCounts[st.id] || 0;
              return (
                <div
                  key={st.id}
                  className={`p-3 rounded-xl border space-y-2 ${
                    isDone
                      ? 'bg-emerald-950/40 border-emerald-600/50'
                      : 'bg-slate-900/75 border-amber-900/50'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-xs font-bold text-amber-100">{st.title}</div>
                      <div className="text-[11px] text-amber-200/70">{st.subtitle}</div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {st.repeatTarget && (
                        <button
                          type="button"
                          onClick={() => {
                            const nextQ = qCount >= st.repeatTarget! ? st.repeatTarget! : qCount + 1;
                            const nextDone =
                              nextQ >= st.repeatTarget! && !isDone
                                ? [...nightRoutine.doneIds, st.id]
                                : nightRoutine.doneIds;
                            onUpdateNightRoutine({
                              ...nightRoutine,
                              qulCounts: { ...nightRoutine.qulCounts, [st.id]: nextQ },
                              doneIds: nextDone,
                            });
                          }}
                          className="min-h-[34px] px-2.5 rounded-lg bg-amber-600 text-slate-950 text-xs font-bold tabular-nums"
                        >
                          {qCount}/{st.repeatTarget}x
                        </button>
                      )}
                      {st.id === 'ayat_kursi' && onOpenSurah && (
                        <button
                          type="button"
                          onClick={() => onOpenSurah(2, 255)}
                          className="min-h-[34px] px-2.5 rounded-lg bg-slate-800 border border-amber-700/50 text-amber-200 text-xs font-semibold"
                        >
                          Buka Ayat
                        </button>
                      )}
                      {st.arabic && (
                        <button
                          type="button"
                          onClick={() =>
                            speakArabicOrIndo(`${st.indo || st.title}`, 'id-ID')
                          }
                          aria-label={`Dengar ${st.title}`}
                          className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg bg-slate-800 text-amber-200"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          const nextIds = isDone
                            ? nightRoutine.doneIds.filter((x) => x !== st.id)
                            : [...nightRoutine.doneIds, st.id];
                          onUpdateNightRoutine({ ...nightRoutine, doneIds: nextIds });
                        }}
                        className={`min-h-[34px] px-2.5 rounded-lg text-xs font-semibold flex items-center gap-1 ${
                          isDone
                            ? 'bg-emerald-600 text-white'
                            : 'bg-slate-800 text-amber-100 border border-amber-800/60'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>{isDone ? 'Selesai' : 'Tandai'}</span>
                      </button>
                    </div>
                  </div>
                  {st.arabic && (
                    <div className="arab-font text-right text-lg leading-loose text-amber-50 pt-1" dir="rtl">
                      {st.arabic}
                    </div>
                  )}
                  {st.latin && <div className="text-xs italic text-amber-200/85">{st.latin}</div>}
                  {st.indo && <div className="text-xs text-amber-100/85 leading-relaxed">{st.indo}</div>}
                </div>
              );
            })}

            {/* Tasbih Fatimah (33-33-34) */}
            <div className="p-3 rounded-xl bg-slate-900/80 border border-amber-800/50 flex flex-wrap items-center justify-between gap-2.5">
              <div>
                <div className="text-xs font-bold text-amber-100">
                  Tasbih Fatimah Sebelum Tidur (HR. Al-Bukhari no. 3705)
                </div>
                <div className="text-[11px] text-amber-300 mt-0.5 tabular-nums">{tasbihPhaseLabel}</div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onUpdateNightRoutine({ ...nightRoutine, tasbihFatimah: 0 })}
                  aria-label="Reset Tasbih Fatimah"
                  className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg bg-slate-800 text-amber-200"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={handleTapTasbihFatimah}
                  className="min-h-[38px] px-4 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold tabular-nums"
                >
                  Ketuk ({nightRoutine.tasbihFatimah}/100)
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
});

IbadahRoutineHub.displayName = 'IbadahRoutineHub';
