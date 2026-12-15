import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Calculator, Check, Copy, RotateCcw, Search, Smartphone, Sun, Sunset, Volume2, X } from 'lucide-react';
import {
  DOA_HARIAN_STEPS,
  DOA_STEPS,
  DZIKIR_PAGI_STEPS,
  DZIKIR_PETANG_STEPS,
  DZIKIR_STEPS,
  SHOLAT_STEPS,
  TASBIH_ARAB,
  WUDHU_STEPS,
} from '../data/guides';
import {
  ASMAUL_HUSNA_LIST,
  NIAT_PUASA_STEPS,
  SHOLAT_SUNNAH_STEPS,
  TAJWID_WAQAF_STEPS,
} from '../data/extraGuides';
import type { TasbihSoundStyle } from '../types/app';

export type DzikirTriggerSource = 'tap' | 'tasbih' | 'motion' | 'volume';
export type DzikirSensitivity = 'high' | 'medium' | 'low';

interface PanduanPanelProps {
  tasbihCount: number;
  tasbihRound: number;
  tasbihTotal: number;
  tasbihTarget: number;
  tasbihPhrase: string;
  vibrateOn: boolean;
  dzikirMotionEnabled: boolean;
  dzikirVolumeEnabled: boolean;
  dzikirAudioCue: boolean;
  tasbihSoundStyle: TasbihSoundStyle;
  dzikirSensitivity: DzikirSensitivity;
  lastTriggerLabel: string | null;
  onDzikirIncrement: (source?: DzikirTriggerSource) => void;
  onChangeTasbihTarget: (target: number) => void;
  onChangeTasbihPhrase: (phrase: string) => void;
  onResetTasbihRound: () => void;
  onResetTasbihTotal: () => void;
  onToggleVibrate: (val: boolean) => void;
  onToggleMotionTrigger: (val: boolean) => void;
  onToggleVolumeTrigger: (val: boolean) => void;
  onToggleAudioCue: (val: boolean) => void;
  onChangeTasbihSoundStyle: (style: TasbihSoundStyle) => void;
  onChangeSensitivity: (val: DzikirSensitivity) => void;
  onToast: (msg: string) => void;
}

interface NumericFieldProps {
  label: string;
  value: number;
  min?: number;
  max?: number;
  isCurrency?: boolean;
  onChange: (nextVal: number) => void;
}

const NumericField: React.FC<NumericFieldProps> = ({
  label,
  value,
  min = 0,
  max,
  isCurrency = true,
  onChange,
}) => {
  const [draft, setDraft] = useState(String(value));
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) {
      setDraft(String(value));
    }
  }, [value, focused]);

  return (
    <label className="block space-y-1">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">{label}</span>
        {isCurrency && value > 0 && (
          <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400 tabular-nums">
            Rp {Math.round(value).toLocaleString('id-ID')}
          </span>
        )}
      </div>
      <input
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        value={focused ? draft : String(value)}
        onFocus={(e) => {
          setFocused(true);
          setDraft(value === 0 ? '' : String(value));
          window.requestAnimationFrame(() => e.target.select());
        }}
        onChange={(e) => {
          const digits = e.target.value.replace(/[^\d]/g, '');
          setDraft(digits);
          if (digits === '') {
            onChange(0);
            return;
          }
          let parsed = Number(digits);
          if (typeof max === 'number') parsed = Math.min(max, parsed);
          onChange(parsed);
        }}
        onBlur={() => {
          setFocused(false);
          let normalized = Number(draft || 0);
          if (normalized < min) normalized = min;
          if (typeof max === 'number' && normalized > max) normalized = max;
          onChange(normalized);
          setDraft(String(normalized));
        }}
        placeholder="0"
        className="w-full min-h-[44px] px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500"
      />
    </label>
  );
};

