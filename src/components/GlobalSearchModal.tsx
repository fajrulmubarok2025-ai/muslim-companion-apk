import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { BookOpen, Compass, HandHeart, MapPin, Search, X } from 'lucide-react';
import {
  DOA_HARIAN_STEPS,
  DZIKIR_PAGI_STEPS,
  DZIKIR_PETANG_STEPS,
} from '../data/guides';
import {
  KELUARGA_SAKINAH_GUIDES,
  ZIARAH_AQIQAH_GUIDES,
} from '../data/extendedIslamicGuides';
import { HADITS_ARBAIN_LIST } from '../data/haditsArbain';
import { JUZ_AMMA_SHORTLIST } from '../data/hajjUmrahGuides';
import type { LocationSearchResult } from '../utils/indonesiaLocation';
import { searchIndonesiaLocations } from '../utils/indonesiaLocation';
import { EmptyStateIslamic } from './UiPrimitives';

interface GlobalSearchModalProps {
  open: boolean;
  onClose: () => void;
  onOpenSurah: (surahNum: number, ayatNum?: number) => void;
  onOpenPanduan: () => void;
  onSelectKemenagCity: (cityId: string, name: string) => void;
  onSelectCoords: (lat: number, lon: number, name: string) => void;
}

const SURAH_NAMES_BASIC: Array<{ nomor: number; namaLatin: string; arti: string }> = [
  { nomor: 1, namaLatin: 'Al-Fatihah', arti: 'Pembukaan' },
  { nomor: 2, namaLatin: 'Al-Baqarah', arti: 'Sapi Betina' },
  { nomor: 3, namaLatin: "Ali 'Imran", arti: 'Keluarga Imran' },
  { nomor: 4, namaLatin: "An-Nisa'", arti: 'Wanita' },
  { nomor: 5, namaLatin: "Al-Ma'idah", arti: 'Hidangan' },
  { nomor: 6, namaLatin: "Al-An'am", arti: 'Binatang Ternak' },
  { nomor: 7, namaLatin: "Al-A'raf", arti: 'Tempat Tertinggi' },
  { nomor: 8, namaLatin: 'Al-Anfal', arti: 'Rampasan Perang' },
  { nomor: 9, namaLatin: 'At-Taubah', arti: 'Pengampunan' },
  { nomor: 10, namaLatin: 'Yunus', arti: 'Yunus' },
  { nomor: 11, namaLatin: 'Hud', arti: 'Hud' },
  { nomor: 12, namaLatin: 'Yusuf', arti: 'Yusuf' },
  { nomor: 13, namaLatin: "Ar-Ra'd", arti: 'Guruh' },
  { nomor: 14, namaLatin: 'Ibrahim', arti: 'Ibrahim' },
  { nomor: 15, namaLatin: 'Al-Hijr', arti: 'Hijr' },
  { nomor: 16, namaLatin: 'An-Nahl', arti: 'Lebah' },
  { nomor: 17, namaLatin: "Al-Isra'", arti: 'Memperjalankan Malam Hari' },
  { nomor: 18, namaLatin: 'Al-Kahf', arti: 'Gua' },
  { nomor: 19, namaLatin: 'Maryam', arti: 'Maryam' },
  { nomor: 20, namaLatin: 'Taha', arti: 'Taha' },
  { nomor: 24, namaLatin: 'An-Nur', arti: 'Cahaya' },
  { nomor: 25, namaLatin: 'Al-Furqan', arti: 'Pembeda' },
  { nomor: 31, namaLatin: 'Luqman', arti: 'Luqman' },
  { nomor: 32, namaLatin: 'As-Sajdah', arti: 'Sajdah' },
  { nomor: 36, namaLatin: 'Yasin', arti: 'Yasin' },
  { nomor: 39, namaLatin: 'Az-Zumar', arti: 'Rombongan' },
  { nomor: 40, namaLatin: 'Ghafir', arti: 'Maha Pengampun' },
  { nomor: 44, namaLatin: 'Ad-Dukhan', arti: 'Kabut' },
  { nomor: 48, namaLatin: 'Al-Fath', arti: 'Kemenangan' },
  { nomor: 49, namaLatin: 'Al-Hujurat', arti: 'Kamar-Kamar' },
  { nomor: 50, namaLatin: 'Qaf', arti: 'Qaf' },
  { nomor: 55, namaLatin: 'Ar-Rahman', arti: 'Yang Maha Pengasih' },
  { nomor: 56, namaLatin: "Al-Waqi'ah", arti: 'Hari Kiamat' },
  { nomor: 59, namaLatin: 'Al-Hasyr', arti: 'Pengusiran' },
  { nomor: 62, namaLatin: "Al-Jumu'ah", arti: 'Jumat' },
  { nomor: 67, namaLatin: 'Al-Mulk', arti: 'Kerajaan' },
  { nomor: 68, namaLatin: 'Al-Qalam', arti: 'Pena' },
  { nomor: 73, namaLatin: 'Al-Muzzammil', arti: 'Orang yang Berselimut' },
  { nomor: 74, namaLatin: 'Al-Muddassir', arti: 'Orang yang Berkemul' },
  { nomor: 75, namaLatin: 'Al-Qiyamah', arti: 'Hari Kiamat' },
  { nomor: 76, namaLatin: 'Al-Insan', arti: 'Manusia' },
  { nomor: 77, namaLatin: 'Al-Mursalat', arti: 'Malaikat yang Diutus' },
  ...JUZ_AMMA_SHORTLIST.map((s) => ({ nomor: s.nomor, namaLatin: s.nama, arti: s.arti })),
];

