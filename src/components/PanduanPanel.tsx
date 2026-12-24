import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BookOpen,
  Calculator,
  Check,
  Coins,
  Copy,
  Play,
  Plus,
  RotateCcw,
  Scale,
  Search,
  SkipForward,
  Smartphone,
  Square,
  Sun,
  Sunset,
  Trash2,
  Users,
  Volume2,
  X,
} from 'lucide-react';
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
import {
  HAJJ_UMRAH_STEPS,
  HIJAIYAH_HARAKAT,
  HIJAIYAH_LETTERS,
  JUZ_AMMA_SHORTLIST,
} from '../data/hajjUmrahGuides';
import {
  JENAZAH_TAKBIR_STEPS,
  KELUARGA_SAKINAH_GUIDES,
  QURBAN_GUIDE_DATA,
  ZIARAH_AQIQAH_GUIDES,
} from '../data/extendedIslamicGuides';
import type {
  AmanahDebtEntry,
  NightRoutineState,
  QadhaPuasaTracker,
  QadhaSholatCounts,
  RawatibDailyState,
  SedekahAmanahStore,
  SedekahLogEntry,
  TasbihSoundStyle,
  WajibPrayerKey,
} from '../types/app';
import {
  speakArabicOrIndo,
  speakTranslationAsync,
  stopSpeechSafe,
} from '../utils/notifications';
import { IbadahRoutineHub } from './IbadahRoutineHub';
import { IslamicCardGenerator } from './IslamicCardGenerator';
import { PanelSkeleton } from './UiPrimitives';

