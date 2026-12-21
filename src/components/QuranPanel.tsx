import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Bookmark,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Copy,
  Download,
  Eye,
  EyeOff,
  ImageDown,
  NotebookPen,
  Pause,
  Play,
  Repeat,
  Search,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Square,
  Star,
  Sun,
  Target,
  Volume2,
  X,
} from 'lucide-react';
import type { FavoriteAyatItem, LastReadItem, SurahDetail, SurahSummary } from '../types/app';
import { toArabicNum } from '../utils/hijriCalendar';
import {
  cacheNativeMurottalAudioBlob,
  controlNativeMurottal,
  copyTextSafe,
  hasNativeMurottalOffline,
  isNativeAndroidApk,
  type NativeMurottalStatePayload,
  type NativeMurottalTrackItem,
  playNativeMurottalQueue,
  speakTranslationAsync,
  stopSpeechSafe,
  updateNativeMurottalOptions,
} from '../utils/notifications';
import { QuranVocabAndTahfidz } from './QuranVocabAndTahfidz';
import { AyatListSkeleton, MiniProgressRing } from './UiPrimitives';
import { TAJWID_CLASS_MAP, tokenizeTajwid } from '../utils/tajwid';
import {
  getAllCachedSurahs,
  getCachedSurahIds,
  idbGetSurah,
  idbGetTafsir,
  idbPutSurah,
  idbPutTafsir,
  loadAyatNotes,
  saveAyatNotes,
} from '../utils/storage';

interface JuzEntry {
  j: number;
  s: number;
  a: number;
  t: string;
}

const JUZ_STARTS: JuzEntry[] = [
  { j: 1, s: 1, a: 1, t: 'Al-Fatihah 1 – Al-Baqarah 141' },
  { j: 2, s: 2, a: 142, t: 'Al-Baqarah 142 – Al-Baqarah 252' },
  { j: 3, s: 2, a: 253, t: "Al-Baqarah 253 – Ali 'Imran 92" },
  { j: 4, s: 3, a: 93, t: "Ali 'Imran 93 – An-Nisa' 23" },
  { j: 5, s: 4, a: 24, t: "An-Nisa' 24 – An-Nisa' 147" },
  { j: 6, s: 4, a: 148, t: "An-Nisa' 148 – Al-Ma'idah 82" },
  { j: 7, s: 5, a: 83, t: "Al-Ma'idah 83 – Al-An'am 110" },
  { j: 8, s: 6, a: 111, t: "Al-An'am 111 – Al-A'raf 87" },
  { j: 9, s: 7, a: 88, t: "Al-A'raf 88 – Al-Anfal 40" },
  { j: 10, s: 8, a: 41, t: 'Al-Anfal 41 – At-Taubah 92' },
  { j: 11, s: 9, a: 93, t: 'At-Taubah 93 – Hud 5' },
  { j: 12, s: 11, a: 6, t: 'Hud 6 – Yusuf 52' },
  { j: 13, s: 12, a: 53, t: 'Yusuf 53 – Ibrahim 52' },
  { j: 14, s: 15, a: 1, t: 'Al-Hijr 1 – An-Nahl 128' },
  { j: 15, s: 17, a: 1, t: "Al-Isra' 1 – Al-Kahfi 74" },
  { j: 16, s: 18, a: 75, t: 'Al-Kahfi 75 – Taha 135' },
  { j: 17, s: 21, a: 1, t: "Al-Anbiya' 1 – Al-Hajj 78" },
  { j: 18, s: 23, a: 1, t: "Al-Mu'minun 1 – Al-Furqan 20" },
  { j: 19, s: 25, a: 21, t: 'Al-Furqan 21 – An-Naml 55' },
  { j: 20, s: 27, a: 56, t: "An-Naml 56 – Al-'Ankabut 45" },
  { j: 21, s: 29, a: 46, t: "Al-'Ankabut 46 – Al-Ahzab 30" },
  { j: 22, s: 33, a: 31, t: 'Al-Ahzab 31 – Yasin 27' },
  { j: 23, s: 36, a: 28, t: 'Yasin 28 – Az-Zumar 31' },
  { j: 24, s: 39, a: 32, t: 'Az-Zumar 32 – Fussilat 46' },
  { j: 25, s: 41, a: 47, t: 'Fussilat 47 – Al-Jatsiyah 37' },
  { j: 26, s: 46, a: 1, t: 'Al-Ahqaf 1 – Adz-Dzariyat 30' },
  { j: 27, s: 51, a: 31, t: 'Adz-Dzariyat 31 – Al-Hadid 29' },
  { j: 28, s: 58, a: 1, t: 'Al-Mujadilah 1 – At-Tahrim 12' },
  { j: 29, s: 67, a: 1, t: 'Al-Mulk 1 – Al-Mursalat 50' },
  { j: 30, s: 78, a: 1, t: "An-Naba' 1 – An-Nas 6" },
];

function isPastJuzEnd(juzNum: number, surahNum: number, ayatNum: number): boolean {
  if (juzNum >= 30) return surahNum > 114 || (surahNum === 114 && ayatNum > 6);
  const next = JUZ_STARTS[juzNum];
  return surahNum > next.s || (surahNum === next.s && ayatNum >= next.a);
}

function getJuzSurahRange(juzNum: number): { startS: number; startA: number; endS: number } {
  const cur = JUZ_STARTS[juzNum - 1];
  if (juzNum >= 30) return { startS: cur.s, startA: cur.a, endS: 114 };
  const next = JUZ_STARTS[juzNum];
  const endS = next.a > 1 ? next.s : next.s - 1;
  return { startS: cur.s, startA: cur.a, endS };
}

const QUICK_ACCESS = [
  { label: 'AL-MULK', s: 67, a: 1 },
  { label: 'AS-SAJDAH', s: 32, a: 1 },
  { label: 'AL-KAHFI', s: 18, a: 1 },
  { label: 'YASIN', s: 36, a: 1 },
  { label: 'AR-RAHMAN', s: 55, a: 1 },
  { label: "AL-WAQI'AH", s: 56, a: 1 },
  { label: 'AYAT KURSI', s: 2, a: 255 },
];

const QARI_NAMES: Record<string, string> = {
  '05': 'Misyari Rasyid',
  '03': 'Abdurrahman As-Sudais',
  '01': 'Abdullah Al-Juhany',
  '02': 'Abdul Muhsin Al-Qasim',
  '04': 'Ibrahim Al-Dossari',
  '06': 'Yasser Al-Dosari',
};

