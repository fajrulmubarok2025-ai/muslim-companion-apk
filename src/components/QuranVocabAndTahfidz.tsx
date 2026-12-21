import React, { useMemo, useState } from 'react';
import { BookOpen, Check, Plus, RefreshCw, Sparkles, Trash2, Volume2 } from 'lucide-react';
import { QURAN_VOCAB_WORDS, type QuranVocabWord } from '../data/extendedIslamicGuides';
import type { SurahSummary, TahfidzItem } from '../types/app';
import { speakArabicOrIndo } from '../utils/notifications';
import {
  loadTahfidzList,
  loadVocabMastered,
  saveTahfidzList,
  saveVocabMastered,
} from '../utils/storage';
import { EmptyStateIslamic } from './UiPrimitives';

interface QuranVocabAndTahfidzProps {
  surahList: SurahSummary[];
  onOpenSurah: (nomor: number, ayat?: number) => void;
  onToast: (msg: string) => void;
}

const SPACED_DAYS = [1, 3, 7, 14, 30];

export const QuranVocabAndTahfidz: React.FC<QuranVocabAndTahfidzProps> = React.memo(({
  surahList,
  onOpenSurah,
  onToast,
}) => {
  const [mode, setMode] = useState<'tahfidz' | 'vocab'>('tahfidz');

  // Tahfidz Tracker state
  const [tahfidzList, setTahfidzList] = useState<TahfidzItem[]>(() => loadTahfidzList());
  const [selSurahNum, setSelSurahNum] = useState(78);
  const [startAyat, setStartAyat] = useState(1);
  const [endAyat, setEndAyat] = useState(10);
  const [initStatus, setInitStatus] = useState<'learning' | 'mutqin'>('learning');

  // Vocabulary Flashcards state
  const [vocabCat, setVocabCat] = useState<'all' | QuranVocabWord['category']>('all');
  const [masteredIds, setMasteredIds] = useState<string[]>(() => loadVocabMastered());
  const [cardIndex, setCardIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);

  const selectedMeta = useMemo(
    () => surahList.find((s) => s.nomor === selSurahNum) || { nomor: selSurahNum, namaLatin: `Surat ${selSurahNum}`, jumlahAyat: 40 },
    [selSurahNum, surahList]
  );

  const nowMs = Date.now();
  const dueToday = useMemo(
    () => tahfidzList.filter((t) => t.nextReviewAt <= nowMs),
    [nowMs, tahfidzList]
  );

  const handleAddTahfidz = (e: React.FormEvent) => {
    e.preventDefault();
    const s = Math.max(1, Math.min(selectedMeta.jumlahAyat, Math.min(startAyat, endAyat)));
    const en = Math.max(s, Math.min(selectedMeta.jumlahAyat, Math.max(startAyat, endAyat)));
    const intervalDays = initStatus === 'mutqin' ? 7 : 1;
    const item: TahfidzItem = {
      id: `thf-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      surahNum: selSurahNum,
      surahName: selectedMeta.namaLatin,
      startAyat: s,
      endAyat: en,
      status: initStatus,
      lastReviewedAt: Date.now(),
      nextReviewAt: Date.now() + intervalDays * 86_400_000,
      reviewCount: 1,
    };
    const next = [item, ...tahfidzList];
    setTahfidzList(next);
    saveTahfidzList(next);
    onToast(`Ditambahkan: ${selectedMeta.namaLatin} (${s}–${en}) ke Tahfidz Tracker`);
  };

  const handleMarkReviewed = (id: string) => {
    const next = tahfidzList.map((item) => {
      if (item.id !== id) return item;
      const nextCount = item.reviewCount + 1;
      const nextStatus: TahfidzItem['status'] = nextCount >= 4 ? 'mutqin' : item.status;
      const idx = Math.min(SPACED_DAYS.length - 1, nextCount - 1);
      const intervalDays = nextStatus === 'mutqin' ? Math.max(7, SPACED_DAYS[idx]) : SPACED_DAYS[idx];
      return {
        ...item,
        status: nextStatus,
        reviewCount: nextCount,
        lastReviewedAt: Date.now(),
        nextReviewAt: Date.now() + intervalDays * 86_400_000,
      };
    });
    setTahfidzList(next);
    saveTahfidzList(next);
    onToast('Muraja’ah tercatat — jadwal pengulangan berikutnya diperbarui otomatis');
  };

  const handleToggleStatus = (id: string) => {
    const next = tahfidzList.map((item) =>
      item.id === id
        ? { ...item, status: (item.status === 'mutqin' ? 'learning' : 'mutqin') as TahfidzItem['status'] }
        : item
    );
    setTahfidzList(next);
    saveTahfidzList(next);
  };

  const handleDeleteTahfidz = (id: string) => {
    const next = tahfidzList.filter((item) => item.id !== id);
    setTahfidzList(next);
    saveTahfidzList(next);
  };

  const filteredVocab = useMemo(
    () => (vocabCat === 'all' ? QURAN_VOCAB_WORDS : QURAN_VOCAB_WORDS.filter((w) => w.category === vocabCat)),
    [vocabCat]
  );

  const safeIdx = filteredVocab.length > 0 ? cardIndex % filteredVocab.length : 0;
  const activeWord = filteredVocab[safeIdx];

  const handleToggleMastered = (id: string) => {
    const next = masteredIds.includes(id)
      ? masteredIds.filter((x) => x !== id)
      : [...masteredIds, id];
    setMasteredIds(next);
    saveVocabMastered(next);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>Tahfidz Tracker &amp; Kosa Kata Al-Qur&apos;an</span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Kelola hafalan berjadwal agar mutqin &amp; kuasai kata Al-Qur&apos;an paling sering muncul.
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setMode('tahfidz')}
            className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold ${
              mode === 'tahfidz'
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
            }`}
          >
            Tahfidz ({dueToday.length} Muraja&apos;ah)
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('vocab');
              setRevealed(false);
            }}
            className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold ${
              mode === 'vocab'
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
            }`}
          >
            Kosa Kata ({masteredIds.length}/{QURAN_VOCAB_WORDS.length})
          </button>
        </div>
      </div>

      {mode === 'tahfidz' ? (
        <div className="space-y-4">
          <form
            onSubmit={handleAddTahfidz}
            className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3"
          >
            <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
              Tambah Target / Blok Hafalan Baru
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
              <select
                value={selSurahNum}
                onChange={(e) => {
                  const n = Number(e.target.value);
                  setSelSurahNum(n);
                  const meta = surahList.find((s) => s.nomor === n);
                  setStartAyat(1);
                  setEndAyat(Math.min(10, meta?.jumlahAyat || 10));
                }}
                aria-label="Pilih surat hafalan"
                className="sm:col-span-5 min-h-[40px] px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-100"
              >
                {(surahList.length > 0
                  ? surahList
                  : Array.from({ length: 114 }, (_, i) => ({
                      nomor: i + 1,
                      namaLatin: `Surat ${i + 1}`,
                      jumlahAyat: 286,
                    }))
                ).map((s) => (
                  <option key={s.nomor} value={s.nomor}>
                    {s.nomor}. {s.namaLatin} ({s.jumlahAyat} ayat)
                  </option>
                ))}
              </select>

              <div className="sm:col-span-3 flex items-center gap-1.5">
                <input
                  type="number"
                  min={1}
                  max={selectedMeta.jumlahAyat}
                  value={startAyat}
                  onChange={(e) => setStartAyat(Number(e.target.value) || 1)}
                  aria-label="Ayat awal"
                  className="w-full min-h-[40px] px-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs tabular-nums"
                />
                <span className="text-xs text-slate-400">–</span>
                <input
                  type="number"
                  min={1}
                  max={selectedMeta.jumlahAyat}
                  value={endAyat}
                  onChange={(e) => setEndAyat(Number(e.target.value) || 1)}
                  aria-label="Ayat akhir"
                  className="w-full min-h-[40px] px-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs tabular-nums"
                />
              </div>

              <select
                value={initStatus}
                onChange={(e) => setInitStatus(e.target.value as 'learning' | 'mutqin')}
                aria-label="Status awal hafalan"
                className="sm:col-span-2 min-h-[40px] px-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold"
              >
                <option value="learning">Dihafal</option>
                <option value="mutqin">Mutqin</option>
              </select>

              <button
                type="submit"
                className="sm:col-span-2 min-h-[40px] px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center justify-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Simpan</span>
              </button>
            </div>
          </form>

          {dueToday.length > 0 && (
            <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800/60 space-y-2">
              <div className="text-xs font-bold text-amber-800 dark:text-amber-300">
                Jadwal Muraja&apos;ah Hari Ini ({dueToday.length} blok hafalan perlu diulang)
              </div>
              <div className="flex flex-wrap gap-2">
                {dueToday.map((item) => (
                  <button
                    key={`due-${item.id}`}
                    type="button"
                    onClick={() => onOpenSurah(item.surahNum, item.startAyat)}
                    className="min-h-[36px] px-3 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold flex items-center gap-1.5"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>
                      {item.surahName} ({item.startAyat}–{item.endAyat})
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {tahfidzList.length === 0 ? (
            <EmptyStateIslamic
              compact
              title="Belum ada blok hafalan"
              description="Tambahkan surat atau ayat di atas untuk menjadwalkan muraja'ah otomatis (1, 3, 7, 14, 30 hari)."
            />
          ) : (
            <div className="space-y-2">
              {tahfidzList.map((item) => {
                const isDue = item.nextReviewAt <= nowMs;
                const daysLeft = Math.max(0, Math.ceil((item.nextReviewAt - nowMs) / 86_400_000));
                return (
                  <div
                    key={item.id}
                    className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-2.5"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                          QS. {item.surahName} : {item.startAyat}–{item.endAyat}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(item.id)}
                          className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                            item.status === 'mutqin'
                              ? 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300'
                              : 'bg-sky-100 dark:bg-sky-900/40 text-sky-700 dark:text-sky-300'
                          }`}
                        >
                          {item.status === 'mutqin' ? 'Mutqin (Lancar)' : 'Sedang Dihafal'}
                        </button>
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        Diulang {item.reviewCount}x ·{' '}
                        {isDue ? (
                          <strong className="text-amber-600 dark:text-amber-400">Waktunya Muraja&apos;ah hari ini</strong>
                        ) : (
                          <span>Muraja&apos;ah berikutnya {daysLeft} hari lagi</span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onOpenSurah(item.surahNum, item.startAyat)}
                        className="min-h-[36px] px-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200"
                      >
                        Buka
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMarkReviewed(item.id)}
                        className="min-h-[36px] px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Sudah Ulang</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteTahfidz(item.id)}
                        aria-label="Hapus hafalan"
                        className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['all', 'Semua'],
                ['sifat', 'Asma & Sifat'],
                ['ibadah', 'Ibadah & Iman'],
                ['alam', 'Alam Semesta'],
                ['manusia', 'Manusia'],
                ['kata_kunci', 'Kata Sering'],
              ] as const
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => {
                  setVocabCat(k);
                  setCardIndex(0);
                  setRevealed(false);
                }}
                className={`min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-semibold ${
                  vocabCat === k
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>

          {activeWord && (
            <div className="p-5 rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-emerald-950/40 dark:to-slate-900 border border-emerald-200 dark:border-emerald-800/60 space-y-4 text-center">
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span className="tabular-nums font-semibold">
                  Kartu {safeIdx + 1} / {filteredVocab.length}
                </span>
                <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                  Muncul {activeWord.freqLabel} · {activeWord.exampleRef}
                </span>
              </div>

              <div
                onClick={() => setRevealed((r) => !r)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setRevealed((r) => !r);
                  }
                }}
                className="py-5 px-4 rounded-xl bg-white dark:bg-slate-900 border border-emerald-100 dark:border-slate-800 cursor-pointer space-y-2 shadow-xs"
              >
                <div className="arab-font text-4xl font-bold text-slate-900 dark:text-slate-100" dir="rtl">
                  {activeWord.arabic}
                </div>
                <div className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                  {activeWord.latin}
                </div>

                {revealed ? (
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                    <div className="text-base font-extrabold text-slate-900 dark:text-slate-100">
                      {activeWord.meaning}
                    </div>
                  </div>
                ) : (
                  <div className="text-xs text-slate-400 pt-1">
                    Ketuk kartu untuk melihat arti kata ini
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => speakArabicOrIndo(`${activeWord.latin}. Artinya ${activeWord.meaning}`, 'id-ID')}
                  className="min-h-[40px] px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5"
                >
                  <Volume2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>Dengar</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleMastered(activeWord.id)}
                  className={`min-h-[40px] px-3.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 ${
                    masteredIds.includes(activeWord.id)
                      ? 'bg-emerald-600 text-white'
                      : 'bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300'
                  }`}
                >
                  <Check className="w-4 h-4" />
                  <span>{masteredIds.includes(activeWord.id) ? 'Sudah Hafal' : 'Tandai Hafal'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCardIndex((prev) => (prev + 1) % filteredVocab.length);
                    setRevealed(false);
                  }}
                  className="min-h-[40px] px-4 rounded-xl bg-slate-900 dark:bg-slate-700 text-white text-xs font-semibold flex items-center gap-1.5"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Kata Berikutnya</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
});

QuranVocabAndTahfidz.displayName = 'QuranVocabAndTahfidz';
