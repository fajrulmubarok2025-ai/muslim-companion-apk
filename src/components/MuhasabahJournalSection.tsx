import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Flame,
  Heart,
  NotebookPen,
  Trash2,
} from 'lucide-react';
import { copyTextSafe } from '../utils/notifications';
import { EmptyStateIslamic, MiniProgressRing } from './UiPrimitives';

export type MuhasabahMood = 'tenang' | 'bersyukur' | 'berjuang' | 'lelah' | 'taubat';

export interface MuhasabahEntry {
  id: string;
  dateKey: string;
  mood: MuhasabahMood;
  gratitudes: string[];
  reflection: string;
  personalDoa: string;
  updatedAt: number;
}

interface MuhasabahJournalSectionProps {
  onToast: (msg: string) => void;
}

const STORAGE_KEY = 'muhasabahJournalEntries';

const MOOD_OPTIONS: Array<{ id: MuhasabahMood; label: string; activeCls: string }> = [
  { id: 'tenang', label: 'Tenang', activeCls: 'bg-emerald-600 border-emerald-600 text-white' },
  { id: 'bersyukur', label: 'Bersyukur', activeCls: 'bg-amber-600 border-amber-600 text-white' },
  { id: 'berjuang', label: 'Berjuang', activeCls: 'bg-sky-600 border-sky-600 text-white' },
  { id: 'lelah', label: 'Lelah', activeCls: 'bg-slate-700 border-slate-700 text-white' },
  { id: 'taubat', label: 'Rindu Ampunan', activeCls: 'bg-indigo-600 border-indigo-600 text-white' },
];

const MUHASABAH_PROMPTS = [
  'Kebaikan kecil apa yang hari ini sempat aku lakukan untuk orang lain?',
  'Sholat mana yang paling khusyuk hari ini, dan apa yang bisa ditingkatkan besok?',
  'Apakah ada lisan atau ketikan yang perlu dimaafkan atau diperbaiki?',
  'Nikmat sederhana apa hari ini yang sering terasa biasa padahal sangat berharga?',
  'Langkah kecil apa yang ingin kuperbaiki esok pagi setelah Subuh?',
];

function getTodayKey(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getDateKeyOffset(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatReadableDate(dateKey: string): string {
  const parts = dateKey.split('-').map(Number);
  if (parts.length !== 3) return dateKey;
  const dt = new Date(parts[0], parts[1] - 1, parts[2]);
  return dt.toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function loadEntries(): MuhasabahEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (x): x is MuhasabahEntry =>
        x && typeof x.id === 'string' && typeof x.dateKey === 'string' && Array.isArray(x.gratitudes)
    );
  } catch {
    return [];
  }
}

