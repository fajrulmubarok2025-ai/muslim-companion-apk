import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, BookOpen, Bookmark, Check, Copy, Download, Play, Repeat, Square } from 'lucide-react';
import type { LastReadItem, SurahDetail, SurahSummary } from '../types/app';
import { toArabicNum } from '../utils/hijriCalendar';
import { copyTextSafe } from '../utils/notifications';
import { getCachedSurahIds, idbGetSurah, idbGetTafsir, idbPutSurah, idbPutTafsir } from '../utils/storage';

const JUZ_STARTS = [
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

const QUICK_ACCESS = [
  { label: 'AL-MULK', s: 67, a: 1 },
  { label: 'AS-SAJDAH', s: 32, a: 1 },
  { label: 'AL-KAHFI', s: 18, a: 1 },
  { label: 'YASIN', s: 36, a: 1 },
  { label: 'AR-RAHMAN', s: 55, a: 1 },
  { label: "AL-WAQI'AH", s: 56, a: 1 },
  { label: 'AYAT KURSI', s: 2, a: 255 },
];

function normalizeSearchStr(s: string): string {
  return s.toLowerCase().replace(/['`’\-_.\s]+/g, '');
}

interface QuranPanelProps {
  onBeforePlayAudio: () => void;
  onAyahBookmarked: () => void;
  onToast: (msg: string) => void;
  stopSignal: number;
}

export const QuranPanel: React.FC<QuranPanelProps> = React.memo(({
  onBeforePlayAudio,
  onAyahBookmarked,
  onToast,
  stopSignal,
}) => {
  const [surahList, setSurahList] = useState<SurahSummary[]>(() => {
    try {
      const c = localStorage.getItem('quranSurahList');
      return c ? (JSON.parse(c) as SurahSummary[]) : [];
    } catch {
      return [];
    }
  });
  const [subMode, setSubMode] = useState<'surat' | 'juz'>('surat');
  const [searchQuery, setSearchQuery] = useState('');
  const [cachedIds, setCachedIds] = useState<Set<number>>(new Set());
  const [downloading, setDownloading] = useState(false);
  const [downloadMsg, setDownloadMsg] = useState('Memuat daftar surat...');
  const downloadCancelledRef = useRef(false);

  const [lastRead, setLastRead] = useState<LastReadItem[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('quranLastRead') || '[]') as LastReadItem[];
    } catch {
      return [];
    }
  });

  const [readerOpen, setReaderOpen] = useState(false);
  const [loadingSurah, setLoadingSurah] = useState(false);
  const [surahError, setSurahError] = useState('');
  const [currentSurah, setCurrentSurah] = useState<SurahDetail | null>(null);
  const [targetAyat, setTargetAyat] = useState(1);

  const [settings, setSettings] = useState<{
    fontSize: number;
    showLatin: boolean;
    showArti: boolean;
    qari: string;
    repeatAyah: boolean;
  }>(() => {
    try {
      return {
        fontSize: 1.65,
        showLatin: true,
        showArti: true,
        qari: '05',
        repeatAyah: false,
        ...JSON.parse(localStorage.getItem('quranSettings') || '{}'),
      };
    } catch {
      return { fontSize: 1.65, showLatin: true, showArti: true, qari: '05', repeatAyah: false };
    }
  });

  const [playingIdx, setPlayingIdx] = useState(-1);
  const [autoNext, setAutoNext] = useState(false);
  const [openTafsirAyat, setOpenTafsirAyat] = useState<Record<number, boolean>>({});
  const [tafsirMap, setTafsirMap] = useState<Record<number, string>>({});
  const [tafsirError, setTafsirError] = useState(false);
  const [currentSurahNum, setCurrentSurahNum] = useState<number>(1);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const loadTokenRef = useRef(0);

  const updateSettings = (patch: Partial<typeof settings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      localStorage.setItem('quranSettings', JSON.stringify(next));
      return next;
    });
  };

  const refreshCachedCount = async () => {
    const ids = await getCachedSurahIds();
    setCachedIds(ids);
    setDownloadMsg(`Tersimpan offline: ${ids.size}/114 surat`);
  };

  useEffect(() => {
    refreshCachedCount();
    fetch('https://equran.id/api/v2/surat')
      .then((r) => r.json())
      .then((j) => {
        if (j.code === 200 && Array.isArray(j.data)) {
          setSurahList(j.data);
          localStorage.setItem('quranSurahList', JSON.stringify(j.data));
        }
      })
      .catch(() => {
        if (surahList.length === 0) setDownloadMsg('Gagal memuat daftar surat. Cek koneksi internet.');
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stopAudio = () => {
    setAutoNext(false);
    setPlayingIdx(-1);
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
  };

  useEffect(() => {
    if (stopSignal > 0) stopAudio();
  }, [stopSignal]);

  const openSurah = async (nomor: number, ayatTarget = 1) => {
    const token = ++loadTokenRef.current;
    stopAudio();
    setReaderOpen(true);
    setLoadingSurah(true);
    setSurahError('');
    setCurrentSurahNum(nomor);
    setTargetAyat(ayatTarget);
    setOpenTafsirAyat({});
    setTafsirMap({});
    setTafsirError(false);

    try {
      let data = await idbGetSurah(nomor);
      if (!data) {
        const res = await fetch(`https://equran.id/api/v2/surat/${nomor}`);
        const json = await res.json();
        if (json.code === 200 && json.data) {
          data = json.data as SurahDetail;
          await idbPutSurah(data);
          refreshCachedCount();
        }
      }
      if (token !== loadTokenRef.current) return;
      if (!data) throw new Error('Data surat kosong');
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
  };

  const playAyah = (idx: number, continueNext = true, qariOverride?: string) => {
    if (!currentSurah?.ayat?.[idx]) {
      stopAudio();
      return;
    }
    onBeforePlayAudio();
    const qariCode = qariOverride || settings.qari;
    const ayat = currentSurah.ayat[idx];
    const url = ayat.audio?.[qariCode] || ayat.audio?.['05'];
    if (!url || !audioRef.current) {
      stopAudio();
      return;
    }
    setPlayingIdx(idx);
    setAutoNext(continueNext);
    document.getElementById(`q-ayah-${ayat.nomorAyat}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    audioRef.current.src = url;
    audioRef.current.play().catch((err) => {
      if (err?.name === 'AbortError') return;
      stopAudio();
      onToast('Gagal memutar murottal. Cek koneksi internet.');
    });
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

  const handleCopy = async (idx: number) => {
    const a = currentSurah?.ayat?.[idx];
    if (!currentSurah || !a) return;
    const text = `${a.teksArab}\n\n${a.teksLatin}\n"${a.teksIndonesia}"\n(QS. ${currentSurah.namaLatin} [${currentSurah.nomor}]: ${a.nomorAyat})`;
    const ok = await copyTextSafe(text);
    onToast(ok ? `Disalin: ${currentSurah.namaLatin} ${currentSurah.nomor}:${a.nomorAyat}` : 'Gagal menyalin ayat.');
  };

  const handleDownloadAll = async () => {
    if (downloading) {
      downloadCancelledRef.current = true;
      setDownloading(false);
      await refreshCachedCount();
      return;
    }
    const ids = await getCachedSurahIds();
    const missing: number[] = [];
    for (let n = 1; n <= 114; n++) {
      if (!ids.has(n)) missing.push(n);
    }
    if (missing.length === 0) {
      onToast('Semua 114 surat sudah tersimpan offline');
      return;
    }
    downloadCancelledRef.current = false;
    setDownloading(true);
    let processed = 0;
    let failed = 0;

    for (let i = 0; i < missing.length; i += 3) {
      if (downloadCancelledRef.current) break;
      const batch = missing.slice(i, i + 3);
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
      setDownloadMsg(`Mengunduh offline: ${ids.size}/114 (${processed}/${missing.length})...`);
    }

    setDownloading(false);
    await refreshCachedCount();
    if (failed === 0 && !downloadCancelledRef.current) {
      onToast("Al-Qur'an 114 surat siap dibaca offline");
    }
  };

  const rawQ = searchQuery.trim().toLowerCase();
  const normQ = normalizeSearchStr(rawQ);
  const filteredSurahs = surahList.filter(
    (s) =>
      !rawQ ||
      s.namaLatin.toLowerCase().includes(rawQ) ||
      normalizeSearchStr(s.namaLatin).includes(normQ) ||
      s.arti.toLowerCase().includes(rawQ) ||
      String(s.nomor) === rawQ
  );
  const filteredJuz = JUZ_STARTS.filter(
    (j) =>
      !rawQ ||
      `juz ${j.j}`.includes(rawQ) ||
      String(j.j) === rawQ ||
      j.t.toLowerCase().includes(rawQ) ||
      normalizeSearchStr(j.t).includes(normQ)
  );

  if (readerOpen) {
    return (
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4">
        <audio
          ref={audioRef}
          preload="none"
          onEnded={() => {
            if (playingIdx !== -1 && settings.repeatAyah) {
              playAyah(playingIdx, autoNext);
            } else if (autoNext && currentSurah && playingIdx + 1 < currentSurah.ayat.length) {
              playAyah(playingIdx + 1, true);
            } else {
              stopAudio();
            }
          }}
          onError={() => {
            if (playingIdx !== -1) stopAudio();
          }}
        />

        {/* Sticky Reader Toolbar */}
        <div className="sticky top-2 z-20 rounded-xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200 dark:border-slate-800 p-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                stopAudio();
                setReaderOpen(false);
              }}
              className="min-h-[40px] px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-semibold flex items-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Daftar</span>
            </button>
            <strong className="text-sm font-bold text-emerald-700 dark:text-emerald-400 truncate">
              {currentSurah ? `${currentSurah.nomor}. ${currentSurah.namaLatin}` : "Al-Qur'an"}
            </strong>
            <button
              type="button"
              onClick={() => (playingIdx !== -1 ? stopAudio() : playAyah(0, true))}
              className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5 shrink-0"
            >
              {playingIdx !== -1 ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>
                {playingIdx !== -1 && currentSurah
                  ? `${playingIdx + 1}/${currentSurah.jumlahAyat}`
                  : 'Murottal'}
              </span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
            <select
              value={settings.qari}
              onChange={(e) => {
                const q = e.target.value;
                updateSettings({ qari: q });
                if (playingIdx !== -1) playAyah(playingIdx, autoNext, q);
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
            <button
              type="button"
              onClick={() => updateSettings({ fontSize: Math.max(1.15, Number((settings.fontSize - 0.12).toFixed(2))) })}
              className="min-h-[36px] px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-200"
            >
              A−
            </button>
            <button
              type="button"
              onClick={() => updateSettings({ fontSize: Math.min(2.4, Number((settings.fontSize + 0.12).toFixed(2))) })}
              className="min-h-[36px] px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-200"
            >
              A+
            </button>
            <button
              type="button"
              onClick={() => {
                const next = !settings.repeatAyah;
                updateSettings({ repeatAyah: next });
                onToast(next ? 'Mode ulang ayat aktif' : 'Mode ulang ayat dimatikan');
              }}
              className={`min-h-[36px] px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1 ${
                settings.repeatAyah
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              <Repeat className="w-3 h-3" />
              <span>Ulang: {settings.repeatAyah ? 'ON' : 'OFF'}</span>
            </button>
            <button
              type="button"
              onClick={() => updateSettings({ showLatin: !settings.showLatin })}
              className={`min-h-[36px] px-2.5 py-1 rounded-lg text-xs font-semibold ${
                settings.showLatin
                  ? 'bg-slate-800 text-white dark:bg-slate-700'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
              }`}
            >
              Latin: {settings.showLatin ? 'ON' : 'OFF'}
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
              Arti: {settings.showArti ? 'ON' : 'OFF'}
            </button>
          </div>
        </div>

        {loadingSurah ? (
          <div className="py-10 text-center text-sm text-slate-500">Memuat surat...</div>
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
              <div className="text-center p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/50">
                <div className="arab-font text-2xl font-bold text-slate-900 dark:text-slate-100">
                  {currentSurah.nama}
                </div>
                <div className="text-base font-bold text-emerald-700 dark:text-emerald-400 mt-1">
                  {currentSurah.nomor}. {currentSurah.namaLatin} ({currentSurah.arti})
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {currentSurah.tempatTurun} · {currentSurah.jumlahAyat} Ayat
                </div>
              </div>

              {currentSurah.nomor !== 1 && currentSurah.nomor !== 9 && (
                <div className="arab-font text-2xl text-center py-2 text-slate-900 dark:text-slate-100" dir="rtl">
                  بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ
                </div>
              )}

              <div className="space-y-3">
                {currentSurah.ayat.map((a, idx) => {
                  const isPlaying = playingIdx === idx;
                  const isHighlighted = a.nomorAyat === targetAyat && targetAyat > 1;
                  return (
                    <div
                      key={a.nomorAyat}
                      id={`q-ayah-${a.nomorAyat}`}
                      className={`p-4 rounded-xl border space-y-3 transition-colors ${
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
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => (isPlaying ? stopAudio() : playAyah(idx, false))}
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
                            onClick={() => handleCopy(idx)}
                            className="min-h-[34px] px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 flex items-center gap-1"
                          >
                            <Copy className="w-3 h-3" />
                            Salin
                          </button>
                          <button
                            type="button"
                            onClick={() => handleBookmark(a.nomorAyat)}
                            className="min-h-[34px] px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 flex items-center gap-1"
                          >
                            <Bookmark className="w-3 h-3" />
                            Tandai
                          </button>
                        </div>
                      </div>

                      <div
                        className="arab-font text-right leading-[2.25] text-slate-900 dark:text-slate-100"
                        dir="rtl"
                        style={{ fontSize: `${settings.fontSize}rem` }}
                      >
                        {a.teksArab}{' '}
                        <span className="text-emerald-600 dark:text-emerald-400 text-[0.86em] whitespace-nowrap mr-1.5">
                          ﴿{toArabicNum(a.nomorAyat)}﴾
                        </span>
                      </div>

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
                })}
              </div>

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
    );
  }

  return (
    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            Al-Qur&apos;an (Kemenag RI)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">{downloadMsg}</p>
        </div>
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
          ) : cachedIds.size >= 114 ? (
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

      <input
        type="text"
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        placeholder={
          subMode === 'surat'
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

      <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
        <button
          type="button"
          onClick={() => setSubMode('surat')}
          className={`min-h-[36px] px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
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
          className={`min-h-[36px] px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
            subMode === 'juz'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          Juz (1–30)
        </button>
      </div>

      {subMode === 'juz' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {filteredJuz.length === 0 ? (
            <div className="text-xs text-slate-500 col-span-full py-4">Juz tidak ditemukan.</div>
          ) : (
            filteredJuz.map((j) => (
              <button
                key={j.j}
                type="button"
                onClick={() => openSurah(j.s, j.a)}
                className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 hover:border-emerald-500/50 text-left transition-colors"
              >
                <div className="w-9 h-9 rounded-lg bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400 flex items-center justify-center text-sm font-bold shrink-0 tabular-nums">
                  {j.j}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-bold text-slate-900 dark:text-slate-100">Juz {j.j}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 truncate">{j.t}</div>
                </div>
              </button>
            ))
          )}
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
                className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 hover:border-emerald-500/50 text-left transition-colors"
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
  );
});