export const PanduanPanel: React.FC<PanduanPanelProps> = React.memo(({
  tasbihCount,
  tasbihRound,
  tasbihTotal,
  tasbihTarget,
  tasbihPhrase,
  vibrateOn,
  dzikirMotionEnabled,
  dzikirVolumeEnabled,
  dzikirAudioCue,
  tasbihSoundStyle,
  dzikirSensitivity,
  lastTriggerLabel,
  onDzikirIncrement,
  onChangeTasbihTarget,
  onChangeTasbihPhrase,
  onResetTasbihRound,
  onResetTasbihTotal,
  onToggleVibrate,
  onToggleMotionTrigger,
  onToggleVolumeTrigger,
  onToggleAudioCue,
  onChangeTasbihSoundStyle,
  onChangeSensitivity,
  onToast,
}) => {
  const [mode, setMode] = useState<
    | 'wudhu'
    | 'sholat'
    | 'sunnah'
    | 'dzikir'
    | 'pagipetang'
    | 'doa'
    | 'doaharian'
    | 'tajwid'
    | 'asmaul'
    | 'tasbih'
    | 'zakat'
  >('wudhu');
  const [guideSearch, setGuideSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('Semua');
  const [pagiPetangTime, setPagiPetangTime] = useState<'pagi' | 'petang'>(() =>
    new Date().getHours() < 15 ? 'pagi' : 'petang'
  );
  const [ppCounts, setPpCounts] = useState<Record<string, number>>({});
  const [copiedTitle, setCopiedTitle] = useState<string | null>(null);
  const [zakatType, setZakatType] = useState<'fitrah' | 'penghasilan' | 'maal' | 'fidyah'>('fitrah');
  const [fitrahJiwa, setFitrahJiwa] = useState(1);
  const [fitrahHargaBeras, setFitrahHargaBeras] = useState(15000);
  const [fidyahHari, setFidyahHari] = useState(7);
  const [fidyahHargaMakan, setFidyahHargaMakan] = useState(30000);
  const [zakatEmasHarga, setZakatEmasHarga] = useState(1500000);
  const [gajiBulanan, setGajiBulanan] = useState(8500000);
  const [bonusBulanan, setBonusBulanan] = useState(0);
  const [kebutuhanPokok, setKebutuhanPokok] = useState(0);
  const [tabunganAset, setTabunganAset] = useState(150000000);
  const [emasGram, setEmasGram] = useState(0);
  const [hutangJatuhTempo, setHutangJatuhTempo] = useState(0);
  const [dzCounts, setDzCounts] = useState({ tasbih: 0, tahmid: 0, takbir: 0 });
  const [justChangedRound, setJustChangedRound] = useState(false);
  const prevRoundRef = useRef(tasbihRound);

  useEffect(() => {
    if (tasbihRound > prevRoundRef.current) {
      setJustChangedRound(true);
      const t = window.setTimeout(() => setJustChangedRound(false), 750);
      prevRoundRef.current = tasbihRound;
      return () => window.clearTimeout(t);
    }
    prevRoundRef.current = tasbihRound;
  }, [tasbihRound]);

  const vibrate = (ms: number) => {
    if (!vibrateOn) return;
    if ('vibrate' in navigator) navigator.vibrate(ms);
  };

  const handleTapTasbih = () => {
    onDzikirIncrement('tasbih');
  };

  const tapMiniDzikir = (k: 'tasbih' | 'tahmid' | 'takbir') => {
    onDzikirIncrement('tap');
    setDzCounts((prev) => {
      const nextVal = prev[k] < 33 ? prev[k] + 1 : 0;
      vibrate(nextVal === 33 ? 120 : 30);
      return { ...prev, [k]: nextVal };
    });
  };

  const tapPagiPetangCard = (key: string, target: number) => {
    onDzikirIncrement('tap');
    setPpCounts((prev) => {
      const cur = prev[key] || 0;
      const next = cur < target ? cur + 1 : 0;
      vibrate(next === target ? 110 : 28);
      return { ...prev, [key]: next };
    });
  };

  const copyGuideCard = (title: string, arab: string, latin: string, arti: string) => {
    const parts = [title, arab, latin, arti].filter(Boolean);
    navigator.clipboard
      ?.writeText(parts.join('\n\n'))
      .then(() => {
        setCopiedTitle(title);
        onToast('Bacaan berhasil disalin');
        window.setTimeout(() => setCopiedTitle((cur) => (cur === title ? null : cur)), 1600);
      })
      .catch(() => onToast('Tidak dapat menyalin teks'));
  };

  const intros: Record<typeof mode, string> = {
    wudhu: "Panduan Tata Cara Wudhu sesuai Al-Qur'an (QS. Al-Ma'idah: 6) dan Hadits Shahih.",
    sholat: "Panduan Tata Cara Sholat sesuai Al-Qur'an dan Sifat Sholat Nabi SAW (HR. Bukhari & Muslim).",
    sunnah: 'Panduan Sholat Sunnah (Dhuha, Tahajud, Istikharah, Hajat, Jenazah) serta Niat Puasa Wajib & Sunnah.',
    dzikir: 'Urutan Dzikir Setelah Sholat Fardhu sesuai Sunnah & Hadits Shahih Rasulullah SAW.',
    pagipetang:
      'Dzikir Pagi (Ba’da Subuh hingga terbit/Dhuha) & Petang (Ba’da Ashar hingga Maghrib) lengkap dengan penghitung target bacaan.',
    doa: "Kumpulan Doa Penting Setelah Sholat sesuai Al-Qur'an dan Hadits Shahih.",
    doaharian: 'Kumpulan Doa Harian Tematik untuk aktivitas sehari-hari sesuai Al-Qur’an dan Sunnah Shahih.',
    tajwid: 'Ringkasan Hukum Bacaan Tajwid Dasar (Nun Mati, Mim Mati, Qalqalah, Mad) dan Tanda Waqaf Al-Qur’an.',
    asmaul: '99 Asmaul Husna lengkap dengan tulisan Arab, transliterasi Latin, dan artinya yang dapat dicari.',
    tasbih: 'Tasbih Digital tanpa jeda sentuhan, mendukung goyangan perangkat & tombol volume agar bisa berdzikir tanpa melihat layar.',
    zakat: 'Kalkulator Zakat Fitrah, Zakat Penghasilan, Zakat Maal (nisab 85g emas BAZNAS), dan Fidyah Puasa.',
  };

  const formatRp = (val: number) => `Rp ${Math.max(0, Math.round(val)).toLocaleString('id-ID')}`;
  const fitrahBerasTotalKg = fitrahJiwa * 2.5;
  const fitrahTotalRp = fitrahJiwa * 2.5 * fitrahHargaBeras;
  const fidyahTotalRp = fidyahHari * fidyahHargaMakan;
  const nisabTahunan = 85 * zakatEmasHarga;
  const nisabBulanan = Math.round(nisabTahunan / 12);
  const bersihPenghasilan = Math.max(0, gajiBulanan + bonusBulanan - kebutuhanPokok);
  const wajibPenghasilan = bersihPenghasilan >= nisabBulanan && nisabBulanan > 0;
  const zakatPenghasilanBulan = wajibPenghasilan ? Math.round(bersihPenghasilan * 0.025) : 0;
  const totalHartaMaal = Math.max(0, tabunganAset + emasGram * zakatEmasHarga - hutangJatuhTempo);
  const wajibMaal = totalHartaMaal >= nisabTahunan && nisabTahunan > 0;
  const zakatMaalRp = wajibMaal ? Math.round(totalHartaMaal * 0.025) : 0;

  const baseSteps = useMemo(() => {
    if (mode === 'wudhu') return WUDHU_STEPS;
    if (mode === 'sholat') return SHOLAT_STEPS;
    if (mode === 'sunnah') return [...SHOLAT_SUNNAH_STEPS, ...NIAT_PUASA_STEPS];
    if (mode === 'dzikir') return DZIKIR_STEPS;
    if (mode === 'pagipetang') return pagiPetangTime === 'pagi' ? DZIKIR_PAGI_STEPS : DZIKIR_PETANG_STEPS;
    if (mode === 'doaharian') return DOA_HARIAN_STEPS;
    if (mode === 'tajwid') return TAJWID_WAQAF_STEPS;
    return DOA_STEPS;
  }, [mode, pagiPetangTime]);

  const categories = useMemo(() => {
    const cats = Array.from(new Set(baseSteps.map((s) => s.category).filter((c): c is string => Boolean(c))));
    return cats.length > 0 ? ['Semua', ...cats] : [];
  }, [baseSteps]);

  const steps = useMemo(() => {
    const q = guideSearch.trim().toLowerCase();
    return baseSteps.filter((s) => {
      if (selectedCategory !== 'Semua' && categories.includes(selectedCategory) && s.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      return (
        s.title.toLowerCase().includes(q) ||
        s.desc.toLowerCase().includes(q) ||
        s.latin.toLowerCase().includes(q) ||
        s.arti.toLowerCase().includes(q) ||
        s.dalil.toLowerCase().includes(q) ||
        (s.category || '').toLowerCase().includes(q)
      );
    });
  }, [baseSteps, guideSearch, selectedCategory, categories]);

  const filteredAsmaul = useMemo(() => {
    const q = guideSearch.trim().toLowerCase();
    if (!q) return ASMAUL_HUSNA_LIST;
    return ASMAUL_HUSNA_LIST.filter(
      (a) =>
        String(a.no) === q ||
        a.latin.toLowerCase().includes(q) ||
        a.arti.toLowerCase().includes(q) ||
        a.arab.includes(guideSearch.trim())
    );
  }, [guideSearch]);

  const handsFreeActive = dzikirMotionEnabled || dzikirVolumeEnabled;

  return (
    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4 shadow-xs">
      <div className="flex flex-wrap gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
        {(
          [
            { id: 'wudhu', label: 'Wudhu' },
            { id: 'sholat', label: 'Sholat' },
            { id: 'sunnah', label: 'Sunnah & Puasa' },
            { id: 'dzikir', label: 'Dzikir' },
            { id: 'pagipetang', label: 'Pagi/Petang' },
            { id: 'doa', label: 'Doa Sholat' },
            { id: 'doaharian', label: 'Doa Harian' },
            { id: 'tajwid', label: 'Tajwid' },
            { id: 'asmaul', label: '99 Asma' },
            { id: 'tasbih', label: 'Tasbih' },
            { id: 'zakat', label: 'Zakat & Fidyah' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              setMode(tab.id);
              setSelectedCategory('Semua');
              setGuideSearch('');
            }}
            className={`flex-[1_0_29%] sm:flex-[1_0_18%] min-h-[38px] px-1.5 rounded-lg text-[11px] font-bold transition-colors leading-tight ${
              mode === tab.id
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <p className="text-xs text-slate-500 dark:text-slate-400">{intros[mode]}</p>

      {mode === 'pagipetang' && (
        <div className="flex flex-wrap items-center justify-between gap-2 p-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPagiPetangTime('pagi')}
              className={`min-h-[38px] px-3 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors ${
                pagiPetangTime === 'pagi'
                  ? 'bg-amber-500 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700'
              }`}
            >
              <Sun className="w-3.5 h-3.5" />
              <span>Dzikir Pagi</span>
            </button>
            <button
              type="button"
              onClick={() => setPagiPetangTime('petang')}
              className={`min-h-[38px] px-3 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors ${
                pagiPetangTime === 'petang'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700'
              }`}
            >
              <Sunset className="w-3.5 h-3.5" />
              <span>Dzikir Petang</span>
            </button>
          </div>
          <button
            type="button"
            onClick={() => {
              setPpCounts({});
              onToast('Hitungan dzikir pagi/petang direset');
            }}
            className="min-h-[36px] px-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Semua</span>
          </button>
        </div>
      )}

      {mode === 'tasbih' ? (
        <div className="space-y-4">
          <motion.div
            animate={
              justChangedRound
                ? { scale: [1, 1.02, 1] }
                : { scale: 1 }
            }
            transition={{ duration: 0.35, ease: 'easeOut' }}
            className={`text-center py-6 px-4 rounded-2xl border transition-all duration-300 ${
              justChangedRound
                ? 'bg-emerald-100/80 dark:bg-emerald-900/40 border-emerald-400 dark:border-emerald-500 ring-2 ring-emerald-400/40'
                : 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/60'
            }`}
          >
            <div className="arab-font text-3xl font-bold text-slate-900 dark:text-slate-100 mb-2" dir="rtl">
              {TASBIH_ARAB[tasbihPhrase] || ''}
            </div>

            <div className="relative h-14 flex items-center justify-center">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.div
                  key={`${tasbihRound}-${tasbihCount}`}
                  initial={{ scale: 1.38, y: -4, opacity: 0.45 }}
                  animate={{ scale: 1, y: 0, opacity: 1 }}
                  exit={{ scale: 0.72, y: 6, opacity: 0, transition: { duration: 0.12 } }}
                  transition={{ type: 'spring', stiffness: 520, damping: 22, mass: 0.7 }}
                  className="text-5xl font-extrabold tabular-nums text-emerald-700 dark:text-emerald-400 leading-none select-none"
                >
                  {tasbihCount}
                </motion.div>
              </AnimatePresence>
            </div>

            {tasbihTarget > 0 && (
              <div className="mt-3 max-w-[220px] mx-auto h-1.5 rounded-full bg-emerald-200/70 dark:bg-emerald-900/60 overflow-hidden">
                <motion.div
                  className="h-full rounded-full bg-emerald-600 dark:bg-emerald-400"
                  animate={{ width: `${Math.min(100, (tasbihCount / tasbihTarget) * 100)}%` }}
                  transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                />
              </div>
            )}

            <div className="text-xs text-slate-600 dark:text-slate-400 mt-3 tabular-nums flex flex-wrap items-center justify-center gap-x-1.5">
              <span>{tasbihPhrase}</span>
              {tasbihTarget > 0 && (
                <>
                  <span>· Target {tasbihTarget}x ·</span>
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.span
                      key={tasbihRound}
                      initial={{ opacity: 0, y: 6, scale: 0.9 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -6, scale: 0.9 }}
                      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                      className={`inline-block font-bold ${
                        justChangedRound
                          ? 'text-emerald-700 dark:text-emerald-300'
                          : 'text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      Putaran ke-{tasbihRound}
                    </motion.span>
                  </AnimatePresence>
                </>
              )}
              {tasbihTarget === 0 && <span>· Tanpa Batas</span>}
              <span>· Total {tasbihTotal}x</span>
            </div>

            {handsFreeActive && (
              <div className="mt-2.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                Mode Tanpa Layar Aktif
                {lastTriggerLabel ? ` · Terakhir: ${lastTriggerLabel}` : ''}
              </div>
            )}
          </motion.div>

          <button
            type="button"
            onClick={handleTapTasbih}
            className="w-full min-h-[60px] py-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white text-base font-bold transition-transform select-none"
          >
            Ketuk untuk Berdzikir
          </button>

          {/* Hands-Free Dzikir Controls (Shake / Motion & Volume Keys) */}
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  Dzikir Tanpa Lihat Layar
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Tambah hitungan dengan goyangan/ketukan HP atau tombol Volume (+/-).
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                aria-pressed={dzikirMotionEnabled}
                onClick={() => onToggleMotionTrigger(!dzikirMotionEnabled)}
                className={`min-h-[44px] px-3 py-2 rounded-xl border text-left flex items-center justify-between gap-2 transition-all active:scale-[0.98] ${
                  dzikirMotionEnabled
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                }`}
              >
                <span className="flex items-center gap-2 text-xs font-semibold">
                  <Smartphone className="w-4 h-4 shrink-0" />
                  <span>Getar / Goyang HP</span>
                </span>
                <span className="text-[11px] font-bold">
                  {dzikirMotionEnabled ? 'Aktif' : 'Mati'}
                </span>
              </button>

              <button
                type="button"
                aria-pressed={dzikirVolumeEnabled}
                onClick={() => onToggleVolumeTrigger(!dzikirVolumeEnabled)}
                className={`min-h-[44px] px-3 py-2 rounded-xl border text-left flex items-center justify-between gap-2 transition-all active:scale-[0.98] ${
                  dzikirVolumeEnabled
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                }`}
              >
                <span className="flex items-center gap-2 text-xs font-semibold">
                  <Volume2 className="w-4 h-4 shrink-0" />
                  <span>Tombol Volume (+/-)</span>
                </span>
                <span className="text-[11px] font-bold">
                  {dzikirVolumeEnabled ? 'Aktif' : 'Mati'}
                </span>
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex items-center gap-2">
                <label htmlFor="dzikir-sens" className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                  Sensitivitas Gerak:
                </label>
                <select
                  id="dzikir-sens"
                  value={dzikirSensitivity}
                  onChange={(e) => onChangeSensitivity(e.target.value as DzikirSensitivity)}
                  className="min-h-[34px] px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-900 dark:text-slate-100"
                >
                  <option value="high">Sensitif (Ketuk ringan)</option>
                  <option value="medium">Normal</option>
                  <option value="low">Kuat (Anti-tersentuh)</option>
                </select>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer min-h-[34px]">
                  <input
                    type="checkbox"
                    checked={dzikirAudioCue}
                    onChange={(e) => onToggleAudioCue(e.target.checked)}
                    className="w-4 h-4 accent-emerald-600"
                  />
                  <span>Suara ketukan</span>
                </label>
                {dzikirAudioCue && (
                  <select
                    aria-label="Jenis suara ketukan tasbih"
                    value={tasbihSoundStyle}
                    onChange={(e) => onChangeTasbihSoundStyle(e.target.value as TasbihSoundStyle)}
                    className="min-h-[34px] px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-900 dark:text-slate-100"
                  >
                    <option value="wood">Kayu (Tasbih)</option>
                    <option value="bell">Lonceng lembut</option>
                    <option value="soft">Detik halus</option>
                  </select>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <select
              value={tasbihTarget}
              onChange={(e) => onChangeTasbihTarget(Number(e.target.value))}
              className="flex-1 min-h-[44px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-900 dark:text-slate-100"
            >
              <option value={33}>Target: 33x</option>
              <option value={99}>Target: 99x</option>
              <option value={100}>Target: 100x</option>
              <option value={0}>Tanpa Batas</option>
            </select>

            <select
              value={tasbihPhrase}
              onChange={(e) => onChangeTasbihPhrase(e.target.value)}
              className="flex-1 min-h-[44px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-900 dark:text-slate-100"
            >
              <option value="Subhanallah">Subhanallah</option>
              <option value="Alhamdulillah">Alhamdulillah</option>
              <option value="Allahu Akbar">Allahu Akbar</option>
              <option value="Astaghfirullah">Astaghfirullah</option>
              <option value="Sholawat">Sholawat Nabi</option>
            </select>

            <button
              type="button"
              onClick={() => {
                vibrate(25);
                onResetTasbihRound();
                onToast('Hitungan putaran direset');
              }}
              className="min-h-[44px] px-4 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200"
            >
              Reset
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer min-h-[40px]">
              <input
                type="checkbox"
                checked={vibrateOn}
                onChange={(e) => onToggleVibrate(e.target.checked)}
                className="w-4 h-4 accent-emerald-600"
              />
              <span>Getar umpan balik (Haptic)</span>
            </label>
            <button
              type="button"
              onClick={() => {
                vibrate(25);
                onResetTasbihTotal();
                onToast('Total dzikir direset ke 0');
              }}
              className="min-h-[36px] px-3 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Reset Total
            </button>
          </div>

          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Niat Puasa Wajib &amp; Sunnah
            </h3>
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-1.5">
              <div className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                1. Niat Puasa Senin / Kamis
              </div>
              <div className="arab-font text-xl text-right" dir="rtl">
                نَوَيْتُ صَوْمَ يَوْمِ الِاثْنَيْنِ / الْخَمِيْسِ لِلّٰهِ تَعَالٰى
              </div>
              <div className="text-xs italic text-slate-500 dark:text-slate-400">
                Nawaitu shauma yaumil itsnaini / khamiisi lillaahi ta'aalaa.
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-1.5">
              <div className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                2. Niat Puasa Ayyamul Bidh (13, 14, 15 Hijriah)
              </div>
              <div className="arab-font text-xl text-right" dir="rtl">
                نَوَيْتُ صَوْمَ أَيَّامِ الْبِيْضِ لِلّٰهِ تَعَالٰى
              </div>
              <div className="text-xs italic text-slate-500 dark:text-slate-400">
                Nawaitu shauma ayyaamil biidhi sunnatan lillaahi ta'aalaa.
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-1.5">
              <div className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                3. Niat Puasa Ramadhan
              </div>
              <div className="arab-font text-xl text-right" dir="rtl">
                نَوَيْتُ صَوْمَ غَدٍ عَنْ أَدَاءِ فَرْضِ شَهْرِ رَمَضَانَ هٰذِهِ السَّنَةِ لِلّٰهِ تَعَالٰى
              </div>
              <div className="text-xs italic text-slate-500 dark:text-slate-400">
                Nawaitu shauma ghadin 'an adaa-i fardhi syahri ramadhaana haadzihis sanati lillaahi ta'aalaa.
              </div>
            </div>
          </div>
        </div>
      ) : mode === 'zakat' ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
            {(
              [
                { id: 'fitrah', label: 'Zakat Fitrah' },
                { id: 'penghasilan', label: 'Penghasilan' },
                { id: 'maal', label: 'Zakat Maal' },
                { id: 'fidyah', label: 'Fidyah Puasa' },
              ] as const
            ).map((z) => (
              <button
                key={z.id}
                type="button"
                onClick={() => setZakatType(z.id)}
                className={`min-h-[38px] rounded-lg text-xs font-bold transition-colors ${
                  zakatType === z.id
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {z.label}
              </button>
            ))}
          </div>

          {zakatType === 'fitrah' && (
            <div className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <NumericField
                  label="Jumlah Jiwa / Anggota Keluarga"
                  value={fitrahJiwa}
                  min={1}
                  max={50}
                  isCurrency={false}
                  onChange={setFitrahJiwa}
                />
                <NumericField
                  label="Harga Beras per Kg (Rp)"
                  value={fitrahHargaBeras}
                  min={0}
                  onChange={setFitrahHargaBeras}
                />
              </div>

              <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/70 space-y-1">
                <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                  <Calculator className="w-4 h-4" />
                  <span>Total Kewajiban Zakat Fitrah (2,5 kg/jiwa)</span>
                </div>
                <div className="font-mono text-2xl font-extrabold tabular-nums text-emerald-800 dark:text-emerald-200">
                  {formatRp(fitrahTotalRp)}
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                  Setara {fitrahBerasTotalKg.toLocaleString('id-ID')} kg beras untuk {fitrahJiwa} jiwa.
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50/90 dark:bg-slate-800/45 border border-slate-200/80 dark:border-slate-800 space-y-1.5">
                <div className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                  Niat Zakat Fitrah untuk Diri Sendiri &amp; Keluarga
                </div>
                <div className="arab-font text-xl text-right text-slate-900 dark:text-slate-100" dir="rtl">
                  نَوَيْتُ أَنْ أُخْرِجَ زَكَاةَ الْفِطْرِ عَنْ نَفْسِيْ وَعَنْ جَمِيْعِ مَا يَلْزَمُنِيْ نَفَقَاتُهُمْ فَرْضًا لِلّٰهِ تَعَالٰى
                </div>
                <div className="text-xs italic text-slate-500 dark:text-slate-400">
                  Nawaitu an ukhrija zakaatal fithri 'an nafsii wa 'an jamii'i maa yalzamunii nafaqaatuhum fardhan lillaahi ta'aalaa.
                </div>
              </div>
            </div>
          )}

          {zakatType === 'penghasilan' && (
            <div className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <NumericField
                  label="Gaji / Penghasilan per Bulan (Rp)"
                  value={gajiBulanan}
                  onChange={setGajiBulanan}
                />
                <NumericField
                  label="Bonus / Pendapatan Lain (Rp)"
                  value={bonusBulanan}
                  onChange={setBonusBulanan}
                />
                <NumericField
                  label="Kebutuhan Pokok / Cicilan Wajib (Rp)"
                  value={kebutuhanPokok}
                  onChange={setKebutuhanPokok}
                />
                <NumericField
                  label="Harga Emas per Gram (Rp)"
                  value={zakatEmasHarga}
                  onChange={setZakatEmasHarga}
                />
              </div>

              <div
                className={`p-4 rounded-xl border space-y-1.5 ${
                  wajibPenghasilan
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800/70'
                    : 'bg-slate-50/90 dark:bg-slate-800/45 border-slate-200 dark:border-slate-700'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Status Nisab Bulanan ({formatRp(nisabBulanan)}):
                  </span>
                  <span
                    className={`text-xs font-extrabold ${
                      wajibPenghasilan
                        ? 'text-emerald-700 dark:text-emerald-300'
                        : 'text-amber-700 dark:text-amber-400'
                    }`}
                  >
                    {wajibPenghasilan ? 'Wajib Zakat (2,5%)' : 'Belum Mencapai Nisab'}
                  </span>
                </div>
                <div className="font-mono text-2xl font-extrabold tabular-nums text-slate-900 dark:text-slate-100">
                  {formatRp(zakatPenghasilanBulan)}
                  <span className="font-sans text-xs font-medium text-slate-500 dark:text-slate-400"> / bulan</span>
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                  Penghasilan bersih: {formatRp(bersihPenghasilan)} · Setara {formatRp(zakatPenghasilanBulan * 12)} / tahun
                </div>
              </div>
            </div>
          )}

          {zakatType === 'maal' && (
            <div className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <NumericField
                  label="Tabungan / Deposito / Aset Simpanan (Rp)"
                  value={tabunganAset}
                  onChange={setTabunganAset}
                />
                <NumericField
                  label="Kepemilikan Emas Simpanan (gram)"
                  value={emasGram}
                  isCurrency={false}
                  onChange={setEmasGram}
                />
                <NumericField
                  label="Hutang Jatuh Tempo (Rp)"
                  value={hutangJatuhTempo}
                  onChange={setHutangJatuhTempo}
                />
                <NumericField
                  label="Harga Emas per Gram (Rp)"
                  value={zakatEmasHarga}
                  onChange={setZakatEmasHarga}
                />
              </div>

              <div
                className={`p-4 rounded-xl border space-y-1.5 ${
                  wajibMaal
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800/70'
                    : 'bg-slate-50/90 dark:bg-slate-800/45 border-slate-200 dark:border-slate-700'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Nisab 85g Emas ({formatRp(nisabTahunan)}):
                  </span>
                  <span
                    className={`text-xs font-extrabold ${
                      wajibMaal
                        ? 'text-emerald-700 dark:text-emerald-300'
                        : 'text-amber-700 dark:text-amber-400'
                    }`}
                  >
                    {wajibMaal ? 'Wajib Zakat Maal (Haul 1 Tahun)' : 'Belum Mencapai Nisab'}
                  </span>
                </div>
                <div className="font-mono text-2xl font-extrabold tabular-nums text-slate-900 dark:text-slate-100">
                  {formatRp(zakatMaalRp)}
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                  Total harta bersih: {formatRp(totalHartaMaal)} · Kadar zakat 2,5% bila telah mengendap 1 tahun Hijriah (haul).
                </div>
              </div>
            </div>
          )}

          {zakatType === 'fidyah' && (
            <div className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <NumericField
                  label="Jumlah Hari Puasa yang Ditinggalkan"
                  value={fidyahHari}
                  min={1}
                  max={365}
                  isCurrency={false}
                  onChange={setFidyahHari}
                />
                <NumericField
                  label="Biaya 1 Porsi Makan Layak / Hari (Rp)"
                  value={fidyahHargaMakan}
                  min={0}
                  onChange={setFidyahHargaMakan}
                />
              </div>

              <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/70 space-y-1">
                <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                  <Calculator className="w-4 h-4" />
                  <span>Total Fidyah ({fidyahHari} hari × 1 mud / 1 porsi makan)</span>
                </div>
                <div className="font-mono text-2xl font-extrabold tabular-nums text-emerald-800 dark:text-emerald-200">
                  {formatRp(fidyahTotalRp)}
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                  Disalurkan kepada {fidyahHari} fakir miskin (1 porsi/beras ±0,75 kg per hari puasa yang ditinggalkan, QS. Al-Baqarah: 184).
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50/90 dark:bg-slate-800/45 border border-slate-200/80 dark:border-slate-800 space-y-1.5">
                <div className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                  Niat Membayar Fidyah Puasa
                </div>
                <div className="arab-font text-xl text-right text-slate-900 dark:text-slate-100" dir="rtl">
                  نَوَيْتُ أَنْ أُخْرِجَ هٰذِهِ الْفِدْيَةَ عَنْ إِفْطَارِ صَوْمِ رَمَضَانَ فَرْضًا لِلّٰهِ تَعَالٰى
                </div>
                <div className="text-xs italic text-slate-500 dark:text-slate-400">
                  Nawaitu an ukhrija hāżihil-fidyata ‘an ifṭāri ṣaumi Ramaḍāna farḍan lillāhi ta‘ālā.
                </div>
              </div>
            </div>
          )}
        </div>
      ) : mode === 'asmaul' ? (
        <div className="space-y-3.5">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={guideSearch}
              onChange={(e) => setGuideSearch(e.target.value)}
              placeholder="Cari nomor, bacaan Latin, Arab, atau arti Asmaul Husna..."
              className="w-full min-h-[42px] pl-10 pr-9 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
            />
            {guideSearch && (
              <button
                type="button"
                onClick={() => setGuideSearch('')}
                aria-label="Hapus pencarian Asmaul Husna"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {filteredAsmaul.map((item) => (
              <div
                key={item.no}
                className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/45 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] font-extrabold text-emerald-700 dark:text-emerald-400 tabular-nums">
                      #{item.no}
                    </span>
                    <span className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                      {item.latin}
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 leading-snug">{item.arti}</div>
                </div>
                <div className="arab-font text-2xl font-bold text-emerald-800 dark:text-emerald-300 shrink-0" dir="rtl">
                  {item.arab}
                </div>
              </div>
            ))}
            {filteredAsmaul.length === 0 && (
              <div className="col-span-full py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                Tidak ada Asmaul Husna yang cocok dengan pencarian &ldquo;{guideSearch}&rdquo;.
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="space-y-2">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={guideSearch}
                onChange={(e) => setGuideSearch(e.target.value)}
                placeholder="Cari judul bacaan, kata kunci, atau dalil..."
                className="w-full min-h-[40px] pl-10 pr-9 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
              />
              {guideSearch && (
                <button
                  type="button"
                  onClick={() => setGuideSearch('')}
                  aria-label="Hapus pencarian panduan"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {categories.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`min-h-[32px] px-3 rounded-lg text-[11px] font-bold transition-colors ${
                      selectedCategory === cat
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
            {steps.map((s, i) => (
              <button
                key={s.title}
                type="button"
                onClick={() =>
                  document.getElementById(`guide-step-${i}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                }
                className="min-h-[34px] px-3 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold shrink-0 whitespace-nowrap"
              >
                {i + 1}. {s.title.split('(')[0].trim()}
              </button>
            ))}
          </div>

          <div className="space-y-3">
            {steps.map((s, i) => (
              <div
                key={s.title}
                id={`guide-step-${i}`}
                className="[content-visibility:auto] contain-intrinsic-size-[auto_280px] p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-7 h-7 rounded-lg bg-emerald-600 text-white text-xs font-bold flex items-center justify-center shrink-0 tabular-nums">
                      {i + 1}
                    </span>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">{s.title}</h3>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {s.arab && (
                      <button
                        type="button"
                        onClick={() => copyGuideCard(s.title, s.arab, s.latin, s.arti)}
                        aria-label={`Salin bacaan ${s.title}`}
                        className="min-h-[30px] px-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1"
                      >
                        {copiedTitle === s.title ? (
                          <Check className="w-3 h-3 text-emerald-600" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                        <span className="hidden sm:inline">{copiedTitle === s.title ? 'Tersalin' : 'Salin'}</span>
                      </button>
                    )}
                    <span
                      className={`text-[11px] font-semibold ${
                        s.type === 'rukun' ? 'text-amber-700 dark:text-amber-400' : 'text-sky-700 dark:text-sky-400'
                      }`}
                    >
                      {s.badge}
                    </span>
                  </div>
                </div>

                {s.svg && (
                  <div
                    className="w-full rounded-xl bg-slate-900/5 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 p-2 flex justify-center [&>svg]:w-full [&>svg]:max-w-[210px] [&>svg]:h-[118px]"
                    dangerouslySetInnerHTML={{ __html: s.svg }}
                  />
                )}

                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{s.desc}</p>

                {(s.arab || s.latin || s.arti) && (
                  <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1.5">
                    {s.arab && (
                      <div className="arab-font text-xl leading-[2.0] text-right text-slate-900 dark:text-slate-100" dir="rtl">
                        {s.arab}
                      </div>
                    )}
                    {s.latin && <div className="text-xs italic text-emerald-700 dark:text-emerald-400">{s.latin}</div>}
                    {s.arti && <div className="text-xs text-slate-600 dark:text-slate-400">{s.arti}</div>}
                  </div>
                )}

                {typeof s.repeatTarget === 'number' && s.repeatTarget > 0 && (() => {
                  const ppKey = `${pagiPetangTime}:${s.title}`;
                  const countVal = ppCounts[ppKey] || 0;
                  const done = countVal >= s.repeatTarget;
                  return (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => tapPagiPetangCard(ppKey, s.repeatTarget!)}
                        className={`flex-1 min-h-[42px] px-3.5 py-2 rounded-xl border text-xs font-bold tabular-nums flex items-center justify-between gap-2 transition-all active:scale-[0.98] ${
                          done
                            ? 'bg-emerald-600 border-emerald-600 text-white'
                            : 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
                        }`}
                      >
                        <span>{done ? 'Selesai Dibaca' : 'Ketuk Hitung Bacaan'}</span>
                        <span>
                          {countVal} / {s.repeatTarget}x
                        </span>
                      </button>
                      {countVal > 0 && (
                        <button
                          type="button"
                          onClick={() => setPpCounts((prev) => ({ ...prev, [ppKey]: 0 }))}
                          aria-label={`Reset hitungan ${s.title}`}
                          className="min-h-[42px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300"
                        >
                          Reset
                        </button>
                      )}
                    </div>
                  );
                })()}

                {s.hasCounter && (
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => tapMiniDzikir('tasbih')}
                      className="flex-1 min-w-[110px] min-h-[40px] px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs font-bold tabular-nums"
                    >
                      Subḥānallāh ({dzCounts.tasbih}/33)
                    </button>
                    <button
                      type="button"
                      onClick={() => tapMiniDzikir('tahmid')}
                      className="flex-1 min-w-[110px] min-h-[40px] px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs font-bold tabular-nums"
                    >
                      Alḥamdulillāh ({dzCounts.tahmid}/33)
                    </button>
                    <button
                      type="button"
                      onClick={() => tapMiniDzikir('takbir')}
                      className="flex-1 min-w-[110px] min-h-[40px] px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs font-bold tabular-nums"
                    >
                      Allāhu Akbar ({dzCounts.takbir}/33)
                    </button>
                    <button
                      type="button"
                      onClick={() => setDzCounts({ tasbih: 0, tahmid: 0, takbir: 0 })}
                      className="min-h-[40px] px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300"
                    >
                      Reset
                    </button>
                  </div>
                )}

                <div className="text-xs text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 px-3 py-2 rounded-lg">
                  {s.dalil}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
});