export const MuhasabahJournalSection: React.FC<MuhasabahJournalSectionProps> = React.memo(({ onToast }) => {
  const todayKey = getTodayKey();
  const [entries, setEntries] = useState<MuhasabahEntry[]>(() => loadEntries());
  const existingToday = useMemo(
    () => entries.find((e) => e.dateKey === todayKey) || null,
    [entries, todayKey]
  );

  const [mood, setMood] = useState<MuhasabahMood>(existingToday?.mood || 'tenang');
  const [g1, setG1] = useState(existingToday?.gratitudes[0] || '');
  const [g2, setG2] = useState(existingToday?.gratitudes[1] || '');
  const [g3, setG3] = useState(existingToday?.gratitudes[2] || '');
  const [reflection, setReflection] = useState(existingToday?.reflection || '');
  const [personalDoa, setPersonalDoa] = useState(existingToday?.personalDoa || '');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const promptIndex = new Date().getDate() % MUHASABAH_PROMPTS.length;
  const todayPrompt = MUHASABAH_PROMPTS[promptIndex];

  const persist = (next: MuhasabahEntry[]) => {
    const trimmed = next.slice(0, 60);
    setEntries(trimmed);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
    } catch {
      // ignore storage quota errors
    }
  };

  const handleSave = () => {
    const gratitudes = [g1, g2, g3].map((s) => s.trim()).filter(Boolean);
    const cleanRef = reflection.trim();
    const cleanDoa = personalDoa.trim();
    if (gratitudes.length === 0 && !cleanRef && !cleanDoa) {
      onToast('Tulis minimal satu rasa syukur atau catatan muhasabah terlebih dahulu');
      return;
    }
    const newEntry: MuhasabahEntry = {
      id: existingToday?.id || `muh-${todayKey}`,
      dateKey: todayKey,
      mood,
      gratitudes,
      reflection: cleanRef,
      personalDoa: cleanDoa,
      updatedAt: Date.now(),
    };
    const rest = entries.filter((e) => e.dateKey !== todayKey);
    persist([newEntry, ...rest].sort((a, b) => b.dateKey.localeCompare(a.dateKey)));
    onToast('Jurnal Muhasabah hari ini tersimpan di perangkat Anda');
  };

  const handleDelete = (id: string) => {
    const next = entries.filter((e) => e.id !== id);
    persist(next);
    setConfirmDeleteId(null);
    if (existingToday?.id === id) {
      setG1('');
      setG2('');
      setG3('');
      setReflection('');
      setPersonalDoa('');
      setMood('tenang');
    }
    onToast('Catatan muhasabah dihapus');
  };

  const handleCopyEntry = async (entry: MuhasabahEntry) => {
    const moodLabel = MOOD_OPTIONS.find((m) => m.id === entry.mood)?.label || entry.mood;
    const lines = [
      `Jurnal Muhasabah · ${formatReadableDate(entry.dateKey)}`,
      `Keadaan hati: ${moodLabel}`,
    ];
    if (entry.gratitudes.length > 0) {
      lines.push('', 'Hal yang kusyukuri:');
      entry.gratitudes.forEach((g, idx) => lines.push(`${idx + 1}. ${g}`));
    }
    if (entry.reflection) lines.push('', `Evaluasi diri: ${entry.reflection}`);
    if (entry.personalDoa) lines.push('', `Doa pribadi: ${entry.personalDoa}`);
    const ok = await copyTextSafe(lines.join('\n'));
    onToast(ok ? 'Catatan disalin ke clipboard' : 'Gagal menyalin catatan');
  };

  const stats = useMemo(() => {
    const dateSet = new Set(entries.map((e) => e.dateKey));
    let last7Count = 0;
    for (let i = 0; i < 7; i++) {
      if (dateSet.has(getDateKeyOffset(i))) last7Count++;
    }
    let streak = 0;
    const startOffset = dateSet.has(getDateKeyOffset(0)) ? 0 : 1;
    for (let i = startOffset; i < 365; i++) {
      if (dateSet.has(getDateKeyOffset(i))) streak++;
      else break;
    }
    return { last7Count, streak };
  }, [entries]);

  const weeklyPct = Math.round((stats.last7Count / 7) * 100);

  return (
    <div className="space-y-4">
      {/* Weekly Ring & Streak Summary */}
      <div className="rounded-2xl surface-subtle border border-slate-200/80 dark:border-slate-800 p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <MiniProgressRing
            progress={weeklyPct}
            size={48}
            strokeWidth={4}
            label={`${stats.last7Count}/7`}
            ariaLabel={`Konsistensi 7 hari terakhir ${stats.last7Count} dari 7 hari`}
          />
          <div className="min-w-0">
            <div className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
              Jurnal Muhasabah &amp; Syukur
            </div>
            <div className="text-xs text-slate-600 dark:text-slate-400">
              Tersimpan pribadi di perangkat ini · {entries.length} catatan tersimpan
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1.5 text-xs font-bold text-amber-700 dark:text-amber-300 tabular-nums">
          <Flame className="w-4 h-4" />
          <span>{stats.streak} hari beruntun</span>
        </div>
      </div>

      {/* Today's Entry Form */}
      <section
        aria-label="Catatan Muhasabah Hari Ini"
        className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              {formatReadableDate(todayKey)}
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              Renungan hari ini: &ldquo;{todayPrompt}&rdquo;
            </p>
          </div>
          {existingToday && (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
              <Check className="w-3.5 h-3.5" />
              Sudah ditulis
            </span>
          )}
        </div>

        {/* Mood Selector */}
        <div className="space-y-1.5">
          <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
            Keadaan hati hari ini
          </div>
          <div className="flex flex-wrap gap-1.5">
            {MOOD_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                aria-pressed={mood === opt.id}
                onClick={() => setMood(opt.id)}
                className={`min-h-[38px] px-3 py-1 rounded-xl border text-xs font-semibold transition-colors ${
                  mood === opt.id
                    ? opt.activeCls
                    : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* 3 Gratitude Lines */}
        <div className="space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
            <Heart className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
            <span>3 hal yang disyukuri hari ini</span>
          </div>
          {[
            { val: g1, set: setG1, placeholder: '1. Alhamdulillah hari ini masih diberi kesehatan...' },
            { val: g2, set: setG2, placeholder: '2. Pertemuan, rezeki, atau pertolongan kecil...' },
            { val: g3, set: setG3, placeholder: '3. Momen tenang bersama keluarga atau saat ibadah...' },
          ].map((row, idx) => (
            <input
              key={idx}
              type="text"
              value={row.val}
              onChange={(e) => row.set(e.target.value)}
              placeholder={row.placeholder}
              className="w-full min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
            />
          ))}
        </div>

        {/* Reflection */}
        <label className="block space-y-1.5">
          <span className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
            <NotebookPen className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Evaluasi diri (muhasabah) &amp; niat esok</span>
          </span>
          <textarea
            rows={3}
            value={reflection}
            onChange={(e) => setReflection(e.target.value)}
            placeholder="Apa yang sudah berjalan baik hari ini, dan apa satu hal kecil yang ingin diperbaiki besok?"
            className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 resize-y"
          />
        </label>

        {/* Personal Doa */}
        <label className="block space-y-1.5">
          <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
            Doa atau harapan pribadi (opsional)
          </span>
          <input
            type="text"
            value={personalDoa}
            onChange={(e) => setPersonalDoa(e.target.value)}
            placeholder="Ya Allah, lapangkan hatiku, berkahi keluargaku..."
            className="w-full min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
          />
        </label>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            Catatan tersimpan lokal &amp; ikut masuk cadangan JSON aplikasi.
          </span>
          <button
            type="button"
            onClick={handleSave}
            className="min-h-[44px] px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold transition-colors"
          >
            {existingToday ? 'Perbarui Catatan' : 'Simpan Muhasabah'}
          </button>
        </div>
      </section>

      {/* History */}
      <div className="space-y-2.5">
        <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 px-1">
          Riwayat Muhasabah ({entries.length})
        </div>
        {entries.length === 0 ? (
          <EmptyStateIslamic
            compact
            title="Belum ada catatan muhasabah"
            description="Mulai malam ini dengan menuliskan tiga hal sederhana yang membuatmu bersyukur hari ini."
          />
        ) : (
          <div className="space-y-2.5">
            {entries.map((entry) => {
              const moodLabel = MOOD_OPTIONS.find((m) => m.id === entry.mood)?.label || entry.mood;
              const isConfirming = confirmDeleteId === entry.id;
              return (
                <article
                  key={entry.id}
                  className="stagger-item rounded-2xl surface-subtle border border-slate-200/70 dark:border-slate-800 p-3.5 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                        {formatReadableDate(entry.dateKey)}
                      </div>
                      <div className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                        Hati: {moodLabel}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleCopyEntry(entry)}
                        aria-label="Salin catatan muhasabah"
                        className="min-h-[34px] px-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1"
                      >
                        <Copy className="w-3 h-3" />
                        <span>Salin</span>
                      </button>
                      {isConfirming ? (
                        <>
                          <button
                            type="button"
                            onClick={() => handleDelete(entry.id)}
                            className="min-h-[34px] px-2.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-semibold"
                          >
                            Hapus
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="min-h-[34px] px-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-600 dark:text-slate-300"
                          >
                            Batal
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(entry.id)}
                          aria-label="Hapus catatan muhasabah"
                          className="min-h-[34px] min-w-[34px] rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-rose-600 dark:text-rose-400 flex items-center justify-center"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                  {entry.gratitudes.length > 0 && (
                    <ul className="space-y-1 text-xs text-slate-700 dark:text-slate-200 list-disc list-inside">
                      {entry.gratitudes.map((g, idx) => (
                        <li key={idx}>{g}</li>
                      ))}
                    </ul>
                  )}
                  {entry.reflection && (
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      <strong>Muhasabah:</strong> {entry.reflection}
                    </p>
                  )}
                  {entry.personalDoa && (
                    <p className="text-xs italic text-amber-800 dark:text-amber-300">
                      Doa: &ldquo;{entry.personalDoa}&rdquo;
                    </p>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
});