interface GuideSearchItem {
  id: string;
  title: string;
  category: string;
  snippet: string;
}

export const GlobalSearchModal: React.FC<GlobalSearchModalProps> = ({
  open,
  onClose,
  onOpenSurah,
  onOpenPanduan,
  onSelectKemenagCity,
  onSelectCoords,
}) => {
  const [query, setQuery] = useState('');
  const [locations, setLocations] = useState<LocationSearchResult[]>([]);
  const [locLoading, setLocLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const reqIdRef = useRef(0);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setLocations([]);
    const t = window.setTimeout(() => inputRef.current?.focus(), 60);
    return () => window.clearTimeout(t);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const surahIndex = useMemo(() => {
    const map = new Map<number, { nomor: number; namaLatin: string; arti: string }>();
    for (const s of SURAH_NAMES_BASIC) {
      if (!map.has(s.nomor)) map.set(s.nomor, s);
    }
    try {
      const cached = localStorage.getItem('quranSurahListCache');
      if (cached) {
        const parsed = JSON.parse(cached) as Array<{ nomor: number; namaLatin: string; arti: string }>;
        if (Array.isArray(parsed)) {
          for (const s of parsed) {
            if (s && typeof s.nomor === 'number' && s.namaLatin) {
              map.set(s.nomor, { nomor: s.nomor, namaLatin: s.namaLatin, arti: s.arti || '' });
            }
          }
        }
      }
    } catch {
      // ignore
    }
    return [...map.values()].sort((a, b) => a.nomor - b.nomor);
  }, [open]);

  const guideIndex = useMemo<GuideSearchItem[]>(() => {
    const list: GuideSearchItem[] = [];
    DOA_HARIAN_STEPS.forEach((d, i) =>
      list.push({ id: `doa-${i}`, title: d.title, category: 'Doa Harian', snippet: d.arti })
    );
    DZIKIR_PAGI_STEPS.forEach((d, i) =>
      list.push({ id: `dpagi-${i}`, title: d.title, category: 'Dzikir Pagi', snippet: d.desc || d.arti })
    );
    DZIKIR_PETANG_STEPS.forEach((d, i) =>
      list.push({ id: `dpetang-${i}`, title: d.title, category: 'Dzikir Petang', snippet: d.desc || d.arti })
    );
    ZIARAH_AQIQAH_GUIDES.forEach((g, i) =>
      list.push({ id: `za-${i}`, title: g.title, category: 'Ziarah & Aqiqah', snippet: g.indo })
    );
    KELUARGA_SAKINAH_GUIDES.forEach((g, i) =>
      list.push({ id: `ks-${i}`, title: g.title, category: 'Keluarga Sakinah', snippet: g.guidance })
    );
    HADITS_ARBAIN_LIST.forEach((h) =>
      list.push({
        id: `ha-${h.number}`,
        title: `Hadits #${h.number}: ${h.title}`,
        category: "Hadits Arba'in",
        snippet: h.translation,
      })
    );
    return list;
  }, []);

  const normQ = query.trim().toLowerCase();

  useEffect(() => {
    if (!open || normQ.length < 3) {
      setLocations([]);
      setLocLoading(false);
      return;
    }
    const myReq = ++reqIdRef.current;
    setLocLoading(true);
    const timer = window.setTimeout(async () => {
      try {
        const items = await searchIndonesiaLocations(query.trim());
        if (reqIdRef.current === myReq) {
          setLocations(items.slice(0, 6));
        }
      } catch {
        if (reqIdRef.current === myReq) {
          setLocations([]);
        }
      } finally {
        if (reqIdRef.current === myReq) {
          setLocLoading(false);
        }
      }
    }, 360);
    return () => {
      window.clearTimeout(timer);
    };
  }, [open, normQ, query]);

  const matchedSurahs = normQ
    ? surahIndex
        .filter(
          (s) =>
            s.namaLatin.toLowerCase().includes(normQ) ||
            s.arti.toLowerCase().includes(normQ) ||
            String(s.nomor) === normQ
        )
        .slice(0, 6)
    : surahIndex.filter((s) => [1, 18, 36, 55, 56, 67].includes(s.nomor));

  const matchedGuides = normQ
    ? guideIndex
        .filter(
          (g) =>
            g.title.toLowerCase().includes(normQ) ||
            g.category.toLowerCase().includes(normQ) ||
            g.snippet.toLowerCase().includes(normQ)
        )
        .slice(0, 6)
    : [];

  const hasAny = matchedSurahs.length > 0 || matchedGuides.length > 0 || locations.length > 0 || locLoading;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="global-search-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16, ease: 'easeOut' }}
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-start justify-center p-3 sm:p-6 pt-10 sm:pt-16"
          role="dialog"
          aria-modal="true"
          aria-label="Pencarian cepat Muslim Companion"
          onClick={onClose}
        >
          <motion.div
            key="global-search-card"
            initial={{ opacity: 0, y: -14, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 460, damping: 32, mass: 0.8 }}
            className="w-full max-w-xl rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden flex flex-col max-h-[82vh]"
            onClick={(e) => e.stopPropagation()}
          >
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-slate-200 dark:border-slate-800">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari surat, doa, dzikir, atau kecamatan/kota..."
            className="flex-1 min-w-0 bg-transparent text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none min-h-[36px]"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pencarian"
            className="min-h-[36px] min-w-[36px] rounded-xl flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-y-auto p-3 sm:p-4 space-y-4">
          {!normQ && (
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 px-1">
              Surat Pilihan · Ketik minimal 3 huruf untuk cari kecamatan/kota
            </div>
          )}

          {matchedSurahs.length > 0 && (
            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 px-1">
                <BookOpen className="w-3.5 h-3.5" />
                <span>Al-Qur&apos;an</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {matchedSurahs.map((s) => (
                  <button
                    key={s.nomor}
                    type="button"
                    onClick={() => {
                      onOpenSurah(s.nomor, 1);
                      onClose();
                    }}
                    className="w-full text-left px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 border border-slate-200 dark:border-slate-700 transition-colors"
                  >
                    <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      {s.nomor}. {s.namaLatin}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {s.arti}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {matchedGuides.length > 0 && (
            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400 px-1">
                <HandHeart className="w-3.5 h-3.5" />
                <span>Doa, Dzikir &amp; Panduan</span>
              </div>
              <div className="space-y-1.5">
                {matchedGuides.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => {
                      onOpenPanduan();
                      onClose();
                    }}
                    className="w-full text-left px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 hover:bg-amber-50 dark:hover:bg-amber-950/30 border border-slate-200 dark:border-slate-700 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                        {g.title}
                      </span>
                      <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 shrink-0">
                        {g.category}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {g.snippet}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {(locLoading || locations.length > 0) && (
            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-sky-700 dark:text-sky-400 px-1">
                <MapPin className="w-3.5 h-3.5" />
                <span>Lokasi Sholat (Kecamatan / Kota)</span>
              </div>
              {locLoading ? (
                <div className="space-y-1.5">
                  <div className="skeleton-shimmer h-12 rounded-xl" />
                  <div className="skeleton-shimmer h-12 rounded-xl" />
                </div>
              ) : (
                <div className="space-y-1.5">
                  {locations.map((item, idx) => (
                    <button
                      key={`${item.name}-${idx}`}
                      type="button"
                      onClick={() => {
                        if (item.kind === 'kemenag' && item.id) {
                          onSelectKemenagCity(item.id, item.name);
                        } else if (item.lat != null && item.lon != null) {
                          onSelectCoords(item.lat, item.lon, item.name);
                        }
                        onClose();
                      }}
                      className="w-full text-left px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 hover:bg-sky-50 dark:hover:bg-sky-950/30 border border-slate-200 dark:border-slate-700 transition-colors flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                          {item.name}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {item.subtitle}
                        </div>
                      </div>
                      <Compass className="w-4 h-4 text-slate-400 shrink-0" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {normQ && !hasAny && (
            <EmptyStateIslamic
              compact
              title="Tidak ada hasil yang cocok"
              description={`Tidak ditemukan surat, panduan, atau lokasi untuk "${query.trim()}". Coba kata kunci lain seperti "Al-Kahfi", "Pagi", atau "Pangkalan Lada".`}
            />
          )}
          </div>
        </motion.div>
      </motion.div>
      )}
    </AnimatePresence>
  );
};