function normalizeSearchStr(s: string): string {
  return s.toLowerCase().replace(/['`’\-_.\s]+/g, '');
}

async function fetchOrGetSurah(nomor: number): Promise<SurahDetail | null> {
  let data = await idbGetSurah(nomor);
  if (!data) {
    const res = await fetch(`https://equran.id/api/v2/surat/${nomor}`);
    const json = await res.json();
    if (json.code === 200 && json.data) {
      data = json.data as SurahDetail;
      await idbPutSurah(data);
    }
  }
  return data;
}

interface QuranPanelProps {
  quranReadToday: number;
  onBeforePlayAudio: () => void;
  onAyahBookmarked: () => void;
  onToast: (msg: string) => void;
  stopSignal: number;
  openTarget?: { nomor: number; ayat?: number; seq: number } | null;
}

export const QuranPanel: React.FC<QuranPanelProps> = React.memo(({
  quranReadToday,
  onBeforePlayAudio,
  onAyahBookmarked,
  onToast,
  stopSignal,
  openTarget,
}) => {
  const [surahList, setSurahList] = useState<SurahSummary[]>(() => {
    try {
      const c = localStorage.getItem('quranSurahList');
      return c ? (JSON.parse(c) as SurahSummary[]) : [];
    } catch {
      return [];
    }
  });
  const [subMode, setSubMode] = useState<'surat' | 'juz' | 'cari' | 'hafalan'>('surat');
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState('');
  const [globalAyahResults, setGlobalAyahResults] = useState<
    Array<{ nomor: number; namaLatin: string; ayat: number; arab: string; arti: string }>
  >([]);
  const [searchingGlobalAyah, setSearchingGlobalAyah] = useState(false);
  const [includeTafsirDownload, setIncludeTafsirDownload] = useState(false);
  const [ayahSearchQuery, setAyahSearchQuery] = useState('');
  const [debouncedAyahSearchQuery, setDebouncedAyahSearchQuery] = useState('');
  const [jumpAyatInput, setJumpAyatInput] = useState('');
  const [cachedIds, setCachedIds] = useState<Set<number>>(new Set());
  const [downloading, setDownloading] = useState(false);
  const [downloadMsg, setDownloadMsg] = useState('Memuat daftar surat...');
  const downloadCancelledRef = useRef(false);

  const [audioCaching, setAudioCaching] = useState(false);
  const [audioCacheProgress, setAudioCacheProgress] = useState<string | null>(null);
  const [downloadingJuzNum, setDownloadingJuzNum] = useState<number | null>(null);
  const juzAudioCancelRef = useRef(false);

  const [dailyTarget, setDailyTarget] = useState<number>(() => {
    const saved = Number(localStorage.getItem('quranDailyTarget') || '10');
    return saved > 0 ? saved : 10;
  });

  const [lastRead, setLastRead] = useState<LastReadItem[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('quranLastRead') || '[]') as LastReadItem[];
    } catch {
      return [];
    }
  });

  const [favoriteAyats, setFavoriteAyats] = useState<FavoriteAyatItem[]>(() => {
    try {
      const parsed = JSON.parse(localStorage.getItem('quranFavoriteAyats') || '[]');
      return Array.isArray(parsed) ? (parsed as FavoriteAyatItem[]) : [];
    } catch {
      return [];
    }
  });

  // 30-Juz Khatam completion & resume position tracker
  const [completedJuz, setCompletedJuz] = useState<number[]>(() => {
    try {
      const arr = JSON.parse(localStorage.getItem('quranCompletedJuz') || '[]');
      return Array.isArray(arr) ? arr.filter((n) => typeof n === 'number' && n >= 1 && n <= 30) : [];
    } catch {
      return [];
    }
  });
  const [juzProgress, setJuzProgress] = useState<Record<number, { surah: number; ayat: number }>>(() => {
    try {
      const obj = JSON.parse(localStorage.getItem('quranJuzProgress') || '{}');
      return obj && typeof obj === 'object' ? obj : {};
    } catch {
      return {};
    }
  });
  const [lastJuzNum, setLastJuzNum] = useState<number | null>(() => {
    const saved = Number(localStorage.getItem('quranLastJuzNum') || '0');
    return saved >= 1 && saved <= 30 ? saved : null;
  });

  const [readerOpen, setReaderOpen] = useState(false);
  const [readerSettingsOpen, setReaderSettingsOpen] = useState(false);
  const [loadingSurah, setLoadingSurah] = useState(false);
  const [surahError, setSurahError] = useState('');
  const [currentSurah, setCurrentSurah] = useState<SurahDetail | null>(null);
  const [targetAyat, setTargetAyat] = useState(1);
  const [visibleLimit, setVisibleLimit] = useState(45);

  const [settings, setSettings] = useState<{
    fontSize: number;
    showLatin: boolean;
    showArti: boolean;
    readTranslation: boolean;
    translationRate: number;
    translationMaleVoice: boolean;
    qari: string;
    repeatAyah: boolean;
    repeatCount: 1 | 3 | 5 | 10 | 0;
    autoAdvanceSurah: boolean;
    playbackRate: number;
    focusMode: boolean;
    arabFont: 'amiri' | 'scheherazade';
    arabSpacing: 'normal' | 'relaxed' | 'loose';
    showTajwid: boolean;
  }>(() => {
    try {
      const parsed = JSON.parse(localStorage.getItem('quranSettings') || '{}');
      const repeatCount =
        parsed.repeatCount === 0 ||
        parsed.repeatCount === 1 ||
        parsed.repeatCount === 3 ||
        parsed.repeatCount === 5 ||
        parsed.repeatCount === 10
          ? parsed.repeatCount
          : parsed.repeatAyah
            ? 0
            : 1;
      return {
        fontSize: 1.65,
        showLatin: true,
        showArti: true,
        readTranslation: false,
        translationRate: 0.86,
        translationMaleVoice: true,
        qari: '05',
        repeatAyah: repeatCount !== 1,
        autoAdvanceSurah: true,
        playbackRate: 1,
        focusMode: false,
        arabFont: 'amiri',
        arabSpacing: 'normal',
        showTajwid: false,
        ...parsed,
        repeatCount,
      };
    } catch {
      return {
        fontSize: 1.65,
        showLatin: true,
        showArti: true,
        readTranslation: false,
        translationRate: 0.86,
        translationMaleVoice: true,
        qari: '05',
        repeatAyah: false,
        repeatCount: 1,
        autoAdvanceSurah: true,
        playbackRate: 1,
        focusMode: false,
        arabFont: 'amiri',
        arabSpacing: 'normal',
        showTajwid: false,
      };
    }
  });

  const [hafalanMode, setHafalanMode] = useState(false);
  const [peekedAyats, setPeekedAyats] = useState<Record<string, boolean>>({});
  const [keepAwake, setKeepAwake] = useState(false);
  const [ayatNotes, setAyatNotes] = useState<Record<string, string>>(() => loadAyatNotes());
  const [editingNoteKey, setEditingNoteKey] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [khatamDays, setKhatamDays] = useState<number>(() => {
    const saved = Number(localStorage.getItem('quranKhatamPlan') || '30');
    return saved === 15 || saved === 60 || saved === 90 ? saved : 30;
  });
  const [khatamStartAt, setKhatamStartAt] = useState<number>(() => {
    const raw = Number(localStorage.getItem('quranKhatamStartAt') || '0');
    if (Number.isFinite(raw) && raw > 0) return raw;
    const now = Date.now();
    try {
      localStorage.setItem('quranKhatamStartAt', String(now));
    } catch {
      // ignore
    }
    return now;
  });
  const [loopRangeEnabled, setLoopRangeEnabled] = useState(false);
  const [loopRangeStart, setLoopRangeStart] = useState(1);
  const [loopRangeEnd, setLoopRangeEnd] = useState(10);

  // Independent audio playback state (survives switching between Reader and List views)
  const [playingSurah, setPlayingSurah] = useState<SurahDetail | null>(null);
  const [playingIdx, setPlayingIdx] = useState(-1);
  const [isPaused, setIsPaused] = useState(false);
  const [autoNext, setAutoNext] = useState(false);
  const [activeJuzNum, setActiveJuzNum] = useState<number | null>(null);
  const [loadingNextAudio, setLoadingNextAudio] = useState(false);
  const [readingTranslation, setReadingTranslation] = useState(false);
  const [sleepMinutesLeft, setSleepMinutesLeft] = useState<number | null>(null);

  const [openTafsirAyat, setOpenTafsirAyat] = useState<Record<number, boolean>>({});
  const [tafsirMap, setTafsirMap] = useState<Record<number, string>>({});
  const [tafsirError, setTafsirError] = useState(false);
  const [currentSurahNum, setCurrentSurahNum] = useState<number>(1);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const cachedAudioBlobRef = useRef<string | null>(null);
  const nativeMurottalActiveRef = useRef(false);
  const ayahLoopRef = useRef<{ surah: number; idx: number; done: number }>({ surah: 0, idx: -1, done: 0 });
  const loadMoreSentinelRef = useRef<HTMLDivElement | null>(null);
  const loadTokenRef = useRef(0);
  const playTokenRef = useRef(0);
  const readerOpenRef = useRef(readerOpen);
  const currentSurahRef = useRef(currentSurah);
  const playingSurahRef = useRef(playingSurah);
  readerOpenRef.current = readerOpen;
  currentSurahRef.current = currentSurah;
  playingSurahRef.current = playingSurah;

  const playFromSurahRef = useRef<
    (surah: SurahDetail, idx: number, opts?: { cont?: boolean; juzNum?: number | null; qariOverride?: string }) => void
  >(() => {});
  const stopAudioRef = useRef<() => void>(() => {});

  // Debounce surah & ayah search inputs (180ms)
  useEffect(() => {
    const id = window.setTimeout(() => setDebouncedSearchQuery(searchQuery), 180);
    return () => window.clearTimeout(id);
  }, [searchQuery]);

  useEffect(() => {
    const id = window.setTimeout(() => setDebouncedAyahSearchQuery(ayahSearchQuery), 180);
    return () => window.clearTimeout(id);
  }, [ayahSearchQuery]);

  // Global cross-surah offline search across IndexedDB cached surahs
  useEffect(() => {
    if (subMode !== 'cari') return;
    const raw = debouncedSearchQuery.trim();
    const colonMatch = raw.match(/^(\d{1,3}):(\d{1,3})$/);
    if (!colonMatch && raw.length < 3) {
      setGlobalAyahResults([]);
      return;
    }
    let cancelled = false;
    setSearchingGlobalAyah(true);
    getAllCachedSurahs()
      .then((surahs) => {
        if (cancelled) return;
        const found: Array<{ nomor: number; namaLatin: string; ayat: number; arab: string; arti: string }> = [];
        if (colonMatch) {
          const sNum = Number(colonMatch[1]);
          const aNum = Number(colonMatch[2]);
          const sMatch = surahs.find((s) => s.nomor === sNum);
          const aMatch = sMatch?.ayat.find((a) => a.nomorAyat === aNum);
          if (sMatch && aMatch) {
            found.push({
              nomor: sMatch.nomor,
              namaLatin: sMatch.namaLatin,
              ayat: aMatch.nomorAyat,
              arab: aMatch.teksArab,
              arti: aMatch.teksIndonesia,
            });
          } else if (sNum >= 1 && sNum <= 114 && aNum >= 1) {
            const meta = surahList.find((s) => s.nomor === sNum);
            if (!meta || aNum <= meta.jumlahAyat) {
              found.push({
                nomor: sNum,
                namaLatin: meta?.namaLatin || `Surat ${sNum}`,
                ayat: aNum,
                arab: '',
                arti: `Ketuk untuk langsung membuka QS. ${meta?.namaLatin || `Surat ${sNum}`} ayat ${aNum}.`,
              });
            }
          }
        } else {
          const qLower = raw.toLowerCase();
          for (const s of surahs) {
            for (const a of s.ayat) {
              if (
                a.teksIndonesia.toLowerCase().includes(qLower) ||
                a.teksLatin.toLowerCase().includes(qLower)
              ) {
                found.push({
                  nomor: s.nomor,
                  namaLatin: s.namaLatin,
                  ayat: a.nomorAyat,
                  arab: a.teksArab,
                  arti: a.teksIndonesia,
                });
                if (found.length >= 40) break;
              }
            }
            if (found.length >= 40) break;
          }
        }
        setGlobalAyahResults(found);
      })
      .finally(() => {
        if (!cancelled) setSearchingGlobalAyah(false);
      });
    return () => {
      cancelled = true;
    };
  }, [debouncedSearchQuery, subMode, surahList]);

  const markJuzCompleted = useCallback((juzNum: number, done: boolean) => {
    if (juzNum < 1 || juzNum > 30) return;
    setCompletedJuz((prev) => {
      const next = done
        ? Array.from(new Set([...prev, juzNum])).sort((a, b) => a - b)
        : prev.filter((x) => x !== juzNum);
      localStorage.setItem('quranCompletedJuz', JSON.stringify(next));
      return next;
    });
  }, []);

  const recordJuzPosition = useCallback((juzNum: number, surahNum: number, ayatNum: number) => {
    if (juzNum < 1 || juzNum > 30) return;
    setLastJuzNum(juzNum);
    localStorage.setItem('quranLastJuzNum', String(juzNum));
    setJuzProgress((prev) => {
      const cur = prev[juzNum];
      if (cur && cur.surah === surahNum && cur.ayat === ayatNum) return prev;
      const next = { ...prev, [juzNum]: { surah: surahNum, ayat: ayatNum } };
      localStorage.setItem('quranJuzProgress', JSON.stringify(next));
      return next;
    });
  }, []);

  const updateSettings = (patch: Partial<typeof settings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      if (patch.repeatCount !== undefined) {
        next.repeatAyah = patch.repeatCount !== 1;
      }
      localStorage.setItem('quranSettings', JSON.stringify(next));
      if (patch.playbackRate !== undefined && audioRef.current) {
        audioRef.current.playbackRate = patch.playbackRate;
      }
      if (patch.readTranslation === false) {
        stopSpeechSafe();
        setReadingTranslation(false);
      }
      if (nativeMurottalActiveRef.current) {
        updateNativeMurottalOptions(next.playbackRate || 1, next.repeatCount !== 1, next.autoAdvanceSurah);
      }
      return next;
    });
  };

  useEffect(() => {
    const root = document.documentElement;
    if (settings.arabFont === 'scheherazade') {
      root.setAttribute('data-arab-font', 'scheherazade');
    } else {
      root.removeAttribute('data-arab-font');
    }
    if (settings.arabSpacing === 'relaxed' || settings.arabSpacing === 'loose') {
      root.setAttribute('data-arab-spacing', settings.arabSpacing);
    } else {
      root.removeAttribute('data-arab-spacing');
    }
  }, [settings.arabFont, settings.arabSpacing]);

  useEffect(() => {
    if (!readerOpen || !keepAwake) return;
    let sentinel: { release?: () => Promise<void> } | null = null;
    let cancelled = false;
    const nav = navigator as Navigator & {
      wakeLock?: { request: (type: 'screen') => Promise<{ release?: () => Promise<void> }> };
    };
    if (nav.wakeLock?.request) {
      nav.wakeLock
        .request('screen')
        .then((s) => {
          if (cancelled) {
            void s?.release?.();
          } else {
            sentinel = s;
          }
        })
        .catch(() => {
          // Ignore wakeLock permission errors in restricted contexts
        });
    }
    return () => {
      cancelled = true;
      void sentinel?.release?.();
    };
  }, [readerOpen, keepAwake]);

  const refreshCachedCount = useCallback(async () => {
    const ids = await getCachedSurahIds();
    setCachedIds(ids);
    setDownloadMsg(`Tersimpan offline: ${ids.size}/114 surat`);
  }, []);

  useEffect(() => {
    refreshCachedCount();
    fetch('https://equran.id/api/v2/surat')
      .then((r) => r.json())
      .then((j) => {
        if (j.code === 200 && Array.isArray(j.data)) {
          setSurahList(j.data);
          try {
            localStorage.setItem(
              'quranSurahListCache',
              JSON.stringify(j.data.map((s: SurahSummary) => ({ nomor: s.nomor, namaLatin: s.namaLatin, arti: s.arti })))
            );
          } catch {
            // ignore storage errors
          }
          localStorage.setItem('quranSurahList', JSON.stringify(j.data));
        }
      })
      .catch(() => {
        if (surahList.length === 0) setDownloadMsg('Gagal memuat daftar surat. Cek koneksi internet.');
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const clearCachedBlob = () => {
    if (cachedAudioBlobRef.current) {
      URL.revokeObjectURL(cachedAudioBlobRef.current);
      cachedAudioBlobRef.current = null;
    }
  };

  const stopAudio = useCallback(() => {
    playTokenRef.current++;
    stopSpeechSafe();
    setReadingTranslation(false);
    if (nativeMurottalActiveRef.current) {
      nativeMurottalActiveRef.current = false;
      controlNativeMurottal('stop');
    }
    setAutoNext(false);
    setPlayingIdx(-1);
    setPlayingSurah(null);
    setIsPaused(false);
    setActiveJuzNum(null);
    setLoadingNextAudio(false);
    setSleepMinutesLeft(null);
    clearCachedBlob();
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    if ('mediaSession' in navigator) {
      try {
        navigator.mediaSession.playbackState = 'none';
      } catch {
        // ignore
      }
    }
  }, []);
  stopAudioRef.current = stopAudio;

  // Listen to native Android MurottalPlayerService state broadcasts (lockscreen controls & cross-surah advances)
  useEffect(() => {
    if (!isNativeAndroidApk()) return;

    const onNativeMurottalState = async (e: CustomEvent<NativeMurottalStatePayload>) => {
      const d = e.detail;
      if (!d) return;

      if (d.status === 'stopped') {
        nativeMurottalActiveRef.current = false;
        setPlayingIdx(-1);
        setPlayingSurah(null);
        setIsPaused(false);
        setLoadingNextAudio(false);
        setActiveJuzNum(null);
        if (d.completedJuzNum >= 1 && d.completedJuzNum <= 30) {
          markJuzCompleted(d.completedJuzNum, true);
          onToast(`Alhamdulillah, Juz ${d.completedJuzNum} selesai & ditandai khatam`);
        }
        return;
      }

      if (d.status === 'error') {
        nativeMurottalActiveRef.current = false;
        setPlayingIdx(-1);
        setPlayingSurah(null);
        setIsPaused(false);
        setLoadingNextAudio(false);
        setActiveJuzNum(null);
        onToast('Gagal memutar murottal latar. Periksa koneksi internet Anda.');
        return;
      }

      nativeMurottalActiveRef.current = true;
      setLoadingNextAudio(d.status === 'loading');
      setIsPaused(d.status === 'paused');
      const jNum = d.juzNum >= 1 && d.juzNum <= 30 ? d.juzNum : null;
      setActiveJuzNum(jNum);
      if (jNum !== null && d.surahNum > 0 && d.ayatNum > 0) {
        recordJuzPosition(jNum, d.surahNum, d.ayatNum);
      }

      let targetSurah = playingSurahRef.current;
      if (!targetSurah || targetSurah.nomor !== d.surahNum) {
        try {
          targetSurah = await fetchOrGetSurah(d.surahNum);
          if (targetSurah) {
            setPlayingSurah(targetSurah);
            if (readerOpenRef.current && currentSurahRef.current?.nomor !== d.surahNum) {
              setCurrentSurah(targetSurah);
              setCurrentSurahNum(d.surahNum);
              setTargetAyat(d.ayatNum || 1);
              setOpenTafsirAyat({});
              setTafsirMap({});
            }
          }
        } catch {
          // ignore fetch error
        }
      }

      if (targetSurah && d.ayatNum > 0) {
        const nextIdx = targetSurah.ayat.findIndex((a) => a.nomorAyat === d.ayatNum);
        if (nextIdx >= 0) {
          setPlayingIdx(nextIdx);
          setVisibleLimit((prev) => (nextIdx + 15 > prev ? nextIdx + 25 : prev));
          if (readerOpenRef.current && currentSurahRef.current?.nomor === targetSurah.nomor) {
            setTimeout(() => {
              document.getElementById(`q-ayah-${d.ayatNum}`)?.scrollIntoView({
                behavior: 'smooth',
                block: 'center',
              });
            }, 60);
          }
        }
      }
    };

    window.addEventListener('nativeMurottalState', onNativeMurottalState as unknown as EventListener);
    return () => {
      window.removeEventListener('nativeMurottalState', onNativeMurottalState as unknown as EventListener);
    };
  }, [markJuzCompleted, onToast, recordJuzPosition]);

  useEffect(() => {
    if (stopSignal > 0) stopAudio();
    return () => clearCachedBlob();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stopSignal]);

  // Sleep timer countdown
  useEffect(() => {
    if (sleepMinutesLeft === null) return;
    if (sleepMinutesLeft <= 0) {
      stopAudio();
      onToast('Timer murottal selesai. Audio dihentikan.');
      return;
    }
    const id = window.setTimeout(() => {
      setSleepMinutesLeft((m) => (m !== null ? m - 1 : null));
    }, 60000);
    return () => window.clearTimeout(id);
  }, [onToast, sleepMinutesLeft, stopAudio]);

  const openSurah = useCallback(async (nomor: number, ayatTarget = 1, keepAudio = true) => {
    const token = ++loadTokenRef.current;
    if (!keepAudio) stopAudio();
    setReaderOpen(true);
    setLoadingSurah(true);
    setSurahError('');
    setCurrentSurahNum(nomor);
    setTargetAyat(ayatTarget);
    setAyahSearchQuery('');
    setOpenTafsirAyat({});
    setTafsirMap({});
    setTafsirError(false);

    try {
      const data = await fetchOrGetSurah(nomor);
      refreshCachedCount();
      if (token !== loadTokenRef.current) return;
      if (!data) throw new Error('Data surat kosong');
      const targetIdx =
        ayatTarget > 1 ? Math.max(0, data.ayat.findIndex((x) => x.nomorAyat >= ayatTarget)) : 0;
      setVisibleLimit(Math.max(45, targetIdx + 25));
      if (currentSurahRef.current?.nomor !== data.nomor) {
        setLoopRangeEnabled(false);
        setLoopRangeStart(1);
        setLoopRangeEnd(Math.min(10, data.jumlahAyat));
      }
      setCurrentSurah(data);
      setLoadingSurah(false);
      if (ayatTarget > 1) {
        setTimeout(() => {
          document.getElementById(`q-ayah-${ayatTarget}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 120);
      }
    } catch {
      if (token === loadTokenRef.current) {
        setLoadingSurah(false);
        setSurahError('Gagal memuat surat. Periksa koneksi internet Anda.');
      }
    }
  }, [refreshCachedCount, stopAudio]);

  useEffect(() => {
    if (!openTarget || openTarget.nomor < 1 || openTarget.nomor > 114) return;
    openSurah(openTarget.nomor, openTarget.ayat ?? 1, true);
  }, [openSurah, openTarget]);

  const playFromSurah = useCallback(async (
    surah: SurahDetail,
    idx: number,
    opts?: { cont?: boolean; juzNum?: number | null; qariOverride?: string; readTranslationOverride?: boolean }
  ) => {
    const continueNext = opts?.cont ?? true;
    const juzNum = opts?.juzNum !== undefined ? opts.juzNum : activeJuzNum;
    const qariCode = opts?.qariOverride || settings.qari;
    const shouldReadTranslation = opts?.readTranslationOverride ?? settings.readTranslation;

    if (!surah?.ayat?.[idx]) {
      stopAudio();
      return;
    }

    const ayat = surah.ayat[idx];
    if (juzNum !== null && isPastJuzEnd(juzNum, surah.nomor, ayat.nomorAyat)) {
      stopAudio();
      markJuzCompleted(juzNum, true);
      onToast(`Alhamdulillah, Juz ${juzNum} selesai & ditandai khatam`);
      return;
    }

    if (juzNum !== null) {
      recordJuzPosition(juzNum, surah.nomor, ayat.nomorAyat);
    }

    const token = ++playTokenRef.current;
    stopSpeechSafe();
    setReadingTranslation(false);
    onBeforePlayAudio();
    if (ayahLoopRef.current.surah !== surah.nomor || ayahLoopRef.current.idx !== idx) {
      ayahLoopRef.current = { surah: surah.nomor, idx, done: 0 };
    }

    setVisibleLimit((prev) => (idx + 15 > prev ? idx + 25 : prev));
    setPlayingSurah(surah);
    setPlayingIdx(idx);
    setIsPaused(false);
    setAutoNext(continueNext);
    if (opts?.juzNum !== undefined) setActiveJuzNum(opts.juzNum);

    if (readerOpenRef.current && currentSurahRef.current?.nomor === surah.nomor) {
      setTimeout(() => {
        document.getElementById(`q-ayah-${ayat.nomorAyat}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 60);
    }

    // Prefer native Android Foreground Service in APK so Murottal keeps playing with screen off
    // Use WebView <audio> when Muraja'ah custom range loop, Baca Arti TTS, or uncached offline mode is active
    const isRangeLoopActive = loopRangeEnabled && currentSurahRef.current?.nomor === surah.nomor;
    const isDeviceOffline = typeof navigator !== 'undefined' && navigator.onLine === false;
    const hasOfflineNativeTrack = !isDeviceOffline || hasNativeMurottalOffline(qariCode, surah.nomor, ayat.nomorAyat);
    if (isNativeAndroidApk() && !isRangeLoopActive && !shouldReadTranslation && hasOfflineNativeTrack) {
      const queueItems: NativeMurottalTrackItem[] = surah.ayat
        .map((item) => ({
          url: item.audio?.[qariCode] || item.audio?.['05'] || '',
          surahNum: surah.nomor,
          surahName: surah.namaLatin,
          totalAyat: surah.jumlahAyat,
          ayatNum: item.nomorAyat,
        }))
        .filter((t) => Boolean(t.url));

      if (queueItems.length > 0) {
        const startQueueIdx = Math.max(
          0,
          queueItems.findIndex((t) => t.ayatNum >= ayat.nomorAyat)
        );
        const startedNative = playNativeMurottalQueue(queueItems, startQueueIdx, {
          juzNum,
          speed: settings.playbackRate || 1,
          qariCode,
          repeatAyah: settings.repeatAyah,
          autoAdvanceSurah: continueNext && (juzNum !== null || settings.autoAdvanceSurah),
        });
        if (startedNative) {
          nativeMurottalActiveRef.current = true;
          if (audioRef.current) {
            audioRef.current.pause();
            audioRef.current.currentTime = 0;
          }
          return;
        }
      }
    }

    const url = ayat.audio?.[qariCode] || ayat.audio?.['05'];
    if (!url || !audioRef.current) {
      stopAudio();
      return;
    }

    if ('mediaSession' in navigator) {
      try {
        const titlePrefix = juzNum ? `Juz ${juzNum} · ` : '';
        navigator.mediaSession.metadata = new MediaMetadata({
          title: `${titlePrefix}QS. ${surah.namaLatin} : Ayat ${ayat.nomorAyat}`,
          artist: `Qari ${QARI_NAMES[qariCode] || 'Murottal'}`,
          album: "Al-Qur'an — Muslim Companion",
        });
        navigator.mediaSession.playbackState = 'playing';
        navigator.mediaSession.setActionHandler('play', () => {
          audioRef.current?.play().catch(() => {});
          setIsPaused(false);
          navigator.mediaSession.playbackState = 'playing';
        });
        navigator.mediaSession.setActionHandler('pause', () => {
          audioRef.current?.pause();
          setIsPaused(true);
          navigator.mediaSession.playbackState = 'paused';
        });
        navigator.mediaSession.setActionHandler('stop', () => stopAudioRef.current());
        navigator.mediaSession.setActionHandler('previoustrack', () => {
          if (idx > 0) playFromSurahRef.current(surah, idx - 1, { cont: true, juzNum });
        });
        navigator.mediaSession.setActionHandler('nexttrack', () => {
          if (idx + 1 < surah.ayat.length) {
            playFromSurahRef.current(surah, idx + 1, { cont: true, juzNum });
          }
        });
      } catch {
        // ignore unsupported mediaSession actions
      }
    }

    let playSrc = url;
    clearCachedBlob();
    try {
      if ('caches' in window) {
        const cache = await caches.open('quran-murottal-v1');
        const hit = await cache.match(url);
        if (hit) {
          const blob = await hit.blob();
          if (token !== playTokenRef.current) return;
          cachedAudioBlobRef.current = URL.createObjectURL(blob);
          playSrc = cachedAudioBlobRef.current;
        }
      }
    } catch {
      // ignore Cache API error
    }

    if (token !== playTokenRef.current || !audioRef.current) return;
    audioRef.current.src = playSrc;
    audioRef.current.playbackRate = settings.playbackRate || 1;
    audioRef.current.play().catch((err) => {
      if (err?.name === 'AbortError') return;
      stopAudio();
      onToast('Gagal memutar murottal. Cek koneksi atau unduh audio surat/juz.');
    });
  }, [
    activeJuzNum,
    loopRangeEnabled,
    markJuzCompleted,
    onBeforePlayAudio,
    onToast,
    recordJuzPosition,
    settings.autoAdvanceSurah,
    settings.playbackRate,
    settings.qari,
    settings.readTranslation,
    settings.repeatAyah,
    stopAudio,
  ]);

  playFromSurahRef.current = (surah, idx, opts) => {
    void playFromSurah(surah, idx, opts);
  };

  const handleAudioEnded = useCallback(async () => {
    if (nativeMurottalActiveRef.current) return;
    if (!playingSurah || playingIdx === -1) return;

    const endToken = playTokenRef.current;
    if (settings.readTranslation) {
      const indoText = playingSurah.ayat[playingIdx]?.teksIndonesia?.trim();
      if (indoText) {
        setReadingTranslation(true);
        await speakTranslationAsync(
          indoText,
          'id-ID',
          () => endToken !== playTokenRef.current,
          settings.translationRate || 0.86,
          settings.translationMaleVoice ?? true
        );
        if (endToken !== playTokenRef.current) {
          setReadingTranslation(false);
          return;
        }
        setReadingTranslation(false);
      }
    }

    const repeatCount = settings.repeatCount;
    if (repeatCount === 0) {
      void playFromSurah(playingSurah, playingIdx, { cont: autoNext, juzNum: activeJuzNum });
      return;
    }
    if (repeatCount > 1) {
      if (
        ayahLoopRef.current.surah === playingSurah.nomor &&
        ayahLoopRef.current.idx === playingIdx
      ) {
        ayahLoopRef.current.done += 1;
      } else {
        ayahLoopRef.current = { surah: playingSurah.nomor, idx: playingIdx, done: 1 };
      }
      if (ayahLoopRef.current.done < repeatCount) {
        void playFromSurah(playingSurah, playingIdx, { cont: autoNext, juzNum: activeJuzNum });
        return;
      }
      ayahLoopRef.current = { surah: 0, idx: -1, done: 0 };
    }

    if (!autoNext) {
      stopAudio();
      return;
    }

    const nextIdx = playingIdx + 1;
    if (loopRangeEnabled && currentSurahRef.current?.nomor === playingSurah.nomor) {
      const rMin = Math.max(1, Math.min(loopRangeStart, loopRangeEnd));
      const rMax = Math.min(playingSurah.jumlahAyat, Math.max(loopRangeStart, loopRangeEnd));
      const nextAyatNum = playingSurah.ayat[nextIdx]?.nomorAyat;
      if (!nextAyatNum || nextAyatNum > rMax) {
        const loopStartIdx = Math.max(
          0,
          playingSurah.ayat.findIndex((a) => a.nomorAyat >= rMin)
        );
        void playFromSurah(playingSurah, loopStartIdx, { cont: true, juzNum: null });
        return;
      }
      void playFromSurah(playingSurah, nextIdx, { cont: true, juzNum: null });
      return;
    }

    if (nextIdx < playingSurah.ayat.length) {
      const nextAyat = playingSurah.ayat[nextIdx];
      if (activeJuzNum !== null && isPastJuzEnd(activeJuzNum, playingSurah.nomor, nextAyat.nomorAyat)) {
        const doneJuz = activeJuzNum;
        stopAudio();
        markJuzCompleted(doneJuz, true);
        onToast(`Alhamdulillah, Juz ${doneJuz} selesai & ditandai khatam`);
        return;
      }
      void playFromSurah(playingSurah, nextIdx, { cont: true, juzNum: activeJuzNum });
      return;
    }

    // End of current surah: check if we should advance to the next surah (Juz mode OR autoAdvanceSurah)
    if (activeJuzNum !== null || settings.autoAdvanceSurah) {
      const nextSurahNum = playingSurah.nomor + 1;
      if (activeJuzNum !== null && isPastJuzEnd(activeJuzNum, nextSurahNum, 1)) {
        const doneJuz = activeJuzNum;
        stopAudio();
        markJuzCompleted(doneJuz, true);
        onToast(`Alhamdulillah, Juz ${doneJuz} selesai & ditandai khatam`);
        return;
      }
      if (nextSurahNum > 114) {
        stopAudio();
        onToast('MasyaAllah, khatam 114 surat selesai diputar');
        return;
      }

      const token = playTokenRef.current;
      setLoadingNextAudio(true);
      try {
        const nextSurahData = await fetchOrGetSurah(nextSurahNum);
        refreshCachedCount();
        if (token !== playTokenRef.current) return;
        setLoadingNextAudio(false);
        if (!nextSurahData || nextSurahData.ayat.length === 0) {
          stopAudio();
          return;
        }
        // Keep Reader UI synced with the advancing Juz / next surah if currently reading the previous surah
        if (readerOpenRef.current && currentSurahRef.current?.nomor === playingSurah.nomor) {
          setVisibleLimit(45);
          setCurrentSurah(nextSurahData);
          setCurrentSurahNum(nextSurahNum);
          setTargetAyat(1);
          setOpenTafsirAyat({});
          setTafsirMap({});
        }
        void playFromSurah(nextSurahData, 0, { cont: true, juzNum: activeJuzNum });
      } catch {
        setLoadingNextAudio(false);
        stopAudio();
        onToast('Gagal memuat surat berikutnya. Periksa koneksi atau unduh audio offline.');
      }
      return;
    }

    stopAudio();
  }, [
    activeJuzNum,
    autoNext,
    loopRangeEnabled,
    loopRangeEnd,
    loopRangeStart,
    markJuzCompleted,
    onToast,
    playFromSurah,
    playingIdx,
    playingSurah,
    refreshCachedCount,
    settings.autoAdvanceSurah,
    settings.playbackRate,
    settings.readTranslation,
    settings.repeatCount,
    settings.translationMaleVoice,
    settings.translationRate,
    stopAudio,
  ]);

  const handlePlayJuz = async (
    juz: JuzEntry,
    openReaderToo = true,
    overridePos?: { surah: number; ayat: number }
  ) => {
    if (!overridePos && activeJuzNum === juz.j && playingSurah) {
      stopAudio();
      return;
    }
    const targetSurahNum = overridePos ? overridePos.surah : juz.s;
    const targetAyatNum = overridePos ? overridePos.ayat : juz.a;

    const token = ++playTokenRef.current;
    setLoadingNextAudio(true);
    try {
      const surahData = await fetchOrGetSurah(targetSurahNum);
      refreshCachedCount();
      if (token !== playTokenRef.current || !surahData) {
        setLoadingNextAudio(false);
        return;
      }
      setLoadingNextAudio(false);
      const startIdx = Math.max(
        0,
        surahData.ayat.findIndex((x) => x.nomorAyat >= targetAyatNum)
      );
      if (openReaderToo) {
        setReaderOpen(true);
        setLoadingSurah(false);
        setSurahError('');
        setVisibleLimit(Math.max(45, startIdx + 25));
        setCurrentSurah(surahData);
        setCurrentSurahNum(targetSurahNum);
        setTargetAyat(surahData.ayat[startIdx]?.nomorAyat || targetAyatNum);
        setOpenTafsirAyat({});
        setTafsirMap({});
      }
      setActiveJuzNum(juz.j);
      void playFromSurah(surahData, startIdx, { cont: true, juzNum: juz.j });
      onToast(
        overridePos
          ? `Melanjutkan Juz ${juz.j} (${surahData.namaLatin} ayat ${targetAyatNum})`
          : `Memutar Juz ${juz.j} (${surahData.namaLatin} ayat ${targetAyatNum})`
      );
    } catch {
      setLoadingNextAudio(false);
      onToast(`Gagal memulai murottal Juz ${juz.j}. Cek koneksi internet.`);
    }
  };

  const handleTogglePause = () => {
    if (!playingSurah) return;
    if (nativeMurottalActiveRef.current) {
      controlNativeMurottal('toggle');
      return;
    }
    if (readingTranslation) {
      playTokenRef.current++;
      stopSpeechSafe();
      setReadingTranslation(false);
      setIsPaused(true);
      if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'paused';
      return;
    }
    const el = audioRef.current;
    if (!el) return;
    if (el.paused) {
      if (el.ended || (el.duration > 0 && el.currentTime >= el.duration - 0.15)) {
        void playFromSurah(playingSurah, playingIdx, { cont: autoNext, juzNum: activeJuzNum });
        return;
      }
      el.play().catch(() => {});
      setIsPaused(false);
      if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'playing';
    } else {
      el.pause();
      setIsPaused(true);
      if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'paused';
    }
  };

  const handleSkipPrevAyat = () => {
    if (!playingSurah) return;
    if (nativeMurottalActiveRef.current) {
      controlNativeMurottal('prev');
      return;
    }
    if (playingIdx <= 0) return;
    void playFromSurah(playingSurah, playingIdx - 1, { cont: true, juzNum: activeJuzNum });
  };

  const handleSkipNextAyat = () => {
    if (!playingSurah) return;
    if (nativeMurottalActiveRef.current) {
      controlNativeMurottal('next');
      return;
    }
    if (loopRangeEnabled && currentSurahRef.current?.nomor === playingSurah.nomor) {
      const rMin = Math.max(1, Math.min(loopRangeStart, loopRangeEnd));
      const rMax = Math.min(playingSurah.jumlahAyat, Math.max(loopRangeStart, loopRangeEnd));
      const nextIdx = playingIdx + 1;
      const nextAyatNum = playingSurah.ayat[nextIdx]?.nomorAyat;
      if (!nextAyatNum || nextAyatNum > rMax) {
        const loopStartIdx = Math.max(
          0,
          playingSurah.ayat.findIndex((a) => a.nomorAyat >= rMin)
        );
        void playFromSurah(playingSurah, loopStartIdx, { cont: true, juzNum: null });
        return;
      }
      void playFromSurah(playingSurah, nextIdx, { cont: true, juzNum: null });
      return;
    }
    if (playingIdx + 1 < playingSurah.ayat.length) {
      const nextAyat = playingSurah.ayat[playingIdx + 1];
      if (activeJuzNum !== null && isPastJuzEnd(activeJuzNum, playingSurah.nomor, nextAyat.nomorAyat)) {
        const doneJuz = activeJuzNum;
        stopAudio();
        markJuzCompleted(doneJuz, true);
        onToast(`Alhamdulillah, Juz ${doneJuz} selesai & ditandai khatam`);
        return;
      }
      void playFromSurah(playingSurah, playingIdx + 1, { cont: true, juzNum: activeJuzNum });
    } else {
      void handleAudioEnded();
    }
  };

  const handleDownloadSurahAudio = async () => {
    if (!currentSurah || audioCaching) return;
    if (!('caches' in window)) {
      onToast('Perangkat tidak mendukung simpan audio offline.');
      return;
    }
    setAudioCaching(true);
    const total = currentSurah.ayat.length;
    let done = 0;
    let failed = 0;
    try {
      const cache = await caches.open('quran-murottal-v1');
      for (let i = 0; i < total; i += 4) {
        const batch = currentSurah.ayat.slice(i, i + 4);
        await Promise.all(
          batch.map(async (ayat) => {
            const url = ayat.audio?.[settings.qari] || ayat.audio?.['05'];
            if (!url) return;
            try {
              const existing = await cache.match(url);
              if (!existing) {
                const resp = await fetch(url);
                if (resp.ok) {
                  await cache.put(url, resp.clone());
                  if (isNativeAndroidApk()) {
                    await cacheNativeMurottalAudioBlob(
                      settings.qari,
                      currentSurah.nomor,
                      ayat.nomorAyat,
                      await resp.blob()
                    );
                  }
                } else {
                  failed++;
                }
              } else if (isNativeAndroidApk()) {
                await cacheNativeMurottalAudioBlob(
                  settings.qari,
                  currentSurah.nomor,
                  ayat.nomorAyat,
                  await existing.blob()
                );
              }
            } catch {
              failed++;
            }
            done++;
          })
        );
        setAudioCacheProgress(`${done}/${total}`);
      }
      onToast(
        failed === 0
          ? `Audio ${currentSurah.namaLatin} (${total} ayat) tersimpan offline`
          : `Tersimpan ${total - failed}/${total} audio (${failed} gagal)`
      );
    } finally {
      setAudioCaching(false);
      setAudioCacheProgress(null);
    }
  };

  const handleDownloadJuzOffline = async (juzNum: number) => {
    if (downloadingJuzNum === juzNum) {
      juzAudioCancelRef.current = true;
      setDownloadingJuzNum(null);
      setAudioCacheProgress(null);
      return;
    }
    if (downloadingJuzNum !== null || !('caches' in window)) {
      if (!('caches' in window)) onToast('Perangkat tidak mendukung simpan audio offline.');
      return;
    }
    juzAudioCancelRef.current = false;
    setDownloadingJuzNum(juzNum);
    const { startS, startA, endS } = getJuzSurahRange(juzNum);
    let savedAudio = 0;
    let failedAudio = 0;

    try {
      const cache = await caches.open('quran-murottal-v1');
      for (let s = startS; s <= endS; s++) {
        if (juzAudioCancelRef.current) break;
        const surahData = await fetchOrGetSurah(s);
        if (!surahData) continue;
        const ayats = surahData.ayat.filter((a) => {
          if (s === startS && a.nomorAyat < startA) return false;
          if (isPastJuzEnd(juzNum, s, a.nomorAyat)) return false;
          return true;
        });
        for (let i = 0; i < ayats.length; i += 4) {
          if (juzAudioCancelRef.current) break;
          const batch = ayats.slice(i, i + 4);
          await Promise.all(
            batch.map(async (ayat) => {
              const url = ayat.audio?.[settings.qari] || ayat.audio?.['05'];
              if (!url) return;
              try {
                const hit = await cache.match(url);
                if (!hit) {
                  const r = await fetch(url);
                  if (r.ok) {
                    await cache.put(url, r.clone());
                    if (isNativeAndroidApk()) {
                      await cacheNativeMurottalAudioBlob(
                        settings.qari,
                        s,
                        ayat.nomorAyat,
                        await r.blob()
                      );
                    }
                    savedAudio++;
                  } else {
                    failedAudio++;
                  }
                } else {
                  if (isNativeAndroidApk()) {
                    await cacheNativeMurottalAudioBlob(
                      settings.qari,
                      s,
                      ayat.nomorAyat,
                      await hit.blob()
                    );
                  }
                  savedAudio++;
                }
              } catch {
                failedAudio++;
              }
            })
          );
          setAudioCacheProgress(`Juz ${juzNum}: QS.${s} (${savedAudio} ayat)`);
        }
      }
      refreshCachedCount();
      if (!juzAudioCancelRef.current) {
        onToast(
          failedAudio === 0
            ? `Teks & audio Juz ${juzNum} (${savedAudio} ayat) siap diputar offline`
            : `Juz ${juzNum}: ${savedAudio} ayat tersimpan, ${failedAudio} gagal`
        );
      }
    } catch {
      onToast(`Gagal mengunduh Juz ${juzNum}. Periksa koneksi internet.`);
    } finally {
      setDownloadingJuzNum(null);
      setAudioCacheProgress(null);
    }
  };

  const fetchTafsirForSurah = async (nomor: number) => {
    setTafsirError(false);
    try {
      let tData = await idbGetTafsir(nomor);
      if (!tData) {
        const res = await fetch(`https://equran.id/api/v2/tafsir/${nomor}`);
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const j = await res.json();
        if (j.code === 200 && j.data) {
          tData = j.data;
          if (tData) await idbPutTafsir(tData);
        }
      }
      if (tData?.tafsir) {
        const mapped: Record<number, string> = {};
        tData.tafsir.forEach((t) => {
          mapped[t.ayat] = t.teks;
        });
        setTafsirMap(mapped);
      } else {
        setTafsirError(true);
      }
    } catch {
      setTafsirError(true);
    }
  };

  const handleToggleTafsir = async (nomor: number, nomorAyat: number) => {
    const isOpen = !!openTafsirAyat[nomorAyat];
    setOpenTafsirAyat((prev) => ({ ...prev, [nomorAyat]: !isOpen }));
    if (isOpen || tafsirMap[nomorAyat]) return;
    await fetchTafsirForSurah(nomor);
  };

  const handleBookmark = (ayatNum: number) => {
    if (!currentSurah) return;
    const next = [
      { nomor: currentSurah.nomor, namaLatin: currentSurah.namaLatin, ayat: ayatNum },
      ...lastRead.filter((x) => x.nomor !== currentSurah.nomor),
    ].slice(0, 4);
    setLastRead(next);
    localStorage.setItem('quranLastRead', JSON.stringify(next));
    onAyahBookmarked();
    onToast(`Ditandai: ${currentSurah.namaLatin} ${currentSurah.nomor}:${ayatNum}`);
  };

  const handleToggleFavorite = (ayatObj: SurahDetail['ayat'][number]) => {
    if (!currentSurah) return;
    const exists = favoriteAyats.some(
      (x) => x.nomor === currentSurah.nomor && x.ayat === ayatObj.nomorAyat
    );
    const next = exists
      ? favoriteAyats.filter(
          (x) => !(x.nomor === currentSurah.nomor && x.ayat === ayatObj.nomorAyat)
        )
      : [
          {
            nomor: currentSurah.nomor,
            namaLatin: currentSurah.namaLatin,
            ayat: ayatObj.nomorAyat,
            snippet: ayatObj.teksIndonesia.slice(0, 72),
            savedAt: Date.now(),
          },
          ...favoriteAyats,
        ].slice(0, 30);
    setFavoriteAyats(next);
    localStorage.setItem('quranFavoriteAyats', JSON.stringify(next));
    onToast(
      exists
        ? `Dihapus dari Favorit: ${currentSurah.namaLatin} ${currentSurah.nomor}:${ayatObj.nomorAyat}`
        : `Disimpan ke Ayat Favorit: ${currentSurah.namaLatin} ${currentSurah.nomor}:${ayatObj.nomorAyat}`
    );
  };

  const handleJumpToAyat = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!currentSurah) return;
    const num = Math.max(1, Math.min(currentSurah.jumlahAyat, Math.floor(Number(jumpAyatInput) || 0)));
    if (!num) return;
    setAyahSearchQuery('');
    setTargetAyat(num);
    const idx = currentSurah.ayat.findIndex((a) => a.nomorAyat >= num);
    if (idx >= 0) {
      setVisibleLimit((prev) => Math.max(prev, idx + 25));
      window.setTimeout(() => {
        document.getElementById(`q-ayah-${num}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 80);
    }
    setJumpAyatInput('');
    onToast(`Melompat ke Ayat ${num}`);
  };

  const handleCopy = async (ayatObj: SurahDetail['ayat'][number]) => {
    if (!currentSurah) return;
    const text = `${ayatObj.teksArab}\n\n${ayatObj.teksLatin}\n"${ayatObj.teksIndonesia}"\n(QS. ${currentSurah.namaLatin} [${currentSurah.nomor}]: ${ayatObj.nomorAyat})`;
    const ok = await copyTextSafe(text);
    onToast(ok ? `Disalin: ${currentSurah.namaLatin} ${currentSurah.nomor}:${ayatObj.nomorAyat}` : 'Gagal menyalin ayat.');
  };

  const handleSaveAyatNote = (surahNum: number, ayatNum: number) => {
    const key = `${surahNum}:${ayatNum}`;
    const trimmed = noteDraft.trim();
    const next = { ...ayatNotes };
    if (trimmed) {
      next[key] = trimmed;
    } else {
      delete next[key];
    }
    setAyatNotes(next);
    saveAyatNotes(next);
    setEditingNoteKey(null);
    setNoteDraft('');
    onToast(trimmed ? `Catatan QS. ${surahNum}:${ayatNum} disimpan` : 'Catatan ayat dihapus');
  };

  const handleDownloadAyahCard = (ayatObj: SurahDetail['ayat'][number]) => {
    if (!currentSurah) return;
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1080;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const grad = ctx.createLinearGradient(0, 0, 1080, 1080);
    grad.addColorStop(0, '#064e3b');
    grad.addColorStop(0.55, '#0f766e');
    grad.addColorStop(1, '#022c22');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1080, 1080);

    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 4;
    ctx.strokeRect(48, 48, 984, 984);

    ctx.fillStyle = '#a7f3d0';
    ctx.font = 'bold 28px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`QS. ${currentSurah.namaLatin} (${currentSurah.nomor}) : Ayat ${ayatObj.nomorAyat}`, 540, 130);

    const wrapLines = (text: string, maxW: number, fontSpec: string, maxLines: number) => {
      ctx.font = fontSpec;
      const words = text.split(/\s+/);
      const lines: string[] = [];
      let cur = '';
      for (const w of words) {
        const test = cur ? `${cur} ${w}` : w;
        if (ctx.measureText(test).width > maxW && cur) {
          lines.push(cur);
          cur = w;
          if (lines.length >= maxLines - 1) break;
        } else {
          cur = test;
        }
      }
      if (cur && lines.length < maxLines) lines.push(cur);
      return lines;
    };

    const arabLines = wrapLines(ayatObj.teksArab, 860, '52px serif', 5);
    let y = 260;
    ctx.fillStyle = '#ffffff';
    ctx.font = '52px serif';
    for (const ln of arabLines) {
      ctx.fillText(ln, 540, y);
      y += 78;
    }

    const artiLines = wrapLines(`"${ayatObj.teksIndonesia}"`, 860, '28px sans-serif', 7);
    y = Math.max(y + 50, 620);
    ctx.fillStyle = '#ecfdf5';
    ctx.font = '28px sans-serif';
    for (const ln of artiLines) {
      ctx.fillText(ln, 540, y);
      y += 42;
    }

    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.font = '22px sans-serif';
    ctx.fillText('Muslim Companion · Pengingat & Panduan Ibadah', 540, 995);

    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ayat-${currentSurah.nomor}-${ayatObj.nomorAyat}.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      onToast(`Kartu QS. ${currentSurah.namaLatin} ${currentSurah.nomor}:${ayatObj.nomorAyat} diunduh`);
    }, 'image/png');
  };

  const handleDownloadAll = async () => {
    if (downloading) {
      downloadCancelledRef.current = true;
      setDownloading(false);
      await refreshCachedCount();
      return;
    }
    const ids = await getCachedSurahIds();
    const missingSurahs: number[] = [];
    for (let n = 1; n <= 114; n++) {
      if (!ids.has(n)) missingSurahs.push(n);
    }
    const missingTafsir: number[] = [];
    if (includeTafsirDownload) {
      for (let n = 1; n <= 114; n++) {
        const hit = await idbGetTafsir(n);
        if (!hit) missingTafsir.push(n);
      }
    }
    if (missingSurahs.length === 0 && missingTafsir.length === 0) {
      onToast(
        includeTafsirDownload
          ? 'Semua 114 surat & tafsir sudah tersimpan offline'
          : 'Semua 114 surat sudah tersimpan offline'
      );
      return;
    }
    downloadCancelledRef.current = false;
    setDownloading(true);
    let processed = 0;
    let failed = 0;
    const totalTasks = missingSurahs.length + missingTafsir.length;

    for (let i = 0; i < missingSurahs.length; i += 3) {
      if (downloadCancelledRef.current) break;
      const batch = missingSurahs.slice(i, i + 3);
      await Promise.all(
        batch.map(async (n) => {
          if (downloadCancelledRef.current) return;
          try {
            const j = await (await fetch(`https://equran.id/api/v2/surat/${n}`)).json();
            if (j.code === 200 && j.data) {
              await idbPutSurah(j.data);
              ids.add(n);
            } else {
              failed++;
            }
          } catch {
            failed++;
          }
          processed++;
        })
      );
      setCachedIds(new Set(ids));
      setDownloadMsg(`Mengunduh teks: ${ids.size}/114 (${processed}/${totalTasks})...`);
    }

    if (includeTafsirDownload && missingTafsir.length > 0 && !downloadCancelledRef.current) {
      for (let i = 0; i < missingTafsir.length; i += 3) {
        if (downloadCancelledRef.current) break;
        const batch = missingTafsir.slice(i, i + 3);
        await Promise.all(
          batch.map(async (n) => {
            if (downloadCancelledRef.current) return;
            try {
              const j = await (await fetch(`https://equran.id/api/v2/tafsir/${n}`)).json();
              if (j.code === 200 && j.data) {
                await idbPutTafsir(j.data);
              } else {
                failed++;
              }
            } catch {
              failed++;
            }
            processed++;
          })
        );
        setDownloadMsg(`Mengunduh tafsir Kemenag (${processed}/${totalTasks})...`);
      }
    }

    setDownloading(false);
    await refreshCachedCount();
    if (failed === 0 && !downloadCancelledRef.current) {
      onToast(
        includeTafsirDownload
          ? "Al-Qur'an 114 surat & Tafsir Kemenag siap offline"
          : "Al-Qur'an 114 surat siap dibaca offline"
      );
    }
  };

  const filteredSurahs = useMemo(() => {
    const rawQ = debouncedSearchQuery.trim().toLowerCase();
    const normQ = normalizeSearchStr(rawQ);
    if (!rawQ) return surahList;
    return surahList.filter(
      (s) =>
        s.namaLatin.toLowerCase().includes(rawQ) ||
        normalizeSearchStr(s.namaLatin).includes(normQ) ||
        s.arti.toLowerCase().includes(rawQ) ||
        String(s.nomor) === rawQ
    );
  }, [debouncedSearchQuery, surahList]);

  const filteredJuz = useMemo(() => {
    const rawQ = debouncedSearchQuery.trim().toLowerCase();
    const normQ = normalizeSearchStr(rawQ);
    if (!rawQ) return JUZ_STARTS;
    return JUZ_STARTS.filter(
      (j) =>
        `juz ${j.j}`.includes(rawQ) ||
        String(j.j) === rawQ ||
        j.t.toLowerCase().includes(rawQ) ||
        normalizeSearchStr(j.t).includes(normQ)
    );
  }, [debouncedSearchQuery]);

  const visibleAyats = useMemo(() => {
    if (!currentSurah) return [];
    const q = debouncedAyahSearchQuery.trim().toLowerCase();
    return currentSurah.ayat
      .map((item, origIdx) => ({ item, origIdx }))
      .filter(({ item }) => {
        if (!q) return true;
        return (
          String(item.nomorAyat) === q ||
          item.teksIndonesia.toLowerCase().includes(q) ||
          item.teksLatin.toLowerCase().includes(q)
        );
      });
  }, [debouncedAyahSearchQuery, currentSurah]);

  const renderedAyats = useMemo(() => {
    if (debouncedAyahSearchQuery.trim()) return visibleAyats;
    return visibleAyats.slice(0, visibleLimit);
  }, [debouncedAyahSearchQuery, visibleAyats, visibleLimit]);

  const hasMoreAyats =
    !debouncedAyahSearchQuery.trim() && renderedAyats.length < visibleAyats.length;

  useEffect(() => {
    if (!readerOpen || !hasMoreAyats) return;
    const node = loadMoreSentinelRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisibleLimit((prev) => prev + 45);
        }
      },
      { rootMargin: '320px 0px' }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasMoreAyats, readerOpen, currentSurah?.nomor]);

  const targetPct = Math.min(100, Math.round((quranReadToday / dailyTarget) * 100));
  const khatamPct = Math.round((completedJuz.length / 30) * 100);
  const resumeJuzEntry =
    lastJuzNum !== null ? JUZ_STARTS.find((x) => x.j === lastJuzNum) || null : null;
  const resumeJuzPos = lastJuzNum !== null ? juzProgress[lastJuzNum] : undefined;
  const currentPlayingAyatNum =
    playingSurah && playingIdx >= 0 ? playingSurah.ayat[playingIdx]?.nomorAyat : null;

  return (
    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4 shadow-xs">
      {/* Persistent audio element (remains mounted when toggling list <-> reader) */}
      <audio
        ref={audioRef}
        preload="none"
        onEnded={() => void handleAudioEnded()}
        onError={() => {
          if (playingIdx !== -1) stopAudio();
        }}
      />

      {/* Active Juz / Murottal Docked Controller (shown when browsing list during playback) */}
      {!readerOpen && playingSurah && playingIdx !== -1 && (
        <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-800 p-3 flex flex-wrap items-center justify-between gap-2.5">
          <button
            type="button"
            onClick={() => openSurah(playingSurah.nomor, currentPlayingAyatNum || 1, true)}
            className="text-left min-w-0 flex-1"
          >
            <div className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
              {activeJuzNum ? `Memutar Juz ${activeJuzNum}` : 'Sedang Memutar Murottal'}
              {readingTranslation ? ' · Membacakan arti...' : ''}
              {loadingNextAudio ? ' · Memuat surat...' : ''}
              {sleepMinutesLeft !== null ? ` · Timer ${sleepMinutesLeft}m` : ''}
            </div>
            <div className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
              QS. {playingSurah.namaLatin} : Ayat {currentPlayingAyatNum}/{playingSurah.jumlahAyat}
            </div>
          </button>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleSkipPrevAyat}
              aria-label="Ayat sebelumnya"
              className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-800 text-slate-700 dark:text-slate-200"
            >
              <SkipBack className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleTogglePause}
              aria-label={isPaused ? 'Lanjutkan murottal' : 'Jeda murottal'}
              className="min-h-[38px] px-3 rounded-lg bg-emerald-600 text-white text-xs font-semibold flex items-center gap-1"
            >
              {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
              <span>{isPaused ? 'Lanjut' : 'Jeda'}</span>
            </button>
            <button
              type="button"
              onClick={handleSkipNextAyat}
              aria-label="Ayat berikutnya"
              className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-800 text-slate-700 dark:text-slate-200"
            >
              <SkipForward className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={stopAudio}
              aria-label="Hentikan murottal"
              className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg bg-rose-600 text-white"
            >
              <Square className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {readerOpen ? (
        <div className="xl:grid xl:grid-cols-[248px_minmax(0,1fr)] xl:gap-5 xl:items-start">
          <aside
            aria-label="Daftar cepat surat"
            className="hidden xl:flex flex-col sticky top-16 max-h-[calc(100vh-5.5rem)] rounded-2xl surface-subtle border border-slate-200/70 dark:border-slate-800 overflow-hidden"
          >
            <div className="px-3.5 py-2.5 border-b border-slate-200/70 dark:border-slate-800 flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-100">Daftar Surat</span>
              <span className="text-[10px] font-semibold tabular-nums text-slate-500 dark:text-slate-400">
                {surahList.length} Surat
              </span>
            </div>
            <div className="overflow-y-auto p-1.5 space-y-0.5 no-scrollbar">
              {surahList.map((s) => {
                const isCurrent = s.nomor === currentSurahNum;
                return (
                  <button
                    key={s.nomor}
                    type="button"
                    onClick={() => openSurah(s.nomor, 1)}
                    className={`w-full text-left px-2.5 py-2 rounded-xl flex items-center justify-between gap-2 transition-colors ${
                      isCurrent
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'hover:bg-slate-200/60 dark:hover:bg-slate-800/70 text-slate-800 dark:text-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`text-[10px] font-bold tabular-nums w-6 text-center shrink-0 ${
                          isCurrent ? 'text-white/90' : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {s.nomor}
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold truncate">{s.namaLatin}</div>
                        <div
                          className={`text-[10px] truncate ${
                            isCurrent ? 'text-white/80' : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {s.arti}
                        </div>
                      </div>
                    </div>
                    <span
                      className={`arab-font text-sm shrink-0 ${
                        isCurrent ? 'text-white' : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {s.nama}
                    </span>
                  </button>
                );
              })}
            </div>
          </aside>
        <div className="space-y-4 min-w-0">
          {/* Sticky Reader Toolbar */}
          <div className="sticky top-2 z-20 rounded-xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200 dark:border-slate-800 p-2.5 sm:p-3 space-y-2.5 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setReaderOpen(false)}
                className="min-h-[40px] px-2.5 sm:px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-semibold flex items-center gap-1.5 shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Daftar</span>
              </button>
              <div className="text-center min-w-0 flex-1">
                <strong className="block text-sm font-bold text-emerald-700 dark:text-emerald-400 truncate">
                  {currentSurah ? `${currentSurah.nomor}. ${currentSurah.namaLatin}` : "Al-Qur'an"}
                </strong>
                {activeJuzNum && playingSurah ? (
                  <span className="block text-[11px] font-semibold text-amber-600 dark:text-amber-400 tabular-nums truncate">
                    Juz {activeJuzNum} · {playingSurah.namaLatin}:{currentPlayingAyatNum || 1}
                    {readingTranslation ? ' · Membacakan arti...' : loadingNextAudio ? ' (memuat...)' : ''}
                  </span>
                ) : (
                  <span className="block text-[10px] text-slate-500 dark:text-slate-400 truncate">
                    {readingTranslation
                      ? 'Membacakan terjemahan Indonesia...'
                      : QARI_NAMES[settings.qari] || 'Misyari Rasyid'}
                    {ayahSearchQuery.trim() ? ` · Filter: "${ayahSearchQuery.trim()}"` : ''}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  aria-expanded={readerSettingsOpen}
                  aria-label="Atur Tampilan, Qari & Cari Ayat"
                  title="Atur Tampilan, Qari & Cari Ayat"
                  onClick={() => setReaderSettingsOpen((v) => !v)}
                  className={`min-h-[40px] px-2.5 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                    readerSettingsOpen || ayahSearchQuery.trim()
                      ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-400 text-emerald-700 dark:text-emerald-300'
                      : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Atur</span>
                </button>
                {playingIdx !== -1 ? (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={handleTogglePause}
                      aria-label={isPaused ? 'Lanjut' : 'Jeda'}
                      className="min-h-[40px] px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1 tabular-nums"
                    >
                      {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                      <span>
                        {playingSurah
                          ? `${playingIdx + 1}/${playingSurah.jumlahAyat}`
                          : 'Jeda'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={stopAudio}
                      aria-label="Stop"
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-rose-600 hover:bg-rose-700 text-white"
                    >
                      <Square className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      if (!currentSurah) return;
                      setActiveJuzNum(null);
                      const idx =
                        targetAyat > 1
                          ? Math.max(
                              0,
                              currentSurah.ayat.findIndex((x) => x.nomorAyat >= targetAyat)
                            )
                          : 0;
                      void playFromSurah(currentSurah, idx, { cont: true, juzNum: null });
                    }}
                    className="min-h-[40px] px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>Murottal</span>
                  </button>
                )}
              </div>
            </div>
          </div>

            {readerSettingsOpen && (
              <>
                <div
                  className="fixed inset-0 z-40 bg-slate-950/45 backdrop-blur-xs sm:hidden"
                  onClick={() => setReaderSettingsOpen(false)}
                  aria-hidden="true"
                />
                <div className="fixed inset-x-0 bottom-0 z-50 max-h-[78vh] overflow-y-auto rounded-t-3xl bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-700 shadow-2xl p-4 pb-8 space-y-3 sm:static sm:z-auto sm:max-h-none sm:overflow-visible sm:rounded-xl sm:border sm:border-slate-200 sm:dark:border-slate-800 sm:shadow-xs sm:p-3 sm:space-y-2.5">
                  <div className="flex items-center justify-between sm:hidden pb-1">
                    <div className="flex items-center gap-2">
                      <span className="w-8 h-1 rounded-full bg-slate-300 dark:bg-slate-700" aria-hidden="true" />
                      <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
                        Tampilan, Tajwid &amp; Audio
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setReaderSettingsOpen(false)}
                      aria-label="Tutup pengaturan bacaan"
                      className="min-h-[34px] min-w-[34px] rounded-xl flex items-center justify-center bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <select
                    value={settings.qari}
                    onChange={(e) => {
                      const q = e.target.value;
                      updateSettings({ qari: q });
                      if (playingIdx !== -1 && playingSurah) {
                        void playFromSurah(playingSurah, playingIdx, {
                          cont: autoNext,
                          juzNum: activeJuzNum,
                          qariOverride: q,
                        });
                      }
                    }}
                    className="min-h-[36px] px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
                  >
                    <option value="05">Qari: Misyari Rasyid</option>
                    <option value="03">Qari: Abd. As-Sudais</option>
                    <option value="01">Qari: Al-Juhany</option>
                    <option value="02">Qari: Al-Qasim</option>
                    <option value="04">Qari: Ad-Dossari</option>
                    <option value="06">Qari: Yasser Al-Dosari</option>
                  </select>

                  <select
                    value={String(settings.playbackRate)}
                    onChange={(e) => updateSettings({ playbackRate: Number(e.target.value) })}
                    aria-label="Kecepatan murottal"
                    className="min-h-[36px] px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 tabular-nums"
                  >
                    <option value="0.85">0.85x</option>
                    <option value="1">1.0x</option>
                    <option value="1.15">1.15x</option>
                    <option value="1.25">1.25x</option>
                  </select>

                  <select
                    value={sleepMinutesLeft === null ? '0' : String(sleepMinutesLeft)}
                    onChange={(e) => {
                      const mins = Number(e.target.value);
                      setSleepMinutesLeft(mins > 0 ? mins : null);
                      onToast(mins > 0 ? `Timer tidur murottal disetel ${mins} menit` : 'Timer tidur dimatikan');
                    }}
                    aria-label="Timer tidur murottal"
                    className="min-h-[36px] px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200"
                  >
                    <option value="0">Timer: Off</option>
                    <option value="15">15 mnt</option>
                    <option value="30">30 mnt</option>
                    <option value="60">60 mnt</option>
                  </select>

                  <button
                    type="button"
                    onClick={() =>
                      updateSettings({ fontSize: Math.max(1.15, Number((settings.fontSize - 0.12).toFixed(2))) })
                    }
                    className="min-h-[36px] px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-200"
                  >
                    A−
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateSettings({ fontSize: Math.min(2.4, Number((settings.fontSize + 0.12).toFixed(2))) })
                    }
                    className="min-h-[36px] px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-200"
                  >
                    A+
                  </button>
                  <select
                    aria-label="Pilih font Arab"
                    value={settings.arabFont}
                    onChange={(e) => {
                      const val = e.target.value === 'scheherazade' ? 'scheherazade' : 'amiri';
                      updateSettings({ arabFont: val });
                      onToast(val === 'scheherazade' ? 'Font Arab: Scheherazade New' : 'Font Arab: Amiri');
                    }}
                    className="min-h-[36px] px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200"
                  >
                    <option value="amiri">Font: Amiri</option>
                    <option value="scheherazade">Font: Scheherazade</option>
                  </select>
                  <select
                    aria-label="Jarak baris Arab"
                    value={settings.arabSpacing}
                    onChange={(e) => {
                      const val =
                        e.target.value === 'relaxed' || e.target.value === 'loose'
                          ? e.target.value
                          : 'normal';
                      updateSettings({ arabSpacing: val });
                    }}
                    className="min-h-[36px] px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200"
                  >
                    <option value="normal">Spasi: Normal</option>
                    <option value="relaxed">Spasi: Lega</option>
                    <option value="loose">Spasi: Sangat Lega</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      const next = !settings.showTajwid;
                      updateSettings({ showTajwid: next });
                      onToast(next ? 'Penanda warna Tajwid dasar diaktifkan' : 'Penanda warna Tajwid dimatikan');
                    }}
                    aria-pressed={settings.showTajwid}
                    className={`min-h-[36px] px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                      settings.showTajwid
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    Tajwid
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const next = !settings.autoAdvanceSurah;
                      updateSettings({ autoAdvanceSurah: next });
                      onToast(
                        next
                          ? 'Auto-lanjut ke surat berikutnya diaktifkan'
                          : 'Berhenti setelah surat selesai'
                      );
                    }}
                    className={`min-h-[36px] px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1 ${
                      settings.autoAdvanceSurah
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <SkipForward className="w-3 h-3" />
                    <span>Lanjut Surat</span>
                  </button>
                  <select
                    aria-label="Ulangi bacaan ayat"
                    value={String(settings.repeatCount)}
                    onChange={(e) => {
                      const val = Number(e.target.value) as 1 | 3 | 5 | 10 | 0;
                      updateSettings({ repeatCount: val, repeatAyah: val !== 1 });
                      onToast(
                        val === 1
                          ? 'Pengulangan ayat dimatikan'
                          : val === 0
                            ? 'Ulang ayat terus-menerus (∞) aktif'
                            : `Ulang tiap ayat ${val}x aktif`
                      );
                    }}
                    className={`min-h-[36px] px-2.5 py-1 rounded-lg border text-xs font-semibold flex items-center gap-1 ${
                      settings.repeatCount !== 1
                        ? 'bg-emerald-600 border-emerald-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <option value="1">Ulang: 1x (Normal)</option>
                    <option value="3">Ulang: 3x / ayat</option>
                    <option value="5">Ulang: 5x / ayat</option>
                    <option value="10">Ulang: 10x / ayat</option>
                    <option value="0">Ulang: ∞ (Terus)</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => updateSettings({ showLatin: !settings.showLatin })}
                    className={`min-h-[36px] px-2.5 py-1 rounded-lg text-xs font-semibold ${
                      settings.showLatin
                        ? 'bg-slate-800 text-white dark:bg-slate-700'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    Latin
                  </button>
                  <button
                    type="button"
                    onClick={() => updateSettings({ showArti: !settings.showArti })}
                    className={`min-h-[36px] px-2.5 py-1 rounded-lg text-xs font-semibold ${
                      settings.showArti
                        ? 'bg-slate-800 text-white dark:bg-slate-700'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    Arti
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const next = !settings.readTranslation;
                      updateSettings({ readTranslation: next });
                      if (next && nativeMurottalActiveRef.current && playingSurah && playingIdx >= 0) {
                        nativeMurottalActiveRef.current = false;
                        controlNativeMurottal('stop');
                        void playFromSurah(playingSurah, playingIdx, {
                          cont: true,
                          juzNum: activeJuzNum,
                          readTranslationOverride: true,
                        });
                      }
                      onToast(
                        next
                          ? 'Murottal + Baca Arti aktif — terjemahan dibacakan setelah tiap ayat'
                          : 'Baca arti setelah murottal dimatikan'
                      );
                    }}
                    title="Bacakan arti Indonesia dengan suara setelah tiap ayat selesai diputar"
                    className={`min-h-[36px] px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1 ${
                      settings.readTranslation
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <Volume2 className="w-3 h-3" />
                    <span>Baca Arti</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const next = !hafalanMode;
                      setHafalanMode(next);
                      setPeekedAyats({});
                      onToast(next ? 'Mode Hafalan aktif — ketuk ayat untuk mengintip' : 'Mode Hafalan dimatikan');
                    }}
                    className={`min-h-[36px] px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1 ${
                      hafalanMode
                        ? 'bg-amber-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <Eye className="w-3 h-3" />
                    <span>Hafalan</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const next = !keepAwake;
                      setKeepAwake(next);
                      onToast(next ? 'Layar dijaga tetap menyala saat membaca' : 'Penjaga layar dimatikan');
                    }}
                    className={`min-h-[36px] px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1 ${
                      keepAwake
                        ? 'bg-sky-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <Sun className="w-3 h-3" />
                    <span>Tetap Nyala</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const next = !settings.focusMode;
                      updateSettings({ focusMode: next });
                      onToast(next ? 'Mode Fokus Mushaf aktif' : 'Tombol aksi ayat ditampilkan');
                    }}
                    className={`min-h-[36px] px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1 ${
                      settings.focusMode
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <EyeOff className="w-3 h-3" />
                    <span>Mode Fokus</span>
                  </button>
                  {currentSurah && (
                    <button
                      type="button"
                      onClick={handleDownloadSurahAudio}
                      disabled={audioCaching}
                      title="Unduh murottal surat ini agar bisa diputar offline"
                      className="min-h-[36px] px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center gap-1"
                    >
                      <Volume2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      <span className="tabular-nums">
                        {audioCacheProgress ? audioCacheProgress : 'Audio Offline'}
                      </span>
                    </button>
                  )}
                </div>

                {settings.readTranslation && (
                  <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60">
                    <div className="flex flex-wrap items-center gap-1.5 text-xs">
                      <span className="font-semibold text-emerald-800 dark:text-emerald-300 mr-1">
                        Setelan Baca Arti:
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          const nextMale = !(settings.translationMaleVoice ?? true);
                          updateSettings({ translationMaleVoice: nextMale });
                          onToast(
                            nextMale
                              ? 'Prioritas suara laki-laki aktif untuk Baca Arti'
                              : 'Menggunakan suara bawaan perangkat'
                          );
                        }}
                        className={`min-h-[34px] px-2.5 py-1 rounded-lg font-semibold ${
                          (settings.translationMaleVoice ?? true)
                            ? 'bg-emerald-600 text-white'
                            : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        {(settings.translationMaleVoice ?? true) ? 'Suara: Laki-laki' : 'Suara: Bawaan HP'}
                      </button>
                      <select
                        value={String(settings.translationRate || 0.86)}
                        onChange={(e) => updateSettings({ translationRate: Number(e.target.value) })}
                        aria-label="Tempo baca arti"
                        className="min-h-[34px] px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200"
                      >
                        <option value="0.8">Tempo: 0.80x (Sangat Jelas)</option>
                        <option value="0.86">Tempo: 0.86x (Pelan &amp; Jelas)</option>
                        <option value="0.94">Tempo: 0.94x (Sedang)</option>
                      </select>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        stopSpeechSafe();
                        const sample =
                          currentSurah?.ayat?.[0]?.teksIndonesia ||
                          'Dengan nama Allah Yang Maha Pengasih, Maha Penyayang. Segala puji bagi Allah, Tuhan seluruh alam.';
                        const token = ++playTokenRef.current;
                        void speakTranslationAsync(
                          sample,
                          'id-ID',
                          () => token !== playTokenRef.current,
                          settings.translationRate || 0.86,
                          settings.translationMaleVoice ?? true
                        );
                      }}
                      className="min-h-[34px] px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300 text-xs font-semibold flex items-center gap-1"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>Tes Suara</span>
                    </button>
                  </div>
                )}

                {currentSurah && (
                  <div className="space-y-2">
                    <div className="flex flex-col sm:flex-row gap-2">
                      <div className="relative flex-1">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={ayahSearchQuery}
                          onChange={(e) => setAyahSearchQuery(e.target.value)}
                          placeholder="Cari nomor ayat atau kata terjemahan dalam surat ini..."
                          className="w-full min-h-[38px] pl-8 pr-3 py-1 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
                        />
                      </div>
                      <form onSubmit={handleJumpToAyat} className="flex items-center gap-1.5 shrink-0">
                        <input
                          type="number"
                          min={1}
                          max={currentSurah.jumlahAyat}
                          value={jumpAyatInput}
                          onChange={(e) => setJumpAyatInput(e.target.value)}
                          placeholder={`Ayat 1-${currentSurah.jumlahAyat}`}
                          aria-label="Lompat ke nomor ayat"
                          className="w-28 min-h-[38px] px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs tabular-nums text-slate-900 dark:text-slate-100"
                        />
                        <button
                          type="submit"
                          className="min-h-[38px] px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                        >
                          Lompat
                        </button>
                      </form>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1">
                          <Repeat className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                          <span>Muraja&apos;ah Blok Ayat:</span>
                        </span>
                        <label className="flex items-center gap-1">
                          <span className="text-[11px] text-slate-500 dark:text-slate-400">Dari</span>
                          <input
                            type="number"
                            min={1}
                            max={currentSurah.jumlahAyat}
                            value={loopRangeStart}
                            onChange={(e) =>
                              setLoopRangeStart(
                                Math.max(1, Math.min(currentSurah.jumlahAyat, Number(e.target.value) || 1))
                              )
                            }
                            aria-label="Ayat awal murajaah"
                            className="w-16 min-h-[32px] px-2 py-0.5 rounded bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs tabular-nums"
                          />
                        </label>
                        <label className="flex items-center gap-1">
                          <span className="text-[11px] text-slate-500 dark:text-slate-400">Sampai</span>
                          <input
                            type="number"
                            min={1}
                            max={currentSurah.jumlahAyat}
                            value={loopRangeEnd}
                            onChange={(e) =>
                              setLoopRangeEnd(
                                Math.max(1, Math.min(currentSurah.jumlahAyat, Number(e.target.value) || 1))
                              )
                            }
                            aria-label="Ayat akhir murajaah"
                            className="w-16 min-h-[32px] px-2 py-0.5 rounded bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs tabular-nums"
                          />
                        </label>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          if (loopRangeEnabled) {
                            setLoopRangeEnabled(false);
                            onToast('Loop rentang ayat Muraja’ah dimatikan');
                            return;
                          }
                          const rMin = Math.max(1, Math.min(loopRangeStart, loopRangeEnd));
                          const rMax = Math.min(
                            currentSurah.jumlahAyat,
                            Math.max(loopRangeStart, loopRangeEnd)
                          );
                          setLoopRangeStart(rMin);
                          setLoopRangeEnd(rMax);
                          setLoopRangeEnabled(true);
                          setActiveJuzNum(null);
                          const idx = Math.max(
                            0,
                            currentSurah.ayat.findIndex((a) => a.nomorAyat >= rMin)
                          );
                          void playFromSurah(currentSurah, idx, { cont: true, juzNum: null });
                          onToast(`Memutar ulang QS. ${currentSurah.namaLatin} ayat ${rMin}–${rMax}`);
                        }}
                        className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 ${
                          loopRangeEnabled
                            ? 'bg-emerald-600 text-white'
                            : 'bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300'
                        }`}
                      >
                        <Repeat className="w-3.5 h-3.5" />
                        <span>{loopRangeEnabled ? `Aktif (${Math.min(loopRangeStart, loopRangeEnd)}–${Math.max(loopRangeStart, loopRangeEnd)}) · Matikan` : 'Putar & Ulang Blok'}</span>
                      </button>
                    </div>
                  </div>
                )}
                </div>
              </>
            )}

          {loadingSurah ? (
            <AyatListSkeleton count={4} />
          ) : surahError ? (
            <div className="py-8 text-center space-y-3">
              <div className="text-sm text-rose-600 dark:text-rose-400">{surahError}</div>
              <button
                type="button"
                onClick={() => openSurah(currentSurahNum, targetAyat)}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
              >
                Coba Lagi
              </button>
            </div>
          ) : (
            currentSurah && (
              <div className="space-y-4">
                <div className="mushaf-header text-center p-5 rounded-2xl bg-emerald-50/75 dark:bg-emerald-950/30">
                  <div className="arab-font text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100">
                    {currentSurah.nama}
                  </div>
                  <div className="text-base font-bold text-emerald-700 dark:text-emerald-400 mt-1">
                    {currentSurah.nomor}. {currentSurah.namaLatin} ({currentSurah.arti})
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                    {currentSurah.tempatTurun} · {currentSurah.jumlahAyat} Ayat
                  </div>
                </div>

                {currentSurah.nomor !== 1 && currentSurah.nomor !== 9 && !ayahSearchQuery.trim() && (
                  <div className="arab-font text-2xl text-center py-2 text-slate-900 dark:text-slate-100" dir="rtl">
                    بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ
                  </div>
                )}

                <div className="space-y-3">
                  {visibleAyats.length === 0 ? (
                    <div className="py-8 text-center text-xs text-slate-500">
                      Tidak ada ayat yang cocok dengan pencarian &quot;{debouncedAyahSearchQuery}&quot;.
                    </div>
                  ) : (
                    renderedAyats.map(({ item: a, origIdx }) => {
                      const isPlaying =
                        playingSurah?.nomor === currentSurah.nomor && playingIdx === origIdx;
                      const isHighlighted = a.nomorAyat === targetAyat && targetAyat > 1;
                      const isFav = favoriteAyats.some(
                        (f) => f.nomor === currentSurah.nomor && f.ayat === a.nomorAyat
                      );
                      const noteKey = `${currentSurah.nomor}:${a.nomorAyat}`;
                      const savedNote = ayatNotes[noteKey] || '';
                      const isEditingNote = editingNoteKey === noteKey;
                      const isBlurred = hafalanMode && !peekedAyats[noteKey];
                      return (
                        <div
                          key={a.nomorAyat}
                          id={`q-ayah-${a.nomorAyat}`}
                          className={`[content-visibility:auto] contain-intrinsic-size-[auto_210px] p-4 rounded-xl border space-y-3 transition-colors ${
                            isPlaying
                              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500'
                              : isHighlighted
                                ? 'bg-amber-50/70 dark:bg-amber-950/20 border-amber-400'
                                : 'bg-slate-50/70 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                              QS. {currentSurah.nomor}:{a.nomorAyat}
                            </span>
                            {!settings.focusMode && (
                              <div className="flex flex-wrap items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (isPlaying) {
                                      stopAudio();
                                    } else {
                                      setActiveJuzNum(null);
                                      void playFromSurah(currentSurah, origIdx, { cont: true, juzNum: null });
                                    }
                                  }}
                                  className={`min-h-[34px] px-2.5 py-1 rounded-lg border text-xs font-medium flex items-center gap-1 ${
                                    isPlaying
                                      ? 'bg-emerald-600 border-emerald-600 text-white'
                                      : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                                  }`}
                                >
                                  {isPlaying ? <Square className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                                  {isPlaying ? 'Stop' : 'Putar'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleToggleTafsir(currentSurah.nomor, a.nomorAyat)}
                                  className={`min-h-[34px] px-2.5 py-1 rounded-lg border text-xs font-medium flex items-center gap-1 ${
                                    openTafsirAyat[a.nomorAyat]
                                      ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500 text-emerald-700 dark:text-emerald-300'
                                      : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                                  }`}
                                >
                                  <BookOpen className="w-3 h-3" />
                                  Tafsir
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (isEditingNote) {
                                      setEditingNoteKey(null);
                                    } else {
                                      setEditingNoteKey(noteKey);
                                      setNoteDraft(savedNote);
                                    }
                                  }}
                                  className={`min-h-[34px] px-2.5 py-1 rounded-lg border text-xs font-medium flex items-center gap-1 ${
                                    savedNote || isEditingNote
                                      ? 'bg-sky-50 dark:bg-sky-950/50 border-sky-400 text-sky-700 dark:text-sky-300'
                                      : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                                  }`}
                                >
                                  <NotebookPen className="w-3 h-3" />
                                  <span className="hidden sm:inline">Catatan</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleCopy(a)}
                                  className="min-h-[34px] px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 flex items-center gap-1"
                                >
                                  <Copy className="w-3 h-3" />
                                  Salin
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDownloadAyahCard(a)}
                                  title="Simpan kartu gambar ayat (PNG)"
                                  className="min-h-[34px] px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 flex items-center gap-1"
                                >
                                  <ImageDown className="w-3 h-3" />
                                  <span className="hidden sm:inline">Kartu</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleBookmark(a.nomorAyat)}
                                  className="min-h-[34px] px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 flex items-center gap-1"
                                >
                                  <Bookmark className="w-3 h-3" />
                                  Tandai
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleToggleFavorite(a)}
                                  aria-label={isFav ? 'Hapus dari ayat favorit' : 'Simpan ke ayat favorit'}
                                  className={`min-h-[34px] px-2.5 py-1 rounded-lg border text-xs font-medium flex items-center gap-1 ${
                                    isFav
                                      ? 'bg-amber-50 dark:bg-amber-950/60 border-amber-400 text-amber-700 dark:text-amber-300'
                                      : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                                  }`}
                                >
                                  <Star className={`w-3 h-3 ${isFav ? 'fill-amber-500 text-amber-500' : ''}`} />
                                  <span className="hidden sm:inline">{isFav ? 'Favorit' : 'Simpan'}</span>
                                </button>
                              </div>
                            )}
                          </div>

                          <div
                            onClick={() => {
                              if (hafalanMode) {
                                setPeekedAyats((prev) => ({ ...prev, [noteKey]: !prev[noteKey] }));
                              }
                            }}
                            title={hafalanMode ? 'Ketuk untuk intip / sembunyikan ayat hafalan' : undefined}
                            className={`space-y-2.5 transition-all ${
                              hafalanMode ? 'cursor-pointer select-none' : ''
                            } ${isBlurred ? 'blur-sm opacity-45 hover:opacity-70' : ''}`}
                          >
                            <div
                              className="arab-font text-right text-slate-900 dark:text-slate-100"
                              dir="rtl"
                              style={{ fontSize: `${settings.fontSize}rem`, lineHeight: 'var(--arab-line-height, 2.25)' }}
                            >
                              {settings.showTajwid
                                ? tokenizeTajwid(a.teksArab).map((seg, sIdx) =>
                                    seg.rule ? (
                                      <span key={sIdx} className={TAJWID_CLASS_MAP[seg.rule]}>
                                        {seg.text}
                                      </span>
                                    ) : (
                                      <React.Fragment key={sIdx}>{seg.text}</React.Fragment>
                                    )
                                  )
                                : a.teksArab}{' '}
                              <span className="ayah-medallion whitespace-nowrap tabular-nums">
                                ﴿{toArabicNum(a.nomorAyat)}﴾
                              </span>
                            </div>
                            {settings.showTajwid && origIdx === 0 && (
                              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                                <span className="text-emerald-600 dark:text-emerald-400">● Ghunnah</span>
                                <span className="text-sky-600 dark:text-sky-400">● Qalqalah</span>
                                <span className="text-rose-600 dark:text-rose-400">● Mad</span>
                                <span className="text-amber-600 dark:text-amber-400">● Ikhfa</span>
                              </div>
                            )}

                            {settings.showLatin && (
                              <div className="text-sm italic text-emerald-700 dark:text-emerald-400 leading-relaxed">
                                {a.teksLatin}
                              </div>
                            )}

                            {settings.showArti && (
                              <div className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                                {a.teksIndonesia}
                              </div>
                            )}
                          </div>

                          {savedNote && !isEditingNote && (
                            <div className="p-2.5 rounded-lg bg-sky-50/80 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800/60 text-xs text-sky-900 dark:text-sky-200">
                              <strong className="font-semibold">Tadabbur: </strong>
                              {savedNote}
                            </div>
                          )}

                          {isEditingNote && (
                            <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-sky-300 dark:border-sky-800 space-y-2">
                              <textarea
                                rows={2}
                                value={noteDraft}
                                onChange={(e) => setNoteDraft(e.target.value)}
                                placeholder="Tulis catatan tadabbur / pengingat pribadi untuk ayat ini..."
                                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
                              />
                              <div className="flex justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setEditingNoteKey(null)}
                                  className="min-h-[32px] px-3 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300"
                                >
                                  Batal
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleSaveAyatNote(currentSurah.nomor, a.nomorAyat)}
                                  className="min-h-[32px] px-3 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
                                >
                                  Simpan Catatan
                                </button>
                              </div>
                            </div>
                          )}

                          {openTafsirAyat[a.nomorAyat] && (
                            <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs leading-relaxed text-slate-600 dark:text-slate-300 whitespace-pre-line">
                              {tafsirMap[a.nomorAyat] ? (
                                `Tafsir Kemenag RI (${currentSurah.nomor}:${a.nomorAyat}):\n${tafsirMap[a.nomorAyat]}`
                              ) : tafsirError ? (
                                <div className="flex flex-wrap items-center justify-between gap-2 text-rose-600 dark:text-rose-400">
                                  <span>Gagal memuat tafsir. Periksa koneksi internet Anda.</span>
                                  <button
                                    type="button"
                                    onClick={() => fetchTafsirForSurah(currentSurah.nomor)}
                                    className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-semibold"
                                  >
                                    Coba Lagi
                                  </button>
                                </div>
                              ) : (
                                'Memuat tafsir Kemenag RI...'
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>

                {hasMoreAyats && (
                  <div ref={loadMoreSentinelRef} className="pt-1 flex justify-center">
                    <button
                      type="button"
                      onClick={() => setVisibleLimit((prev) => prev + 45)}
                      className="min-h-[42px] px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5"
                    >
                      <ChevronDown className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      <span className="tabular-nums">
                        Tampilkan 45 Ayat Berikutnya (sisa {visibleAyats.length - renderedAyats.length})
                      </span>
                    </button>
                  </div>
                )}

                <div className="flex gap-3 pt-2">
                  {currentSurah.suratSebelumnya && (
                    <button
                      type="button"
                      onClick={() => openSurah((currentSurah.suratSebelumnya as { nomor: number }).nomor, 1)}
                      className="flex-1 min-h-[44px] px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-semibold"
                    >
                      ❮ {(currentSurah.suratSebelumnya as { namaLatin: string }).namaLatin}
                    </button>
                  )}
                  {currentSurah.suratSelanjutnya && (
                    <button
                      type="button"
                      onClick={() => openSurah((currentSurah.suratSelanjutnya as { nomor: number }).nomor, 1)}
                      className="flex-1 min-h-[44px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                    >
                      {(currentSurah.suratSelanjutnya as { namaLatin: string }).namaLatin} ❯
                    </button>
                  )}
                </div>
              </div>
            )
          )}
        </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Al-Qur&apos;an (Kemenag RI)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {audioCacheProgress ? `Audio: ${audioCacheProgress}` : downloadMsg}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <label className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeTafsirDownload}
                  onChange={(e) => setIncludeTafsirDownload(e.target.checked)}
                  className="w-3.5 h-3.5 accent-emerald-600"
                />
                <span>+ Tafsir</span>
              </label>
              <button
                type="button"
                onClick={handleDownloadAll}
                className="min-h-[40px] px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs font-semibold flex items-center gap-1.5"
              >
                {downloading ? (
                  <>
                    <Square className="w-3.5 h-3.5 text-rose-500" />
                    <span>Batal</span>
                  </>
                ) : cachedIds.size >= 114 && !includeTafsirDownload ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Lengkap (114)</span>
                  </>
                ) : (
                  <>
                    <Download className="w-3.5 h-3.5" />
                    <span>Unduh Offline</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Daily Tilawah / Khatam Target Strip */}
          <div className="rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-800/60 p-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-emerald-900 dark:text-emerald-200 flex items-center gap-1.5 tabular-nums">
                <Target className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                Target Tilawah Hari Ini: {quranReadToday}/{dailyTarget} tanda baca ({targetPct}%)
              </span>
              <select
                value={dailyTarget}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setDailyTarget(v);
                  localStorage.setItem('quranDailyTarget', String(v));
                }}
                aria-label="Target tilawah harian"
                className="px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-800 text-[11px] font-semibold text-slate-800 dark:text-slate-200"
              >
                <option value={5}>5 tanda / hari</option>
                <option value={10}>10 tanda / hari</option>
                <option value={20}>20 tanda / hari</option>
                <option value={50}>50 tanda / hari</option>
              </select>
            </div>
            <div className="h-1.5 w-full rounded-full bg-emerald-200/70 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-emerald-600 dark:bg-emerald-400 transition-all duration-300"
                style={{ width: `${targetPct}%` }}
              />
            </div>
          </div>

          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              subMode === 'cari'
                ? 'Cari kata kunci ayat offline atau format 2:255 (min. 3 huruf)...'
                : subMode === 'surat'
                  ? 'Cari surat atau arti (misal: Al Kahfi, Gua, Yasin)...'
                  : 'Cari juz atau surat di dalam juz (misal: 30, Yasin)...'
            }
            className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
          />

          {lastRead.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">Terakhir Dibaca</div>
              <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                {lastRead.map((item) => (
                  <button
                    key={item.nomor}
                    type="button"
                    onClick={() => openSurah(item.nomor, item.ayat)}
                    className="min-h-[36px] px-3 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold shrink-0 whitespace-nowrap"
                  >
                    {item.namaLatin} {item.nomor}:{item.ayat}
                  </button>
                ))}
              </div>
            </div>
          )}

          {favoriteAyats.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-amber-700 dark:text-amber-300 flex items-center gap-1">
                <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                <span>Ayat Favorit ({favoriteAyats.length})</span>
              </div>
              <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                {favoriteAyats.map((fav) => (
                  <div
                    key={`${fav.nomor}-${fav.ayat}`}
                    className="inline-flex items-center rounded-lg bg-amber-50/80 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-800/70 shrink-0"
                  >
                    <button
                      type="button"
                      onClick={() => openSurah(fav.nomor, fav.ayat)}
                      title={fav.snippet || `Buka QS. ${fav.namaLatin}:${fav.ayat}`}
                      className="min-h-[36px] pl-3 pr-2 py-1 text-xs font-semibold text-amber-900 dark:text-amber-200 whitespace-nowrap"
                    >
                      {fav.namaLatin} {fav.nomor}:{fav.ayat}
                    </button>
                    <button
                      type="button"
                      aria-label={`Hapus favorit ${fav.namaLatin} ${fav.nomor}:${fav.ayat}`}
                      onClick={() => {
                        const next = favoriteAyats.filter(
                          (x) => !(x.nomor === fav.nomor && x.ayat === fav.ayat)
                        );
                        setFavoriteAyats(next);
                        localStorage.setItem('quranFavoriteAyats', JSON.stringify(next));
                      }}
                      className="min-h-[36px] pr-2 pl-1 text-amber-700/70 hover:text-rose-600 dark:text-amber-300/70"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">Akses Cepat</div>
            <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
              {QUICK_ACCESS.map((q) => (
                <button
                  key={q.label}
                  type="button"
                  onClick={() => openSurah(q.s, q.a)}
                  className="min-h-[36px] px-3 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/70 text-xs font-semibold shrink-0 whitespace-nowrap"
                >
                  {q.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setSubMode('surat')}
                className={`min-h-[36px] px-3 sm:px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  subMode === 'surat'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Surat (114)
              </button>
              <button
                type="button"
                onClick={() => setSubMode('juz')}
                className={`min-h-[36px] px-3 sm:px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  subMode === 'juz'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Juz (1–30)
              </button>
              <button
                type="button"
                onClick={() => setSubMode('cari')}
                className={`min-h-[36px] px-3 sm:px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1 ${
                  subMode === 'cari'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <Search className="w-3 h-3" />
                <span>Cari Ayat</span>
              </button>
              <button
                type="button"
                onClick={() => setSubMode('hafalan')}
                className={`min-h-[36px] px-3 sm:px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  subMode === 'hafalan'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Tahfidz &amp; Kosa Kata
              </button>
            </div>

            {subMode === 'juz' && (
              <span className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
                <Clock className="w-3 h-3" />
                Putar berantai otomatis lintas surat per Juz
              </span>
            )}
          </div>

          {subMode === 'hafalan' ? (
            <QuranVocabAndTahfidz
              surahList={surahList}
              onOpenSurah={(nomor, ayat) => openSurah(nomor, ayat ?? 1)}
              onToast={onToast}
            />
          ) : subMode === 'cari' ? (
            <div className="space-y-3">
              <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 p-3 text-xs text-slate-600 dark:text-slate-300">
                Pencarian lintas surat memindai {cachedIds.size} surat yang tersimpan offline di perangkat Anda. Unduh 114 surat untuk pencarian menyeluruh.
              </div>
              {searchingGlobalAyah ? (
                <div className="py-6 text-center text-xs text-slate-500">Mencari ayat...</div>
              ) : debouncedSearchQuery.trim().length < 3 && !debouncedSearchQuery.trim().match(/^\d{1,3}:\d{1,3}$/) ? (
                <div className="py-6 text-center text-xs text-slate-500">
                  Ketik minimal 3 huruf kata terjemahan (contoh: &quot;sabar&quot;, &quot;rezeki&quot;) atau nomor surat:ayat (contoh: &quot;2:255&quot;).
                </div>
              ) : globalAyahResults.length === 0 ? (
                <div className="py-6 text-center text-xs text-slate-500">
                  Tidak ditemukan ayat yang cocok pada {cachedIds.size} surat offline.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {globalAyahResults.map((res) => (
                    <button
                      key={`${res.nomor}-${res.ayat}`}
                      type="button"
                      onClick={() => openSurah(res.nomor, res.ayat)}
                      className="w-full text-left p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 hover:border-emerald-500/50 space-y-1.5 transition-colors"
                    >
                      <div className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                        QS. {res.namaLatin} ({res.nomor}:{res.ayat})
                      </div>
                      <div className="arab-font text-lg text-right text-slate-900 dark:text-slate-100 leading-relaxed" dir="rtl">
                        {res.arab}
                      </div>
                      <div className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">
                        {res.arti}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : subMode === 'juz' ? (
            <div className="space-y-3">
              {/* 30-Juz Khatam Progress & Resume Tracker */}
              <div className="rounded-xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200/80 dark:border-amber-800/60 p-3 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex items-center gap-3 min-w-0">
                    <MiniProgressRing
                      progress={khatamPct}
                      size={46}
                      strokeWidth={4}
                      label={`${khatamPct}%`}
                      ariaLabel={`Progres Khatam ${khatamPct} persen`}
                    />
                    <div className="space-y-0.5 min-w-0">
                      <div className="text-xs font-semibold text-amber-900 dark:text-amber-200 tabular-nums">
                        Progres Khatam: {completedJuz.length}/30 Juz
                      </div>
                      <div className="text-[11px] text-amber-800/80 dark:text-amber-300/80 tabular-nums">
                        Target {khatamDays} hari · ~{Math.ceil(604 / khatamDays)} hal/hr (~{Math.max(1, Math.ceil(604 / (khatamDays * 5)))} hal/sholat) · Sisa {Math.max(0, 30 - completedJuz.length)} juz · Est. khatam{' '}
                      {new Date(Date.now() + Math.max(0, Math.ceil((30 - completedJuz.length) * (khatamDays / 30))) * 86400000).toLocaleDateString('id-ID', {
                        day: 'numeric',
                        month: 'short',
                      })}
                    </div>
                    {(() => {
                      const remJuz = Math.max(0, 30 - completedJuz.length);
                      const elapsedDays = Math.max(0, Math.floor((Date.now() - khatamStartAt) / 86_400_000));
                      const daysLeft = Math.max(1, khatamDays - elapsedDays);
                      const idealDoneJuz = Math.min(30, Math.floor((elapsedDays / khatamDays) * 30));
                      if (remJuz > 0 && completedJuz.length < idealDoneJuz) {
                        const adaptivePages = Math.ceil((remJuz * 20.13) / daysLeft);
                        return (
                          <div className="text-[11px] font-semibold text-rose-700 dark:text-rose-300 tabular-nums">
                            Penyesuaian adaptif: tertinggal {idealDoneJuz - completedJuz.length} juz → cukup ~{adaptivePages} hal/hr (sisa {daysLeft} hari)
                          </div>
                        );
                      }
                      return null;
                    })()}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <select
                      aria-label="Target durasi khatam Al-Qur'an"
                      value={khatamDays}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        const now = Date.now();
                        setKhatamDays(v);
                        setKhatamStartAt(now);
                        localStorage.setItem('quranKhatamPlan', String(v));
                        localStorage.setItem('quranKhatamStartAt', String(now));
                      }}
                      className="min-h-[34px] px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-800 text-[11px] font-semibold text-slate-800 dark:text-slate-200"
                    >
                      <option value={15}>Rencana 15 Hari (2 Juz/hr)</option>
                      <option value={30}>Rencana 30 Hari</option>
                      <option value={60}>Rencana 60 Hari</option>
                      <option value={90}>Rencana 90 Hari</option>
                    </select>
                    {resumeJuzEntry && (
                      <button
                        type="button"
                        onClick={() => void handlePlayJuz(resumeJuzEntry, true, resumeJuzPos)}
                        className="min-h-[34px] px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold flex items-center gap-1.5 shrink-0"
                      >
                        <Play className="w-3 h-3" />
                        <span className="tabular-nums">
                          Lanjutkan Juz {resumeJuzEntry.j}
                          {resumeJuzPos ? ` (${resumeJuzPos.surah}:${resumeJuzPos.ayat})` : ''}
                        </span>
                      </button>
                    )}
                  </div>
                </div>
                <div className="h-2 w-full rounded-full bg-amber-200/70 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-emerald-600 dark:bg-emerald-400 transition-all duration-300"
                    style={{ width: `${khatamPct}%` }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {filteredJuz.length === 0 ? (
                  <div className="text-xs text-slate-500 col-span-full py-4">Juz tidak ditemukan.</div>
                ) : (
                  filteredJuz.map((j) => {
                    const isJuzPlaying = activeJuzNum === j.j && playingSurah !== null;
                    const isJuzDownloading = downloadingJuzNum === j.j;
                    const isCompleted = completedJuz.includes(j.j);
                    const savedPos = juzProgress[j.j];
                    return (
                      <div
                        key={j.j}
                        className={`p-3 rounded-xl border transition-colors flex flex-col justify-between gap-2.5 ${
                          isJuzPlaying
                            ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500'
                            : isCompleted
                              ? 'bg-emerald-50/40 dark:bg-emerald-950/20 border-emerald-300 dark:border-emerald-800'
                              : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-800'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => openSurah(savedPos?.surah || j.s, savedPos?.ayat || j.a)}
                          className="flex items-center gap-3 text-left w-full"
                        >
                          <div
                            className={`w-9 h-9 rounded-lg flex items-center justify-center text-sm font-bold shrink-0 tabular-nums ${
                              isCompleted
                                ? 'bg-emerald-600 text-white'
                                : 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400'
                            }`}
                          >
                            {isCompleted ? <Check className="w-4 h-4" /> : j.j}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                              <span>Juz {j.j}</span>
                              {isCompleted && (
                                <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                                  · Khatam
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                              {savedPos
                                ? `Terakhir diputar: QS.${savedPos.surah}:${savedPos.ayat}`
                                : j.t}
                            </div>
                          </div>
                        </button>

                        <div className="flex items-center gap-1.5 pt-2 border-t border-slate-200/70 dark:border-slate-700/60">
                          <button
                            type="button"
                            onClick={() => void handlePlayJuz(j, true, !isCompleted && savedPos ? savedPos : undefined)}
                            className={`flex-1 min-h-[36px] px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                              isJuzPlaying
                                ? 'bg-rose-600 hover:bg-rose-700 text-white'
                                : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                            }`}
                          >
                            {isJuzPlaying ? <Square className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                            <span>
                              {isJuzPlaying
                                ? 'Stop'
                                : !isCompleted && savedPos
                                  ? `Lanjut`
                                  : `Putar Juz ${j.j}`}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              markJuzCompleted(j.j, !isCompleted);
                              onToast(
                                !isCompleted
                                  ? `Juz ${j.j} ditandai selesai / khatam`
                                  : `Tanda selesai Juz ${j.j} dibatalkan`
                              );
                            }}
                            title={isCompleted ? 'Batalkan status khatam Juz' : 'Tandai Juz ini selesai/khatam'}
                            aria-label={isCompleted ? `Batalkan khatam Juz ${j.j}` : `Tandai khatam Juz ${j.j}`}
                            className={`min-h-[36px] min-w-[36px] px-2 py-1 rounded-lg border text-xs font-semibold flex items-center justify-center shrink-0 ${
                              isCompleted
                                ? 'bg-emerald-100 dark:bg-emerald-900/50 border-emerald-400 text-emerald-800 dark:text-emerald-200'
                                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDownloadJuzOffline(j.j)}
                            title={`Unduh audio murottal Juz ${j.j} untuk mode offline`}
                            className={`min-h-[36px] px-2.5 py-1 rounded-lg border text-xs font-semibold flex items-center gap-1 shrink-0 ${
                              isJuzDownloading
                                ? 'bg-rose-50 dark:bg-rose-950/50 border-rose-400 text-rose-700 dark:text-rose-300'
                                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                            }`}
                          >
                            {isJuzDownloading ? <Square className="w-3 h-3" /> : <Download className="w-3.5 h-3.5" />}
                            <span className="hidden sm:inline">{isJuzDownloading ? 'Batal' : 'Offline'}</span>
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {filteredSurahs.length === 0 ? (
                <div className="text-xs text-slate-500 col-span-full py-4">Surat tidak ditemukan.</div>
              ) : (
                filteredSurahs.map((s) => (
                  <button
                    key={s.nomor}
                    type="button"
                    onClick={() => openSurah(s.nomor, 1)}
                    className="[content-visibility:auto] contain-intrinsic-size-[auto_68px] flex items-center gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 hover:border-emerald-500/50 text-left transition-colors"
                  >
                    <div className="w-9 h-9 rounded-lg bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400 flex items-center justify-center text-sm font-bold shrink-0 tabular-nums">
                      {s.nomor}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                        <span className="truncate">{s.namaLatin}</span>
                        {cachedIds.has(s.nomor) && (
                          <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        )}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {s.arti} · {s.jumlahAyat} Ayat
                      </div>
                    </div>
                    <div className="arab-font text-lg font-bold text-slate-800 dark:text-slate-200 shrink-0">
                      {s.nama}
                    </div>
                  </button>
                ))
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
});
