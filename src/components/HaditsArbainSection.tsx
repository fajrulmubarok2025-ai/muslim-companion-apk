import React, { useMemo, useState } from 'react';
import {
  Bookmark,
  Check,
  Copy,
  Search,
  Shuffle,
  Volume2,
  X,
} from 'lucide-react';
import {
  HADITS_ARBAIN_CATEGORIES,
  HADITS_ARBAIN_LIST,
  type HaditsArbainItem,
} from '../data/haditsArbain';
import { copyTextSafe, speakArabicOrIndo } from '../utils/notifications';
import { EmptyStateIslamic, MiniProgressRing } from './UiPrimitives';

interface HaditsArbainSectionProps {
  onToast: (msg: string) => void;
}

const READ_KEY = 'haditsArbainReadNums';
const BOOKMARK_KEY = 'haditsArbainBookmarkedNums';

function loadNumSet(key: string): number[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((n): n is number => typeof n === 'number')
      : [];
  } catch {
    return [];
  }
}

export const HaditsArbainSection: React.FC<HaditsArbainSectionProps> = React.memo(({ onToast }) => {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string>('Semua');
  const [onlyBookmarked, setOnlyBookmarked] = useState(false);
  const [readNums, setReadNums] = useState<number[]>(() => loadNumSet(READ_KEY));
  const [bookmarkedNums, setBookmarkedNums] = useState<number[]>(() => loadNumSet(BOOKMARK_KEY));
  const [highlightedNum, setHighlightedNum] = useState<number | null>(null);

  const toggleRead = (num: number) => {
    setReadNums((prev) => {
      const exists = prev.includes(num);
      const next = exists ? prev.filter((x) => x !== num) : [...prev, num];
      try {
        localStorage.setItem(READ_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      onToast(exists ? `Hadits #${num} belum selesai ditandai` : `Hadits #${num} ditandai sudah dipelajari`);
      return next;
    });
  };

  const toggleBookmark = (num: number) => {
    setBookmarkedNums((prev) => {
      const exists = prev.includes(num);
      const next = exists ? prev.filter((x) => x !== num) : [...prev, num];
      try {
        localStorage.setItem(BOOKMARK_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      onToast(exists ? `Hadits #${num} dihapus dari simpanan` : `Hadits #${num} disimpan ke favorit`);
      return next;
    });
  };

  const handleCopy = async (item: HaditsArbainItem) => {
    const text = `Hadits Arba'in Nawawi #${item.number}: ${item.title}\nDari ${item.narrator}\n\n${item.arab}\n\n${item.latin}\n\n"${item.translation}"\n(${item.source})\n\nFaedah: ${item.faedah}`;
    const ok = await copyTextSafe(text);
    onToast(ok ? `Hadits #${item.number} disalin ke clipboard` : 'Gagal menyalin hadits');
  };

  const handlePickRandom = () => {
    const pool = HADITS_ARBAIN_LIST.filter((h) => !readNums.includes(h.number));
    const source = pool.length > 0 ? pool : HADITS_ARBAIN_LIST;
    const picked = source[Math.floor(Math.random() * source.length)];
    if (!picked) return;
    setCategory('Semua');
    setOnlyBookmarked(false);
    setQuery('');
    setHighlightedNum(picked.number);
    onToast(`Hadits pilihan: #${picked.number} ${picked.title}`);
    window.requestAnimationFrame(() => {
      document.getElementById(`hadits-arbain-${picked.number}`)?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    });
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return HADITS_ARBAIN_LIST.filter((item) => {
      if (onlyBookmarked && !bookmarkedNums.includes(item.number)) return false;
      if (category !== 'Semua' && item.category !== category) return false;
      if (!q) return true;
      return (
        String(item.number) === q ||
        item.title.toLowerCase().includes(q) ||
        item.translation.toLowerCase().includes(q) ||
        item.faedah.toLowerCase().includes(q) ||
        item.narrator.toLowerCase().includes(q) ||
        item.source.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [bookmarkedNums, category, onlyBookmarked, query]);

  const totalCount = HADITS_ARBAIN_LIST.length;
  const readCount = readNums.filter((n) => HADITS_ARBAIN_LIST.some((h) => h.number === n)).length;
  const progressPct = totalCount > 0 ? Math.round((readCount / totalCount) * 100) : 0;

  return (
    <div className="space-y-4">
      {/* Summary & Progress Header */}
      <div className="rounded-2xl surface-subtle border border-slate-200/80 dark:border-slate-800 p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <MiniProgressRing
            progress={progressPct}
            size={48}
            strokeWidth={4}
            label={`${readCount}/${totalCount}`}
            ariaLabel={`Hadits dipelajari ${readCount} dari ${totalCount}`}
          />
          <div className="min-w-0">
            <div className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
              Hadits Arba&apos;in An-Nawawiyyah
            </div>
            <div className="text-xs text-slate-600 dark:text-slate-400">
              {totalCount} hadits inti pilihan · {bookmarkedNums.length} tersimpan · {progressPct}% dipelajari
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setOnlyBookmarked((v) => !v)}
            aria-pressed={onlyBookmarked}
            className={`min-h-[40px] px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-colors ${
              onlyBookmarked
                ? 'bg-amber-600 border-amber-600 text-white'
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
            }`}
          >
            <Bookmark className={`w-3.5 h-3.5 ${onlyBookmarked ? 'fill-current' : ''}`} />
            <span>Tersimpan</span>
          </button>
          <button
            type="button"
            onClick={handlePickRandom}
            className="min-h-[40px] px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
          >
            <Shuffle className="w-3.5 h-3.5" />
            <span>Hadits Acak</span>
          </button>
        </div>
      </div>

      {/* Search & Category Filter */}
      <div className="space-y-2.5">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari judul, nomor hadits, tema, perawi, atau faedah..."
            className="w-full min-h-[44px] pl-9 pr-9 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Hapus pencarian hadits"
              className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {HADITS_ARBAIN_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`min-h-[36px] px-3 py-1 rounded-xl text-xs font-semibold transition-colors border ${
                category === cat
                  ? 'bg-emerald-600 border-emerald-600 text-white'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Hadits Cards */}
      {filtered.length === 0 ? (
        <EmptyStateIslamic
          compact
          title="Hadits tidak ditemukan"
          description="Coba ganti kata kunci atau tampilkan semua kategori."
          actionLabel="Tampilkan Semua"
          onAction={() => {
            setQuery('');
            setCategory('Semua');
            setOnlyBookmarked(false);
          }}
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => {
            const isRead = readNums.includes(item.number);
            const isSaved = bookmarkedNums.includes(item.number);
            const isHighlighted = highlightedNum === item.number;
            return (
              <article
                key={item.number}
                id={`hadits-arbain-${item.number}`}
                className={`stagger-item rounded-2xl border p-4 space-y-3 transition-colors ${
                  isHighlighted
                    ? 'bg-emerald-50/80 dark:bg-emerald-950/35 border-emerald-500 ring-2 ring-emerald-500/20'
                    : isRead
                      ? 'bg-slate-50/80 dark:bg-slate-800/40 border-emerald-200/80 dark:border-emerald-800/50'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 space-y-0.5">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 tabular-nums">
                      Hadits #{item.number} · {item.category}
                    </div>
                    <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-slate-100 leading-snug">
                      {item.title}
                    </h3>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      Dari {item.narrator}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => speakArabicOrIndo(item.arab, 'ar-SA')}
                      aria-label={`Dengar hadits nomor ${item.number}`}
                      className="min-h-[38px] min-w-[38px] px-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center gap-1"
                    >
                      <Volume2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      <span className="hidden sm:inline">Dengar</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopy(item)}
                      aria-label={`Salin hadits nomor ${item.number}`}
                      className="min-h-[38px] min-w-[38px] px-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center gap-1"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Salin</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleBookmark(item.number)}
                      aria-label={isSaved ? 'Hapus simpanan' : 'Simpan hadits'}
                      aria-pressed={isSaved}
                      className={`min-h-[38px] min-w-[38px] rounded-xl flex items-center justify-center border transition-colors ${
                        isSaved
                          ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-400 text-amber-600 dark:text-amber-300'
                          : 'bg-slate-100 dark:bg-slate-800 border-transparent text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`} />
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleRead(item.number)}
                      aria-pressed={isRead}
                      className={`min-h-[38px] px-2.5 rounded-xl border text-xs font-semibold flex items-center gap-1 transition-colors ${
                        isRead
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>{isRead ? 'Sudah' : 'Tandai'}</span>
                    </button>
                  </div>
                </div>

                <div
                  className="arab-font text-xl sm:text-2xl text-right text-slate-900 dark:text-slate-100"
                  dir="rtl"
                  style={{ lineHeight: 'var(--arab-line-height, 2.2)' }}
                >
                  {item.arab}
                </div>

                <div className="text-xs italic text-emerald-700 dark:text-emerald-400 leading-relaxed">
                  {item.latin}
                </div>

                <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                  &ldquo;{item.translation}&rdquo;
                </p>

                <div className="rounded-xl bg-amber-50/85 dark:bg-amber-950/30 border border-amber-200/75 dark:border-amber-800/50 px-3 py-2 text-xs text-amber-950 dark:text-amber-200 space-y-1">
                  <div>
                    <span className="font-bold">Faedah:</span> {item.faedah}
                  </div>
                  <div className="text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                    {item.source}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
});