const HaditsArbainSection = lazy(() =>
  import('./HaditsArbainSection').then((m) => ({ default: m.HaditsArbainSection }))
);
const MuhasabahJournalSection = lazy(() =>
  import('./MuhasabahJournalSection').then((m) => ({ default: m.MuhasabahJournalSection }))
);
const RamadhanHubSection = lazy(() =>
  import('./RamadhanHubSection').then((m) => ({ default: m.RamadhanHubSection }))
);
const SilaturahmiCommunitySection = lazy(() =>
  import('./SilaturahmiCommunitySection').then((m) => ({ default: m.SilaturahmiCommunitySection }))
);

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
  onOpenSurah?: (surahNum: number, ayatNum?: number) => void;
  sedekahAmanah?: SedekahAmanahStore;
  onUpdateSedekahAmanah?: (next: SedekahAmanahStore) => void;
  qadhaSholat?: QadhaSholatCounts;
  onChangeQadhaSholat?: (prayer: WajibPrayerKey, delta: number) => void;
  qadhaPuasa?: QadhaPuasaTracker;
  onChangeQadhaPuasa?: (delta: number, isCompleted?: boolean) => void;
  rawatib?: RawatibDailyState;
  onToggleRawatibSlot?: (slotId: string) => void;
  nightRoutine?: NightRoutineState;
  onUpdateNightRoutine?: (next: NightRoutineState) => void;
  tahajudReminderEnabled?: boolean;
  onEnableTahajudReminder?: () => void;
  hijriOffset?: number;
  lat?: number;
  lon?: number;
  locationName?: string;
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
  onOpenSurah,
  sedekahAmanah,
  onUpdateSedekahAmanah,
  qadhaSholat,
  onChangeQadhaSholat,
  qadhaPuasa,
  onChangeQadhaPuasa,
  rawatib,
  onToggleRawatibSlot,
  nightRoutine,
  onUpdateNightRoutine,
  tahajudReminderEnabled = false,
  onEnableTahajudReminder,
  hijriOffset = 0,
  lat,
  lon,
  locationName,
  onToast,
}) => {
  const [mode, setMode] = useState<
    | 'wudhu'
    | 'sholat'
    | 'sunnah'
    | 'haji_umroh'
    | 'jenazah'
    | 'dzikir'
    | 'pagipetang'
    | 'doa'
    | 'doaharian'
    | 'keluarga'
    | 'tajwid'
    | 'hijaiyah'
    | 'asmaul'
    | 'tasbih'
    | 'zakat'
    | 'amanah'
    | 'kartu'
    | 'rutin'
    | 'hadits'
    | 'muhasabah'
    | 'ramadhan'
    | 'silaturahmi'
  >('wudhu');
  const [guideSearch, setGuideSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('Semua');
  const [pagiPetangTime, setPagiPetangTime] = useState<'pagi' | 'petang'>(() =>
    new Date().getHours() < 15 ? 'pagi' : 'petang'
  );
  const [ppCounts, setPpCounts] = useState<Record<string, number>>({});
  const [copiedTitle, setCopiedTitle] = useState<string | null>(null);
  const [zakatType, setZakatType] = useState<'fitrah' | 'penghasilan' | 'maal' | 'fidyah' | 'waris' | 'kurban'>('fitrah');
  const [qurbanAnimal, setQurbanAnimal] = useState<'kambing' | 'sapi'>('kambing');
  const [qurbanPrice, setQurbanPrice] = useState(3200000);
  const [qurbanSharers, setQurbanSharers] = useState(7);
  const [jenazahGender, setJenazahGender] = useState<'male' | 'female' | 'child'>('male');
  const [playlistActive, setPlaylistActive] = useState<'pagi' | 'petang' | 'safar' | 'sholat' | null>(null);
  const [playlistIndex, setPlaylistIndex] = useState(0);
  const playlistCancelRef = useRef({ cancelled: true });
  const playlistSkipRef = useRef(false);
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
  const [zakatHaulDate, setZakatHaulDate] = useState<string>(
    () => localStorage.getItem('zakatHaulDate') || ''
  );
  // Waris / Faraid State
  const [warisHarta, setWarisHarta] = useState(120000000);
  const [warisPasangan, setWarisPasangan] = useState<'none' | 'suami' | 'istri'>('istri');
  const [warisAyah, setWarisAyah] = useState(true);
  const [warisIbu, setWarisIbu] = useState(true);
  const [warisAnakLk, setWarisAnakLk] = useState(1);
  const [warisAnakPr, setWarisAnakPr] = useState(1);
  // Manasik Thawaf & Sa'i interactive counter
  const [manasikRitual, setManasikRitual] = useState<'thawaf' | 'sai'>('thawaf');
  const [manasikRound, setManasikRound] = useState(0);
  // Hijaiyah state
  const [selectedHarakatId, setSelectedHarakatId] = useState<string>('fathah');
  const [selectedHijaiyahIdx, setSelectedHijaiyahIdx] = useState<number>(0);
  // Sedekah & Amanah form drafts
  const [sedekahAmount, setSedekahAmount] = useState(20000);
  const [sedekahCat, setSedekahCat] = useState<'subuh' | 'jumat' | 'infaq' | 'wakaf'>('subuh');
  const [sedekahNote, setSedekahNote] = useState('');
  const [amanahKind, setAmanahKind] = useState<'hutang' | 'piutang' | 'amanah'>('hutang');
  const [amanahParty, setAmanahParty] = useState('');
  const [amanahAmount, setAmanahAmount] = useState(100000);
  const [amanahDue, setAmanahDue] = useState('');
  const [amanahNote, setAmanahNote] = useState('');

  const [dzCounts, setDzCounts] = useState({ tasbih: 0, tahmid: 0, takbir: 0 });
  const [justChangedRound, setJustChangedRound] = useState(false);
  const [rippleKey, setRippleKey] = useState(0);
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
    setRippleKey((k) => k + 1);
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

  const stopDzikirPlaylist = () => {
    playlistCancelRef.current.cancelled = true;
    playlistCancelRef.current = { cancelled: true };
    stopSpeechSafe();
    setPlaylistActive(null);
    setPlaylistIndex(0);
  };

  useEffect(() => {
    return () => {
      playlistCancelRef.current.cancelled = true;
      stopSpeechSafe();
    };
  }, []);

  const getPlaylistQueue = (kind: 'pagi' | 'petang' | 'safar' | 'sholat') => {
    if (kind === 'pagi') return DZIKIR_PAGI_STEPS;
    if (kind === 'petang') return DZIKIR_PETANG_STEPS;
    if (kind === 'sholat') return DZIKIR_STEPS;
    return DOA_HARIAN_STEPS.filter((d) => d.category === 'Rumah & Perjalanan');
  };

  const startDzikirPlaylist = async (kind: 'pagi' | 'petang' | 'safar' | 'sholat', startAt = 0) => {
    stopDzikirPlaylist();
    const queue = getPlaylistQueue(kind);
    if (queue.length === 0) return;

    const token = { cancelled: false };
    playlistCancelRef.current = token;
    playlistSkipRef.current = false;
    setPlaylistActive(kind);

    for (let i = startAt; i < queue.length; i++) {
      if (token.cancelled) break;
      setPlaylistIndex(i);
      const step = queue[i];
      const spokenIntro = `${step.title}.`;
      await speakTranslationAsync(spokenIntro, 'id-ID', () => token.cancelled || playlistSkipRef.current, 0.92, true);
      if (token.cancelled) break;
      if (playlistSkipRef.current) {
        playlistSkipRef.current = false;
        continue;
      }
      if (step.arab) {
        await speakTranslationAsync(step.arab, 'ar-SA', () => token.cancelled || playlistSkipRef.current, 0.85, true);
      }
      if (token.cancelled) break;
      if (playlistSkipRef.current) {
        playlistSkipRef.current = false;
        continue;
      }
      if (step.arti) {
        await speakTranslationAsync(
          `Artinya: ${step.arti.replace(/^"|"$/g, '')}`,
          'id-ID',
          () => token.cancelled || playlistSkipRef.current,
          0.88,
          true
        );
      }
      playlistSkipRef.current = false;
    }

    if (!token.cancelled) {
      setPlaylistActive(null);
      setPlaylistIndex(0);
      onToast('Auto-Playlist dzikir selesai diputar');
    }
  };

  const intros: Record<typeof mode, string> = {
    wudhu: "Panduan Tata Cara Wudhu sesuai Al-Qur'an (QS. Al-Ma'idah: 6) dan Hadits Shahih.",
    sholat: "Panduan Tata Cara Sholat sesuai Al-Qur'an dan Sifat Sholat Nabi SAW (HR. Bukhari & Muslim).",
    sunnah: 'Panduan Sholat Sunnah (Dhuha, Tahajud, Istikharah, Hajat) serta Niat Puasa Wajib & Sunnah.',
    haji_umroh: "Panduan Manasik Umroh & Haji lengkap dari Ihram, Thawaf, Sa'i, Wuquf Arafah, hingga Tahallul sesuai Al-Qur'an & Hadits Shahih.",
    jenazah: 'Panduan 4 Takbir Sholat Jenazah (sesuai jenis kelamin jenazah), Doa Takziah, Ziarah Kubur & Ketentuan Aqiqah.',
    dzikir: 'Urutan Dzikir Setelah Sholat Fardhu lengkap dengan Auto-Playlist Audio sesuai Sunnah Shahih.',
    pagipetang:
      'Dzikir Pagi & Petang lengkap dengan Auto-Playlist Audio dan penghitung target bacaan.',
    doa: "Kumpulan Doa Penting Setelah Sholat sesuai Al-Qur'an dan Hadits Shahih.",
    doaharian: 'Kumpulan Doa Harian Tematik serta Auto-Playlist Doa Berkendara & Safar.',
    keluarga: 'Tuntunan Keluarga Sakinah, Pendidikan Anak Sholat, dan Doa Rumah Tangga Penuh Berkah.',
    tajwid: 'Ringkasan Hukum Bacaan Tajwid Dasar (Nun Mati, Mim Mati, Qalqalah, Mad) dan Tanda Waqaf Al-Qur’an.',
    hijaiyah: "Pojok Belajar Keluarga: 29 Huruf Hijaiyah interaktif (makhraj & audio) serta daftar surat pendek Juz 'Amma.",
    asmaul: '99 Asmaul Husna lengkap dengan tulisan Arab, transliterasi Latin, dan artinya yang dapat dicari.',
    tasbih: 'Tasbih Digital tanpa jeda sentuhan, mendukung goyangan perangkat & tombol volume agar bisa berdzikir tanpa melihat layar.',
    zakat: 'Kalkulator Zakat Fitrah, Penghasilan, Maal, Fidyah, Pembagian Waris (Faraid) & Kurban.',
    amanah: 'Catatan rutin Sedekah Subuh & pengingat Amanah / Hutang-Piutang agar tidak terlupakan.',
    kartu: 'Buat kartu kutipan Hadits, Doa, Jumat Mubarak, Ramadhan & Idul Fitri siap bagikan ke WhatsApp/Story.',
    rutin: 'Pelacak 12 Rakaat Sholat Sunnah Rawatib, Qadha Sholat/Puasa & Amalan Sebelum Tidur (Tasbih Fatimah).',
    hadits: "Kumpulan hadits inti Al-Arba'in An-Nawawiyyah lengkap dengan teks Arab, transliterasi, arti, faedah, audio, penanda belajar & simpanan.",
    muhasabah: 'Ruang hening untuk menulis rasa syukur, evaluasi diri malam hari, dan doa pribadi secara privat di perangkat ini.',
    ramadhan: 'Hitung mundur Ramadhan, jadwal Imsakiyah 30 hari offline sesuai lokasi Anda, checklist amalan harian & doa sahur/buka/Lailatul Qadr.',
    silaturahmi: 'Template ucapan & undangan Islami siap kirim WhatsApp, agenda pengajian/acara warga, dan pengingat menyapa kerabat.',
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

  const faraidResult = useMemo(() => {
    const hasAnak = warisAnakLk + warisAnakPr > 0;
    const rows: Array<{
      heir: string;
      portionLabel: string;
      weight: number;
      isAshabah?: boolean;
      note: string;
    }> = [];

    let fardhTotal = 0;

    if (warisPasangan === 'suami') {
      const w = hasAnak ? 1 / 4 : 1 / 2;
      fardhTotal += w;
      rows.push({
        heir: 'Suami',
        portionLabel: hasAnak ? '1/4' : '1/2',
        weight: w,
        note: hasAnak ? 'Ada anak/keturunan (QS. An-Nisa: 12)' : 'Tidak ada keturunan (QS. An-Nisa: 12)',
      });
    } else if (warisPasangan === 'istri') {
      const w = hasAnak ? 1 / 8 : 1 / 4;
      fardhTotal += w;
      rows.push({
        heir: 'Istri',
        portionLabel: hasAnak ? '1/8' : '1/4',
        weight: w,
        note: hasAnak ? 'Ada anak/keturunan (QS. An-Nisa: 12)' : 'Tidak ada keturunan (QS. An-Nisa: 12)',
      });
    }

    const umariyyatain = !hasAnak && warisPasangan !== 'none' && warisAyah && warisIbu;
    if (warisIbu) {
      let w = hasAnak ? 1 / 6 : 1 / 3;
      let lbl = hasAnak ? '1/6' : '1/3';
      let note = hasAnak ? 'Ada anak (QS. An-Nisa: 11)' : 'Tidak ada anak & <=1 saudara (QS. An-Nisa: 11)';
      if (umariyyatain) {
        const remAfterSpouse = Math.max(0, 1 - fardhTotal);
        w = remAfterSpouse / 3;
        lbl = '1/3 Sisa';
        note = "Kasus 'Umariyyatain (1/3 dari sisa setelah pasangan)";
      }
      fardhTotal += w;
      rows.push({ heir: 'Ibu', portionLabel: lbl, weight: w, note });
    }

    let ayahFardh = 0;
    let ayahAshabah = false;
    if (warisAyah) {
      if (warisAnakLk > 0) {
        ayahFardh = 1 / 6;
        fardhTotal += ayahFardh;
        rows.push({ heir: 'Ayah', portionLabel: '1/6', weight: ayahFardh, note: 'Ada anak laki-laki (QS. An-Nisa: 11)' });
      } else if (warisAnakPr > 0) {
        ayahFardh = 1 / 6;
        fardhTotal += ayahFardh;
        ayahAshabah = true;
        rows.push({
          heir: 'Ayah',
          portionLabel: "1/6 + 'Ashabah",
          weight: ayahFardh,
          isAshabah: true,
          note: 'Mendapat 1/6 ditambah sisa jika ada (tidak ada anak laki-laki)',
        });
      } else {
        ayahAshabah = true;
        rows.push({
          heir: 'Ayah',
          portionLabel: "'Ashabah (Sisa)",
          weight: 0,
          isAshabah: true,
          note: 'Mengambil seluruh sisa setelah fardh pasangan & ibu',
        });
      }
    }

    if (warisAnakLk === 0 && warisAnakPr > 0) {
      const w = warisAnakPr === 1 ? 1 / 2 : 2 / 3;
      fardhTotal += w;
      rows.push({
        heir: `Anak Perempuan (${warisAnakPr} orang)`,
        portionLabel: warisAnakPr === 1 ? '1/2' : '2/3 (dibagi rata)',
        weight: w,
        note: warisAnakPr === 1 ? '1 anak perempuan tunggal (QS. An-Nisa: 11)' : '2+ anak perempuan tanpa anak laki-laki',
      });
    }

    let isAwl = false;
    let isRadd = false;
    const totalRemaining = Math.max(0, 1 - fardhTotal);

    if (fardhTotal > 1 + 1e-6) {
      isAwl = true;
      rows.forEach((r) => {
        r.weight = r.weight / fardhTotal;
      });
    } else if (warisAnakLk > 0) {
      const parts = warisAnakLk * 2 + warisAnakPr;
      const lkShare = totalRemaining * ((warisAnakLk * 2) / parts);
      const prShare = totalRemaining * (warisAnakPr / parts);
      rows.push({
        heir: `Anak Laki-laki (${warisAnakLk} orang)`,
        portionLabel: "'Ashabah 2:1",
        weight: lkShare,
        note: 'Bagian 1 anak laki-laki = 2× bagian anak perempuan (QS. An-Nisa: 11)',
      });
      if (warisAnakPr > 0) {
        rows.push({
          heir: `Anak Perempuan (${warisAnakPr} orang)`,
          portionLabel: "'Ashabah 2:1",
          weight: prShare,
          note: 'Bersama anak laki-laki sebagai ’Ashabah bil-ghair',
        });
      }
    } else if (ayahAshabah && totalRemaining > 1e-6) {
      const ayahRow = rows.find((r) => r.heir === 'Ayah');
      if (ayahRow) ayahRow.weight += totalRemaining;
    } else if (totalRemaining > 1e-6 && fardhTotal > 0) {
      // Radd to blood Ahlul Fardh (Ibu & Anak Pr) excluding spouse per majority fuqaha
      const raddRecipients = rows.filter((r) => r.heir !== 'Suami' && r.heir !== 'Istri');
      const raddBase = raddRecipients.reduce((acc, r) => acc + r.weight, 0);
      if (raddBase > 0) {
        isRadd = true;
        raddRecipients.forEach((r) => {
          r.weight += totalRemaining * (r.weight / raddBase);
        });
      }
    }

    const items = rows.map((r) => ({
      ...r,
      percent: r.weight * 100,
      amount: Math.round(warisHarta * r.weight),
    }));
    const allocated = items.reduce((s, x) => s + x.amount, 0);
    return {
      items,
      isAwl,
      isRadd,
      unallocated: Math.max(0, warisHarta - allocated),
    };
  }, [warisAnakLk, warisAnakPr, warisAyah, warisHarta, warisIbu, warisPasangan]);

  const baseSteps = useMemo(() => {
    if (mode === 'wudhu') return WUDHU_STEPS;
    if (mode === 'sholat') return SHOLAT_STEPS;
    if (mode === 'sunnah') return [...SHOLAT_SUNNAH_STEPS, ...NIAT_PUASA_STEPS];
    if (mode === 'haji_umroh') return HAJJ_UMRAH_STEPS;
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
            { id: 'rutin', label: 'Rawatib & Qadha' },
            { id: 'haji_umroh', label: 'Haji & Umroh' },
            { id: 'jenazah', label: 'Jenazah & Aqiqah' },
            { id: 'dzikir', label: 'Dzikir' },
            { id: 'pagipetang', label: 'Pagi/Petang' },
            { id: 'doa', label: 'Doa Sholat' },
            { id: 'doaharian', label: 'Doa Harian' },
            { id: 'keluarga', label: 'Keluarga Sakinah' },
            { id: 'tajwid', label: 'Tajwid' },
            { id: 'hijaiyah', label: "Hijaiyah & Juz 'Amma" },
            { id: 'asmaul', label: '99 Asma' },
            { id: 'tasbih', label: 'Tasbih' },
            { id: 'zakat', label: 'Zakat, Waris & Kurban' },
            { id: 'amanah', label: 'Sedekah & Amanah' },
            { id: 'hadits', label: "Hadits Arba'in" },
            { id: 'muhasabah', label: 'Muhasabah' },
            { id: 'ramadhan', label: 'Ramadhan' },
            { id: 'silaturahmi', label: 'Silaturahmi' },
            { id: 'kartu', label: 'Kartu Islami' },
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
            className={`flex-[1_0_29%] sm:flex-[1_0_15.5%] min-h-[38px] px-1.5 rounded-lg text-[11px] font-bold transition-colors leading-tight ${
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

      {(mode === 'dzikir' || mode === 'pagipetang' || mode === 'doaharian') && (
        <div className="p-3 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-800/70 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs font-bold text-emerald-900 dark:text-emerald-200 flex items-center gap-1.5">
                <Volume2 className="w-4 h-4" />
                <span>Pemutar Auto-Playlist Dzikir &amp; Doa Berkendara</span>
              </div>
              <div className="text-[11px] text-emerald-700 dark:text-emerald-300">
                {playlistActive
                  ? `Sedang memutar (${playlistIndex + 1}/${getPlaylistQueue(playlistActive).length}): ${
                      getPlaylistQueue(playlistActive)[playlistIndex]?.title || ''
                    }`
                  : 'Putar bacaan Arab + arti secara berurutan tanpa perlu menggulir layar.'}
              </div>
            </div>
            {playlistActive && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    playlistSkipRef.current = true;
                    stopSpeechSafe();
                  }}
                  className="min-h-[34px] px-2.5 rounded-lg bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-200 text-xs font-semibold flex items-center gap-1"
                >
                  <SkipForward className="w-3.5 h-3.5" />
                  <span>Berikutnya</span>
                </button>
                <button
                  type="button"
                  onClick={stopDzikirPlaylist}
                  className="min-h-[34px] px-2.5 rounded-lg bg-rose-600 text-white text-xs font-semibold flex items-center gap-1"
                >
                  <Square className="w-3 h-3" />
                  <span>Hentikan</span>
                </button>
              </div>
            )}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'pagi', label: 'Putar Dzikir Pagi' },
                { id: 'petang', label: 'Putar Dzikir Petang' },
                { id: 'sholat', label: "Putar Ba'da Sholat" },
                { id: 'safar', label: 'Doa Berkendara & Safar' },
              ] as const
            ).map((pl) => {
              const isCurrent = playlistActive === pl.id;
              return (
                <button
                  key={pl.id}
                  type="button"
                  onClick={() => (isCurrent ? stopDzikirPlaylist() : void startDzikirPlaylist(pl.id))}
                  className={`min-h-[36px] px-3 rounded-lg text-xs font-bold border flex items-center gap-1.5 ${
                    isCurrent
                      ? 'bg-emerald-700 border-emerald-700 text-white'
                      : 'bg-white dark:bg-slate-900 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                  }`}
                >
                  <Play className="w-3 h-3" />
                  <span>{pl.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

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

            <div className="relative h-14 flex items-center justify-center overflow-visible">
              {rippleKey > 0 && (
                <span
                  key={rippleKey}
                  aria-hidden="true"
                  className="tasbih-ripple-ring"
                />
              )}
              {(tasbihCount === 33 || tasbihCount === 66 || tasbihCount === 99 || tasbihCount === 100) && (
                <span
                  aria-hidden="true"
                  className="absolute inset-0 max-w-[120px] mx-auto rounded-full ring-2 ring-amber-400/60 bg-amber-300/15 pointer-events-none animate-pulse"
                />
              )}
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.div
                  key={`${tasbihRound}-${tasbihCount}`}
                  initial={{ scale: 1.38, y: -4, opacity: 0.45 }}
                  animate={{ scale: 1, y: 0, opacity: 1 }}
                  exit={{ scale: 0.72, y: 6, opacity: 0, transition: { duration: 0.12 } }}
                  transition={{ type: 'spring', stiffness: 520, damping: 22, mass: 0.7 }}
                  className="relative z-10 text-5xl font-extrabold tabular-nums text-emerald-700 dark:text-emerald-400 leading-none select-none"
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
          <div className="grid grid-cols-2 sm:grid-cols-6 gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
            {(
              [
                { id: 'fitrah', label: 'Zakat Fitrah' },
                { id: 'penghasilan', label: 'Penghasilan' },
                { id: 'maal', label: 'Zakat Maal' },
                { id: 'fidyah', label: 'Fidyah Puasa' },
                { id: 'waris', label: 'Waris (Faraid)' },
                { id: 'kurban', label: 'Kurban' },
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

              <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5 min-w-0">
                  <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    Pengingat Tanggal Haul Tahunan
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                    {(() => {
                      if (!zakatHaulDate) return 'Catat tanggal harta mulai mencapai nisab untuk hitung mundur 354 hari (1 tahun Hijriah).';
                      const startMs = new Date(`${zakatHaulDate}T00:00:00`).getTime();
                      if (!Number.isFinite(startMs)) return 'Pilih tanggal yang valid.';
                      const nextHaulMs = startMs + 354 * 86_400_000;
                      const daysLeft = Math.ceil((nextHaulMs - Date.now()) / 86_400_000);
                      const haulStr = new Date(nextHaulMs).toLocaleDateString('id-ID', {
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric',
                      });
                      return daysLeft <= 0
                        ? `Haul telah tercapai (${haulStr}). InsyaAllah saatnya menunaikan Zakat Maal.`
                        : `Haul berikutnya sekitar ${haulStr} (${daysLeft} hari lagi).`;
                    })()}
                  </div>
                </div>
                <input
                  type="date"
                  aria-label="Tanggal mulai nisab (Haul)"
                  value={zakatHaulDate}
                  onChange={(e) => {
                    setZakatHaulDate(e.target.value);
                    try {
                      if (e.target.value) localStorage.setItem('zakatHaulDate', e.target.value);
                      else localStorage.removeItem('zakatHaulDate');
                    } catch {
                      // ignore
                    }
                  }}
                  className="min-h-[38px] px-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200"
                />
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

          {zakatType === 'waris' && (
            <div className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <NumericField
                  label="Total Harta Waris Bersih (Rp)"
                  value={warisHarta}
                  onChange={setWarisHarta}
                />
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Pasangan yang Ditinggalkan
                  </span>
                  <select
                    value={warisPasangan}
                    onChange={(e) => setWarisPasangan(e.target.value as 'none' | 'suami' | 'istri')}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-slate-100"
                  >
                    <option value="none">Tidak ada pasangan</option>
                    <option value="suami">Suami</option>
                    <option value="istri">Istri (1 atau lebih)</option>
                  </select>
                </label>
                <NumericField
                  label="Jumlah Anak Laki-laki"
                  value={warisAnakLk}
                  min={0}
                  max={20}
                  isCurrency={false}
                  onChange={setWarisAnakLk}
                />
                <NumericField
                  label="Jumlah Anak Perempuan"
                  value={warisAnakPr}
                  min={0}
                  max={20}
                  isCurrency={false}
                  onChange={setWarisAnakPr}
                />
              </div>

              <div className="flex flex-wrap gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer min-h-[36px]">
                  <input
                    type="checkbox"
                    checked={warisAyah}
                    onChange={(e) => setWarisAyah(e.target.checked)}
                    className="w-4 h-4 accent-emerald-600"
                  />
                  <span>Ayah masih hidup</span>
                </label>
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer min-h-[36px]">
                  <input
                    type="checkbox"
                    checked={warisIbu}
                    onChange={(e) => setWarisIbu(e.target.checked)}
                    className="w-4 h-4 accent-emerald-600"
                  />
                  <span>Ibu masih hidup</span>
                </label>
              </div>

              <div className="p-4 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-800/70 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-800 dark:text-emerald-300">
                    <Scale className="w-4 h-4" />
                    <span>Estimasi Pembagian Faraid (QS. An-Nisa: 11–12)</span>
                  </div>
                  {(faraidResult.isAwl || faraidResult.isRadd) && (
                    <span className="text-[11px] font-bold text-amber-700 dark:text-amber-300">
                      {faraidResult.isAwl ? "Penyesuaian 'Awl" : 'Penyesuaian Radd'}
                    </span>
                  )}
                </div>

                {faraidResult.items.length === 0 ? (
                  <div className="text-xs text-slate-600 dark:text-slate-300">
                    Pilih minimal satu ahli waris di atas (Pasangan, Orang Tua, atau Anak).
                  </div>
                ) : (
                  <div className="space-y-2">
                    {faraidResult.items.map((row) => (
                      <div
                        key={row.heir}
                        className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-emerald-200/70 dark:border-emerald-800/60 flex flex-wrap items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                            {row.heir} · <span className="text-emerald-700 dark:text-emerald-400">{row.portionLabel}</span>
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">{row.note}</div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="font-mono text-sm font-extrabold text-emerald-800 dark:text-emerald-300 tabular-nums">
                            {formatRp(row.amount)}
                          </div>
                          <div className="text-[10px] text-slate-500 dark:text-slate-400 tabular-nums">
                            {row.percent.toFixed(1)}%
                          </div>
                        </div>
                      </div>
                    ))}
                    {faraidResult.unallocated > 100 && (
                      <div className="text-[11px] text-amber-800 dark:text-amber-300">
                        Sisa belum terbagi {formatRp(faraidResult.unallocated)} (diserahkan ke Baitul Mal / ashabah terdekat jika tidak ada ahli waris lain).
                      </div>
                    )}
                  </div>
                )}

                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed pt-1 border-t border-emerald-200/70 dark:border-emerald-800/60">
                  Urutan sebelum waris: (1) Biaya pengurusan jenazah, (2) Pelunasan seluruh hutang mayit, (3) Wasiat maksimal 1/3 harta. Untuk ahli waris cabang (kakek, saudara kandung, cucu/mahjub) konsultasikan ke ulama/KUA setempat.
                </p>
              </div>
            </div>
          )}

          {zakatType === 'kurban' && (
            <div className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">Jenis Hewan Kurban</span>
                  <select
                    value={qurbanAnimal}
                    onChange={(e) => {
                      const next = e.target.value as 'kambing' | 'sapi';
                      setQurbanAnimal(next);
                      setQurbanPrice(next === 'kambing' ? 3200000 : 21000000);
                      setQurbanSharers(next === 'kambing' ? 1 : 7);
                    }}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-slate-100"
                  >
                    <option value="kambing">Kambing / Domba (1 Orang)</option>
                    <option value="sapi">Sapi / Kerbau (Patungan 1–7 Orang)</option>
                  </select>
                </label>
                <NumericField
                  label="Estimasi Harga Hewan (Rp)"
                  value={qurbanPrice}
                  onChange={setQurbanPrice}
                />
                {qurbanAnimal === 'sapi' && (
                  <NumericField
                    label="Jumlah Peserta Patungan (1–7)"
                    value={qurbanSharers}
                    min={1}
                    max={7}
                    isCurrency={false}
                    onChange={(v) => setQurbanSharers(Math.max(1, Math.min(7, v || 1)))}
                  />
                )}
              </div>

              <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/70 space-y-1">
                <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                  <Calculator className="w-4 h-4" />
                  <span>
                    {qurbanAnimal === 'kambing'
                      ? 'Biaya Kurban 1 Ekor Kambing / Domba'
                      : `Biaya Patungan Sapi per Orang (${Math.max(1, Math.min(7, qurbanSharers))} Peserta)`}
                  </span>
                </div>
                <div className="font-mono text-2xl font-extrabold tabular-nums text-emerald-800 dark:text-emerald-200">
                  {formatRp(
                    qurbanAnimal === 'kambing'
                      ? qurbanPrice
                      : Math.ceil(qurbanPrice / Math.max(1, Math.min(7, qurbanSharers)))
                  )}
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-300">
                  Waktu penyembelihan: {QURBAN_GUIDE_DATA.waktu}
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50/90 dark:bg-slate-800/45 border border-slate-200 dark:border-slate-800 space-y-2">
                <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  Syarat Sah Hewan &amp; Adab Pembagian Daging
                </div>
                <ul className="list-disc pl-4 space-y-1 text-xs text-slate-600 dark:text-slate-300">
                  {QURBAN_GUIDE_DATA.syaratHewan.map((rule) => (
                    <li key={rule}>{rule}</li>
                  ))}
                </ul>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed pt-1 border-t border-slate-200/70 dark:border-slate-700/60">
                  {QURBAN_GUIDE_DATA.pembagian}
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                    Doa Menyembelih Hewan Kurban ({QURBAN_GUIDE_DATA.dalil})
                  </span>
                  <button
                    type="button"
                    onClick={() => speakArabicOrIndo(QURBAN_GUIDE_DATA.doaArabic, 'ar-SA')}
                    className="min-h-[32px] px-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px] font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1"
                  >
                    <Volume2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>Dengar</span>
                  </button>
                </div>
                <div className="arab-font text-xl text-right text-slate-900 dark:text-slate-100" dir="rtl">
                  {QURBAN_GUIDE_DATA.doaArabic}
                </div>
                <div className="text-xs italic text-emerald-700 dark:text-emerald-400">
                  {QURBAN_GUIDE_DATA.doaLatin}
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-300">
                  {QURBAN_GUIDE_DATA.doaIndo}
                </div>
              </div>
            </div>
          )}
        </div>
      ) : mode === 'hijaiyah' ? (
        <div className="space-y-5">
          {(() => {
            const activeHarakat =
              HIJAIYAH_HARAKAT.find((h) => h.id === selectedHarakatId) || HIJAIYAH_HARAKAT[0];
            const activeLetter = HIJAIYAH_LETTERS[selectedHijaiyahIdx] || HIJAIYAH_LETTERS[0];
            const isAlif = activeLetter.letter === 'ا';
            const displayLetter =
              selectedHarakatId === 'sukun' && isAlif
                ? 'أْ'
                : `${activeLetter.letter}${activeHarakat.mark}`;
            const spokenSample = `${activeLetter.name} · ${activeHarakat.vowelSuffix ? activeLetter.baseLatin.replace(/[aiu]$/i, '') + activeHarakat.vowelSuffix : activeLetter.baseLatin}`;
            return (
              <div className="space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    Pilih Harakat &amp; Ketuk Huruf untuk Mendengar Pelafalan
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {HIJAIYAH_HARAKAT.map((h) => (
                      <button
                        key={h.id}
                        type="button"
                        onClick={() => setSelectedHarakatId(h.id)}
                        className={`min-h-[32px] px-2.5 rounded-lg text-[11px] font-bold transition-colors ${
                          selectedHarakatId === h.id
                            ? 'bg-emerald-600 text-white'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {h.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Selected Letter Showcase */}
                <div className="p-4 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-800/70 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="w-16 h-16 rounded-2xl bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-700 flex items-center justify-center arab-font text-4xl font-bold text-emerald-700 dark:text-emerald-300 shrink-0">
                      {displayLetter}
                    </div>
                    <div className="min-w-0 space-y-0.5">
                      <div className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                        {activeLetter.name} · <span className="text-emerald-700 dark:text-emerald-400">{spokenSample}</span>
                      </div>
                      <div className="text-xs text-slate-600 dark:text-slate-300">
                        Makhraj: {activeLetter.makhraj}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => speakArabicOrIndo(displayLetter, 'ar-SA')}
                    className="min-h-[42px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5 shrink-0"
                  >
                    <Volume2 className="w-4 h-4" />
                    <span>Lafalkan</span>
                  </button>
                </div>

                {/* 29 Letters Grid (RTL visual ordering inside responsive grid) */}
                <div className="grid grid-cols-5 sm:grid-cols-7 md:grid-cols-10 gap-1.5" dir="rtl">
                  {HIJAIYAH_LETTERS.map((item, idx) => {
                    const isSelected = idx === selectedHijaiyahIdx;
                    const rendered = `${item.letter}${activeHarakat.mark}`;
                    return (
                      <button
                        key={item.name}
                        type="button"
                        onClick={() => {
                          setSelectedHijaiyahIdx(idx);
                          speakArabicOrIndo(rendered, 'ar-SA');
                        }}
                        className={`min-h-[58px] p-1.5 rounded-xl border flex flex-col items-center justify-center gap-0.5 transition-all active:scale-95 ${
                          isSelected
                            ? 'bg-emerald-600 border-emerald-600 text-white shadow-xs'
                            : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 hover:border-emerald-400'
                        }`}
                      >
                        <span className="arab-font text-2xl leading-none font-bold">{rendered}</span>
                        <span
                          dir="ltr"
                          className={`text-[10px] font-semibold leading-none ${
                            isSelected ? 'text-emerald-100' : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {item.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          {/* Juz 'Amma Anak Shortcut */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                <BookOpen className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>Daftar Hafalan Surat Pendek Juz &apos;Amma</span>
              </div>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">Ketuk untuk membaca</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {JUZ_AMMA_SHORTLIST.map((s) => (
                <button
                  key={s.nomor}
                  type="button"
                  onClick={() => {
                    if (onOpenSurah) {
                      onOpenSurah(s.nomor, 1);
                    } else {
                      onToast(`Buka QS. ${s.nama} (${s.nomor}) di tab Al-Qur'an`);
                    }
                  }}
                  className="min-h-[48px] p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 hover:border-emerald-500 text-left flex items-center justify-between gap-2 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                      {s.nomor}. {s.nama}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {s.arti} · {s.ayat} ayat
                    </div>
                  </div>
                  <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 shrink-0">
                    Buka
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : mode === 'amanah' ? (
        <div className="space-y-5">
          {(() => {
            const store: SedekahAmanahStore = sedekahAmanah || {
              monthlyTarget: 300000,
              sedekahLogs: [],
              amanahList: [],
            };
            const sedekahTypeLabel: Record<SedekahLogEntry['type'], string> = {
              subuh: 'Sedekah Subuh',
              jumat: 'Sedekah Jumat',
              infaq: 'Infaq / Yatim',
              wakaf: 'Wakaf',
            };
            const nowMonthPrefix = new Date().toISOString().slice(0, 7);
            const monthTotal = store.sedekahLogs
              .filter((x) => x.dateKey.startsWith(nowMonthPrefix))
              .reduce((acc, x) => acc + x.amount, 0);
            const pct = Math.min(100, Math.round((monthTotal / Math.max(1, store.monthlyTarget)) * 100));

            const addSedekah = (amountVal: number, cat: SedekahLogEntry['type'], noteText: string) => {
              if (!onUpdateSedekahAmanah || amountVal <= 0) return;
              const entry: SedekahLogEntry = {
                id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                dateKey: new Date().toISOString().slice(0, 10),
                amount: Math.round(amountVal),
                type: cat,
                note: noteText.trim(),
              };
              onUpdateSedekahAmanah({
                ...store,
                sedekahLogs: [entry, ...store.sedekahLogs].slice(0, 120),
              });
              setSedekahNote('');
              onToast(`${sedekahTypeLabel[cat]} ${formatRp(amountVal)} dicatat`);
            };

            const addAmanah = () => {
              if (!onUpdateSedekahAmanah || !amanahParty.trim()) {
                onToast('Masukkan nama pihak / penerima amanah.');
                return;
              }
              const item: AmanahDebtEntry = {
                id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                direction: amanahKind,
                person: amanahParty.trim(),
                amount: Math.max(0, Math.round(amanahAmount)),
                dueDate: amanahDue || undefined,
                note: amanahNote.trim(),
                settled: false,
                createdAt: Date.now(),
              };
              onUpdateSedekahAmanah({
                ...store,
                amanahList: [item, ...store.amanahList].slice(0, 80),
              });
              setAmanahParty('');
              setAmanahNote('');
              setAmanahDue('');
              onToast('Catatan amanah ditambahkan');
            };

            const openAmanahCount = store.amanahList.filter((a) => !a.settled).length;

            return (
              <>
                {/* Sedekah Subuh & Monthly Target */}
                <div className="p-4 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/70 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-bold text-emerald-900 dark:text-emerald-200 flex items-center gap-1.5">
                        <Coins className="w-4 h-4" />
                        <span>Catatan Sedekah Subuh &amp; Infaq Bulan Ini</span>
                      </div>
                      <div className="font-mono text-xl font-extrabold text-emerald-800 dark:text-emerald-300 tabular-nums mt-0.5">
                        {formatRp(monthTotal)}{' '}
                        <span className="text-xs font-sans font-semibold text-slate-600 dark:text-slate-400">
                          / target {formatRp(store.monthlyTarget)} ({pct}%)
                        </span>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => addSedekah(10000, 'subuh', 'Sedekah Subuh harian')}
                        className="min-h-[36px] px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                      >
                        + Subuh 10rb
                      </button>
                      <button
                        type="button"
                        onClick={() => addSedekah(25000, 'jumat', 'Infaq hari Jumat')}
                        className="min-h-[36px] px-3 rounded-lg bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300 text-xs font-semibold"
                      >
                        + Jumat 25rb
                      </button>
                    </div>
                  </div>
                  <div className="h-2 w-full rounded-full bg-emerald-200/70 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-emerald-600 dark:bg-emerald-400 transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 pt-1">
                    <NumericField
                      label="Nominal Sedekah (Rp)"
                      value={sedekahAmount}
                      onChange={setSedekahAmount}
                    />
                    <NumericField
                      label="Target Bulanan (Rp)"
                      value={store.monthlyTarget}
                      onChange={(val) =>
                        onUpdateSedekahAmanah?.({
                          ...store,
                          monthlyTarget: Math.max(10000, val),
                        })
                      }
                    />
                    <label className="block space-y-1">
                      <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">Jenis</span>
                      <select
                        value={sedekahCat}
                        onChange={(e) => setSedekahCat(e.target.value as 'subuh' | 'jumat' | 'infaq' | 'wakaf')}
                        className="w-full min-h-[44px] px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-slate-100"
                      >
                        <option value="subuh">Sedekah Subuh</option>
                        <option value="jumat">Sedekah Jumat</option>
                        <option value="infaq">Infaq / Yatim</option>
                        <option value="wakaf">Wakaf</option>
                      </select>
                    </label>
                    <div className="flex items-end">
                      <button
                        type="button"
                        onClick={() => addSedekah(sedekahAmount, sedekahCat, sedekahNote)}
                        className="w-full min-h-[44px] px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center justify-center gap-1"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Catat Sedekah</span>
                      </button>
                    </div>
                  </div>
                  <input
                    type="text"
                    value={sedekahNote}
                    onChange={(e) => setSedekahNote(e.target.value)}
                    placeholder="Catatan singkat opsional (misal: kotak amal masjid / anak yatim)"
                    className="w-full min-h-[38px] px-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
                  />

                  {store.sedekahLogs.length > 0 && (
                    <div className="space-y-1.5 max-h-48 overflow-y-auto pt-1">
                      {store.sedekahLogs.slice(0, 12).map((log) => (
                        <div
                          key={log.id}
                          className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-emerald-200/60 dark:border-emerald-800/50 text-xs"
                        >
                          <div className="min-w-0">
                            <span className="font-bold text-slate-900 dark:text-slate-100">{sedekahTypeLabel[log.type]}</span>
                            <span className="text-slate-500 dark:text-slate-400">
                              {' '}· {log.dateKey}{log.note ? ` · ${log.note}` : ''}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                              {formatRp(log.amount)}
                            </span>
                            <button
                              type="button"
                              aria-label="Hapus catatan sedekah"
                              onClick={() =>
                                onUpdateSedekahAmanah?.({
                                  ...store,
                                  sedekahLogs: store.sedekahLogs.filter((x) => x.id !== log.id),
                                })
                              }
                              className="p-1 text-slate-400 hover:text-rose-600"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Amanah & Hutang-Piutang */}
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/45 border border-slate-200 dark:border-slate-700 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                        <Users className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                        <span>Pengingat Amanah, Hutang &amp; Piutang ({openAmanahCount} aktif)</span>
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        QS. Al-Baqarah: 282 memerintahkan mencatat urusan hutang-piutang agar terjaga amanah.
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <label className="block space-y-1">
                      <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">Jenis Catatan</span>
                      <select
                        value={amanahKind}
                        onChange={(e) => setAmanahKind(e.target.value as 'hutang' | 'piutang' | 'amanah')}
                        className="w-full min-h-[44px] px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-slate-100"
                      >
                        <option value="hutang">Kewajiban / Saya Berhutang</option>
                        <option value="piutang">Piutang / Orang Berhutang ke Saya</option>
                        <option value="amanah">Amanah / Barang Titipan</option>
                      </select>
                    </label>
                    <label className="block space-y-1">
                      <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">Nama Pihak</span>
                      <input
                        type="text"
                        value={amanahParty}
                        onChange={(e) => setAmanahParty(e.target.value)}
                        placeholder="Misal: Mas Ahmad / Koperasi"
                        className="w-full min-h-[44px] px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
                      />
                    </label>
                    <NumericField
                      label="Nominal (Rp, 0 jika barang)"
                      value={amanahAmount}
                      onChange={setAmanahAmount}
                    />
                    <label className="block space-y-1">
                      <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">Jatuh Tempo (Opsional)</span>
                      <input
                        type="date"
                        value={amanahDue}
                        onChange={(e) => setAmanahDue(e.target.value)}
                        className="w-full min-h-[44px] px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
                      />
                    </label>
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={amanahNote}
                      onChange={(e) => setAmanahNote(e.target.value)}
                      placeholder="Keterangan singkat..."
                      className="flex-1 min-h-[42px] px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
                    />
                    <button
                      type="button"
                      onClick={addAmanah}
                      className="min-h-[42px] px-4 rounded-xl bg-slate-800 dark:bg-emerald-600 text-white text-xs font-semibold shrink-0"
                    >
                      Simpan Amanah
                    </button>
                  </div>

                  {store.amanahList.length > 0 && (
                    <div className="space-y-2">
                      {store.amanahList.map((item) => (
                        <div
                          key={item.id}
                          className={`p-3 rounded-xl border flex flex-wrap items-center justify-between gap-2 ${
                            item.settled
                              ? 'bg-slate-100/70 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800 opacity-70'
                              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className={`text-xs font-bold ${item.settled ? 'line-through text-slate-500' : 'text-slate-900 dark:text-slate-100'}`}>
                              {item.direction === 'hutang' ? 'Hutang' : item.direction === 'piutang' ? 'Piutang' : 'Amanah'} · {item.person}
                              {item.amount > 0 ? ` (${formatRp(item.amount)})` : ''}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400">
                              {item.dueDate ? `Tempo ${item.dueDate}` : 'Tanpa tenggat'}
                              {item.note ? ` · ${item.note}` : ''}
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateSedekahAmanah?.({
                                  ...store,
                                  amanahList: store.amanahList.map((x) =>
                                    x.id === item.id ? { ...x, settled: !x.settled } : x
                                  ),
                                })
                              }
                              className={`min-h-[34px] px-2.5 rounded-lg text-[11px] font-bold border ${
                                item.settled
                                  ? 'bg-emerald-600 border-emerald-600 text-white'
                                  : 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                              }`}
                            >
                              {item.settled ? 'Lunas ✓' : 'Tandai Lunas'}
                            </button>
                            <button
                              type="button"
                              aria-label="Hapus catatan amanah"
                              onClick={() =>
                                onUpdateSedekahAmanah?.({
                                  ...store,
                                  amanahList: store.amanahList.filter((x) => x.id !== item.id),
                                })
                              }
                              className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-rose-600"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            );
          })()}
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
                <div className="flex items-center gap-2 shrink-0">
                  <div className="arab-font text-2xl font-bold text-emerald-800 dark:text-emerald-300" dir="rtl">
                    {item.arab}
                  </div>
                  <button
                    type="button"
                    aria-label={`Dengar ${item.latin}`}
                    onClick={() => speakArabicOrIndo(item.arab, 'ar-SA')}
                    className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-emerald-600 dark:text-emerald-400"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                  </button>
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
      ) : mode === 'jenazah' ? (
        <div className="space-y-4">
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                Pilih Jenis Kelamin / Usia Jenazah
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                Bacaan dhamir doa takbir ke-3 dan ke-4 menyesuaikan jenazah secara otomatis.
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'male', label: 'Laki-laki (-hu)' },
                  { id: 'female', label: 'Perempuan (-hā)' },
                  { id: 'child', label: 'Anak-anak' },
                ] as const
              ).map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setJenazahGender(g.id)}
                  className={`min-h-[36px] px-3 rounded-lg text-xs font-bold border ${
                    jenazahGender === g.id
                      ? 'bg-emerald-600 border-emerald-600 text-white'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            {JENAZAH_TAKBIR_STEPS.map((item) => {
              const arab =
                jenazahGender === 'female' && item.femaleArabic
                  ? item.femaleArabic
                  : jenazahGender === 'child' && item.childArabic
                    ? item.childArabic
                    : item.maleArabic;
              const latin =
                jenazahGender === 'female' && item.femaleLatin
                  ? item.femaleLatin
                  : jenazahGender === 'child' && item.childLatin
                    ? item.childLatin
                    : item.maleLatin;
              const indo =
                jenazahGender === 'female' && item.femaleIndo
                  ? item.femaleIndo
                  : jenazahGender === 'child' && item.childIndo
                    ? item.childIndo
                    : item.maleIndo;
              return (
                <div
                  key={item.id}
                  className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/45 border border-slate-200 dark:border-slate-800 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="w-7 h-7 rounded-lg bg-emerald-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
                        {item.takbirNum}
                      </span>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">{item.title}</h3>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => speakArabicOrIndo(arab, 'ar-SA')}
                        className="min-h-[32px] px-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1"
                      >
                        <Volume2 className="w-3 h-3 text-emerald-600" />
                        <span>Dengar</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => copyGuideCard(item.title, arab, latin, indo)}
                        className="min-h-[32px] px-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1"
                      >
                        <Copy className="w-3 h-3" />
                        <span>Salin</span>
                      </button>
                    </div>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{item.summary}</p>
                  <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1.5">
                    <div className="arab-font text-xl leading-[2.0] text-right text-slate-900 dark:text-slate-100" dir="rtl">
                      {arab}
                    </div>
                    <div className="text-xs italic text-emerald-700 dark:text-emerald-400">{latin}</div>
                    <div className="text-xs text-slate-600 dark:text-slate-300">{indo}</div>
                  </div>
                  <div className="text-[11px] text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 px-3 py-1.5 rounded-lg">
                    {item.dalil}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pt-2 space-y-2.5">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Adab Takziah, Ziarah Kubur &amp; Ketentuan Aqiqah
            </h3>
            {ZIARAH_AQIQAH_GUIDES.map((g) => (
              <div
                key={g.id}
                className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/45 border border-slate-200 dark:border-slate-800 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-bold text-slate-900 dark:text-slate-100">{g.title}</div>
                  <span className="text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-400">
                    {g.category}
                  </span>
                </div>
                {g.arabic && (
                  <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1.5">
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => speakArabicOrIndo(g.arabic!, 'ar-SA')}
                        className="min-h-[30px] px-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px] font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1"
                      >
                        <Volume2 className="w-3 h-3 text-emerald-600" />
                        <span>Dengar</span>
                      </button>
                    </div>
                    <div className="arab-font text-xl leading-[2.0] text-right text-slate-900 dark:text-slate-100" dir="rtl">
                      {g.arabic}
                    </div>
                    {g.latin && <div className="text-xs italic text-emerald-700 dark:text-emerald-400">{g.latin}</div>}
                  </div>
                )}
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{g.indo}</p>
                <div className="text-[11px] text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 px-3 py-1.5 rounded-lg">
                  {g.dalil}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : mode === 'keluarga' ? (
        <div className="space-y-3">
          {KELUARGA_SAKINAH_GUIDES.map((item) => (
            <div
              key={item.id}
              className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/45 border border-slate-200 dark:border-slate-800 space-y-2.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                    {item.topic}
                  </span>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">{item.title}</h3>
                </div>
                {item.arabic && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => speakArabicOrIndo(item.arabic!, 'ar-SA')}
                      className="min-h-[32px] px-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1"
                    >
                      <Volume2 className="w-3 h-3 text-emerald-600" />
                      <span>Dengar</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        copyGuideCard(item.title, item.arabic || '', item.latin || '', item.indo || '')
                      }
                      className="min-h-[32px] px-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1"
                    >
                      <Copy className="w-3 h-3" />
                      <span>Salin</span>
                    </button>
                  </div>
                )}
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{item.guidance}</p>
              {item.arabic && (
                <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1.5">
                  <div className="arab-font text-xl leading-[2.0] text-right text-slate-900 dark:text-slate-100" dir="rtl">
                    {item.arabic}
                  </div>
                  {item.latin && <div className="text-xs italic text-emerald-700 dark:text-emerald-400">{item.latin}</div>}
                  {item.indo && <div className="text-xs text-slate-600 dark:text-slate-300">{item.indo}</div>}
                </div>
              )}
              <div className="text-[11px] text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 px-3 py-1.5 rounded-lg">
                {item.dalil}
              </div>
            </div>
          ))}
        </div>
      ) : mode === 'hadits' ? (
        <Suspense fallback={<PanelSkeleton rows={4} />}>
          <HaditsArbainSection onToast={onToast} />
        </Suspense>
      ) : mode === 'muhasabah' ? (
        <Suspense fallback={<PanelSkeleton rows={4} />}>
          <MuhasabahJournalSection onToast={onToast} />
        </Suspense>
      ) : mode === 'ramadhan' ? (
        <Suspense fallback={<PanelSkeleton rows={5} />}>
          <RamadhanHubSection
            hijriOffset={hijriOffset}
            lat={lat}
            lon={lon}
            locationName={locationName}
            onOpenSurah={onOpenSurah}
            onToast={onToast}
          />
        </Suspense>
      ) : mode === 'silaturahmi' ? (
        <Suspense fallback={<PanelSkeleton rows={4} />}>
          <SilaturahmiCommunitySection onToast={onToast} />
        </Suspense>
      ) : mode === 'kartu' ? (
        <IslamicCardGenerator onToast={onToast} />
      ) : mode === 'rutin' ? (
        <IbadahRoutineHub
          qadhaSholat={
            qadhaSholat || { Fajr: 0, Dhuhr: 0, Asr: 0, Maghrib: 0, Isha: 0 }
          }
          onChangeQadhaSholat={onChangeQadhaSholat || (() => {})}
          qadhaPuasa={
            qadhaPuasa || { remaining: 0, completed: 0, updatedAt: Date.now() }
          }
          onChangeQadhaPuasa={onChangeQadhaPuasa || (() => {})}
          rawatib={rawatib || { dateKey: '', slotsDone: {} }}
          onToggleRawatibSlot={onToggleRawatibSlot || (() => {})}
          nightRoutine={
            nightRoutine || { dateKey: '', doneIds: [], qulCounts: {}, tasbihFatimah: 0 }
          }
          onUpdateNightRoutine={onUpdateNightRoutine || (() => {})}
          tahajudReminderEnabled={tahajudReminderEnabled}
          onEnableTahajudReminder={onEnableTahajudReminder || (() => {})}
          onOpenSurah={onOpenSurah}
          onToast={onToast}
        />
      ) : (
        <div className="space-y-4">
          {mode === 'haji_umroh' && (
            <div className="p-4 rounded-xl bg-amber-50/75 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/70 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-bold text-amber-950 dark:text-amber-200">
                    Penghitung Putaran Thawaf &amp; Sa&apos;i Interaktif (1–7)
                  </div>
                  <div className="text-[11px] text-amber-800 dark:text-amber-300">
                    {manasikRitual === 'thawaf'
                      ? manasikRound === 0
                        ? 'Mulai sejajar Hajar Aswad (lampu hijau). Putaran 1–3 sunnah Idhtiba & Raml bagi pria saat Umroh.'
                        : manasikRound <= 3
                          ? `Putaran ke-${manasikRound}/7 · Putaran 1–3 disunnahkan Raml (lari kecil) bagi pria, menghadap Hajar Aswad tiap putaran.`
                          : manasikRound < 7
                            ? `Putaran ke-${manasikRound}/7 · Berjalan biasa penuh kekhusyukan, perbanyak doa & istighfar.`
                            : "Selesai 7 putaran Thawaf! Lanjutkan ke Maqam Ibrahim untuk sholat sunnah 2 rakaat & minum Zamzam."
                      : manasikRound === 0
                        ? "Dimulai dari Bukit Shafa menghadap Ka'bah → berjalan ke Bukit Marwah (hitungan 1)."
                        : manasikRound < 7
                          ? `Lintasan ke-${manasikRound}/7 · ${manasikRound % 2 === 1 ? 'Menuju Bukit Shafa' : 'Menuju Bukit Marwah'} · Antara dua tanda hijau pria disunnahkan berlari kecil.`
                          : "Selesai 7 lintasan Sa'i di Bukit Marwah! Lanjutkan dengan Tahallul (memotong/mencukur rambut)."}
                  </div>
                </div>
                <div className="flex items-center gap-1 p-1 rounded-lg bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800">
                  <button
                    type="button"
                    onClick={() => {
                      setManasikRitual('thawaf');
                      setManasikRound(0);
                    }}
                    className={`min-h-[32px] px-2.5 rounded-md text-xs font-bold ${
                      manasikRitual === 'thawaf'
                        ? 'bg-emerald-600 text-white'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    Thawaf
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setManasikRitual('sai');
                      setManasikRound(0);
                    }}
                    className={`min-h-[32px] px-2.5 rounded-md text-xs font-bold ${
                      manasikRitual === 'sai'
                        ? 'bg-emerald-600 text-white'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    Sa&apos;i
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    vibrate(manasikRound + 1 === 7 ? 120 : 35);
                    setManasikRound((r) => (r >= 7 ? 0 : r + 1));
                  }}
                  className="flex-1 min-h-[48px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white text-sm font-bold flex items-center justify-between transition-all"
                >
                  <span>
                    {manasikRound >= 7
                      ? 'Ulangi dari Awal (0/7)'
                      : `Ketuk Tambah ${manasikRitual === 'thawaf' ? 'Putaran' : 'Lintasan'} Berikutnya`}
                  </span>
                  <span className="font-mono text-lg font-extrabold tabular-nums">{manasikRound}/7</span>
                </button>
                <button
                  type="button"
                  onClick={() => setManasikRound(0)}
                  aria-label="Reset hitungan manasik"
                  className="min-h-[48px] px-3.5 rounded-xl bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
              </div>
            </div>
          )}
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
                    {(s.arab || s.latin) && (
                      <button
                        type="button"
                        onClick={() => speakArabicOrIndo(s.arab || s.latin, s.arab ? 'ar-SA' : 'id-ID')}
                        aria-label={`Dengar bacaan ${s.title}`}
                        className="min-h-[30px] px-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1"
                      >
                        <Volume2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                        <span className="hidden sm:inline">Dengar</span>
                      </button>
                    )}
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
