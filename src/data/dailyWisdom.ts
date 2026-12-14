import type {
  LockscreenWisdomConfig,
  WisdomFilterMode,
  WisdomIntervalHours,
  WisdomThemeMode,
} from '../types/app';

export interface DailyWisdomEntry {
  id: string;
  kind: 'ayat' | 'hadits';
  arabic: string;
  translation: string;
  source: string;
  surahNum?: number;
  ayatNum?: number;
}

export const DAILY_WISDOM_LIST: DailyWisdomEntry[] = [
  {
    id: 'ayat-insyirah-5-6',
    kind: 'ayat',
    arabic: 'فَإِنَّ مَعَ الْعُسْرِ يُسْرًا ۝ إِنَّ مَعَ الْعُسْرِ يُسْرًا',
    translation: 'Sesungguhnya bersama kesulitan ada kemudahan. Sesungguhnya bersama kesulitan ada kemudahan.',
    source: 'QS. Al-Insyirah: 5–6',
    surahNum: 94,
    ayatNum: 5,
  },
  {
    id: 'hadits-niat',
    kind: 'hadits',
    arabic: 'إِنَّمَا الأَعْمَالُ بِالنِّيَّاتِ، وَإِنَّمَا لِكُلِّ امْرِئٍ مَا نَوَى',
    translation: 'Sesungguhnya setiap amal perbuatan tergantung pada niatnya, dan setiap orang akan mendapat balasan sesuai apa yang ia niatkan.',
    source: 'HR. Bukhari & Muslim',
  },
  {
    id: 'ayat-baqarah-152',
    kind: 'ayat',
    arabic: 'فَاذْكُرُونِي أَذْكُرْكُمْ وَاشْكُرُوا لِي وَلَا تَكْفُرُونِ',
    translation: 'Ingatlah Aku, niscaya Aku akan mengingat kalian. Bersyukurlah kepada-Ku dan janganlah kalian mengingkari nikmat-Ku.',
    source: 'QS. Al-Baqarah: 152',
    surahNum: 2,
    ayatNum: 152,
  },
  {
    id: 'hadits-mukmin-ajaib',
    kind: 'hadits',
    arabic: 'عَجَبًا لِأَمْرِ الْمُؤْمِنِ إِنَّ أَمْرَهُ كُلَّهُ خَيْرٌ، إِنْ أَصَابَتْهُ سَرَّاءُ شَكَرَ وَإِنْ أَصَابَتْهُ ضَرَّاءُ صَبَرَ',
    translation: 'Sungguh menakjubkan urusan seorang mukmin: seluruh urusannya baik baginya. Jika mendapat kelapangan ia bersyukur, dan jika ditimpa kesulitan ia bersabar.',
    source: 'HR. Muslim',
  },
  {
    id: 'ayat-rad-28',
    kind: 'ayat',
    arabic: 'أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ',
    translation: 'Ingatlah, hanya dengan mengingat Allah hati menjadi tenteram.',
    source: 'QS. Ar-Ra’d: 28',
    surahNum: 13,
    ayatNum: 28,
  },
  {
    id: 'hadits-khairukum-quran',
    kind: 'hadits',
    arabic: 'خَيْرُكُمْ مَنْ تَعَلَّمَ الْقُرْآنَ وَعَلَّمَهُ',
    translation: 'Sebaik-baik kalian adalah orang yang mempelajari Al-Qur’an dan mengajarkannya.',
    source: 'HR. Bukhari',
  },
  {
    id: 'ayat-talaq-2-3',
    kind: 'ayat',
    arabic: 'وَمَنْ يَتَّقِ اللَّهَ يَجْعَلْ لَهُ مَخْرَجًا ۝ وَيَرْزُقْهُ مِنْ حَيْثُ لَا يَحْتَسِبُ',
    translation: 'Barang siapa bertakwa kepada Allah, niscaya Dia akan membukakan jalan keluar baginya dan memberinya rezeki dari arah yang tiada disangka-sangka.',
    source: 'QS. At-Talaq: 2–3',
    surahNum: 65,
    ayatNum: 2,
  },
  {
    id: 'hadits-istiqamah',
    kind: 'hadits',
    arabic: 'أَحَبُّ الأَعْمَالِ إِلَى اللَّهِ أَدْوَمُهَا وَإِنْ قَلَّ',
    translation: 'Amalan yang paling dicintai oleh Allah adalah amalan yang konsisten dikerjakan meskipun sedikit.',
    source: 'HR. Bukhari & Muslim',
  },
  {
    id: 'ayat-baqarah-286',
    kind: 'ayat',
    arabic: 'لَا يُكَلِّفُ اللَّهُ نَفْسًا إِلَّا وُسْعَهَا',
    translation: 'Allah tidak membebani seseorang melainkan sesuai dengan kesanggupannya.',
    source: 'QS. Al-Baqarah: 286',
    surahNum: 2,
    ayatNum: 286,
  },
  {
    id: 'hadits-senyum-sedekah',
    kind: 'hadits',
    arabic: 'تَبَسُّمُكَ فِي وَجْهِ أَخِيكَ لَكَ صَدَقَةٌ',
    translation: 'Senyummu di hadapan saudaramu adalah sedekah bagimu.',
    source: 'HR. Tirmidzi',
  },
  {
    id: 'ayat-ibrahim-7',
    kind: 'ayat',
    arabic: 'لَئِنْ شَكَرْتُمْ لَأَزِيدَنَّكُمْ',
    translation: 'Sesungguhnya jika kamu bersyukur, pasti Kami akan menambah nikmat kepadamu.',
    source: 'QS. Ibrahim: 7',
    surahNum: 14,
    ayatNum: 7,
  },
  {
    id: 'hadits-dzikir-ringan',
    kind: 'hadits',
    arabic: 'كَلِمَتَانِ خَفِيفَتَانِ عَلَى اللِّسَانِ ثَقِيلَتَانِ فِي الْمِيزَانِ: سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ',
    translation: 'Dua kalimat yang ringan di lisan namun berat di timbangan amal: Subhanallahi wa bihamdihi, Subhanallahil ‘Azhim.',
    source: 'HR. Bukhari & Muslim',
  },
  {
    id: 'ayat-ghafir-60',
    kind: 'ayat',
    arabic: 'وَقَالَ رَبُّكُمُ ادْعُونِي أَسْتَجِبْ لَكُمْ',
    translation: 'Dan Tuhanmu berfirman: Berdoalah kepada-Ku, niscaya akan Aku perkenankan bagimu.',
    source: 'QS. Ghafir: 60',
    surahNum: 40,
    ayatNum: 60,
  },
  {
    id: 'hadits-bermanfaat',
    kind: 'hadits',
    arabic: 'خَيْرُ النَّاسِ أَنْفَعُهُمْ لِلنَّاسِ',
    translation: 'Sebaik-baik manusia adalah yang paling bermanfaat bagi sesama manusia.',
    source: 'HR. Ahmad & Thabrani',
  },
  {
    id: 'ayat-ali-imran-139',
    kind: 'ayat',
    arabic: 'وَلَا تَهِنُوا وَلَا تَحْزَنُوا وَأَنْتُمُ الْأَعْلَوْنَ إِنْ كُنْتُمْ مُؤْمِنِينَ',
    translation: 'Janganlah kamu bersikap lemah dan janganlah pula bersedih hati, padahal kamulah orang-orang yang paling tinggi derajatnya jika beriman.',
    source: 'QS. Ali ‘Imran: 139',
    surahNum: 3,
    ayatNum: 139,
  },
  {
    id: 'hadits-mudahkan-urusan',
    kind: 'hadits',
    arabic: 'يَسِّرُوا وَلَا تُعَسِّرُوا، وَبَشِّرُوا وَلَا تُنَفِّرُوا',
    translation: 'Permudahlah urusan dan jangan mempersulit, berilah kabar gembira dan jangan membuat orang menjauh.',
    source: 'HR. Bukhari & Muslim',
  },
  {
    id: 'ayat-zumar-53',
    kind: 'ayat',
    arabic: 'لَا تَقْنَطُوا مِنْ رَحْمَةِ اللَّهِ ۚ إِنَّ اللَّهَ يَغْفِرُ الذُّنُوبَ جَمِيعًا',
    translation: 'Janganlah kamu berputus asa dari rahmat Allah. Sesungguhnya Allah mengampuni dosa-dosa semuanya.',
    source: 'QS. Az-Zumar: 53',
    surahNum: 39,
    ayatNum: 53,
  },
  {
    id: 'hadits-hati-amal',
    kind: 'hadits',
    arabic: 'إِنَّ اللَّهَ لَا يَنْظُرُ إِلَى صُوَرِكُمْ وَأَمْوَالِكُمْ وَلَكِنْ يَنْظُرُ إِلَى قُلُوبِكُمْ وَأَعْمَالِكُمْ',
    translation: 'Sesungguhnya Allah tidak memandang rupa dan harta kalian, tetapi memandang hati dan amal perbuatan kalian.',
    source: 'HR. Muslim',
  },
  {
    id: 'ayat-anfal-46',
    kind: 'ayat',
    arabic: 'وَاصْبِرُوا ۚ إِنَّ اللَّهَ مَعَ الصَّابِرِينَ',
    translation: 'Dan bersabarlah kamu. Sesungguhnya Allah beserta orang-orang yang sabar.',
    source: 'QS. Al-Anfal: 46',
    surahNum: 8,
    ayatNum: 46,
  },
  {
    id: 'hadits-menjaga-allah',
    kind: 'hadits',
    arabic: 'احْفَظِ اللَّهَ يَحْفَظْكَ، احْفَظِ اللَّهَ تَجِدْهُ تُجَاهَكَ',
    translation: 'Jagalah perintah Allah, niscaya Allah menjagamu. Jagalah Allah, niscaya engkau mendapati-Nya selalu di hadapanmu.',
    source: 'HR. Tirmidzi',
  },
  {
    id: 'ayat-luqman-17',
    kind: 'ayat',
    arabic: 'يَا بُنَيَّ أَقِمِ الصَّلَاةَ وَأْمُرْ بِالْمَعْرُوفِ وَانْهَ عَنِ الْمُنْكَرِ وَاصْبِرْ عَلَىٰ مَا أَصَابَكَ',
    translation: 'Wahai anakku, dirikanlah sholat, suruhlah manusia berbuat kebaikan, cegahlah kemungkaran, dan bersabarlah atas apa yang menimpamu.',
    source: 'QS. Luqman: 17',
    surahNum: 31,
    ayatNum: 17,
  },
  {
    id: 'hadits-doa-mudah',
    kind: 'hadits',
    arabic: 'اللَّهُمَّ أَعِنِّي عَلَى ذِكْرِكَ وَشُكْرِكَ وَحُسْنِ عِبَادَتِكَ',
    translation: 'Ya Allah, tolonglah aku agar senantiasa mengingat-Mu, bersyukur kepada-Mu, dan memperbagus ibadah kepada-Mu.',
    source: 'HR. Abu Dawud & Nasa’i',
  },
];

export const DEFAULT_LOCKSCREEN_WISDOM_CONFIG: LockscreenWisdomConfig = {
  enabled: true,
  filter: 'all',
  intervalHours: 3,
  offset: 0,
  theme: 'emerald',
};

export function normalizeWisdomConfig(raw?: Partial<LockscreenWisdomConfig> | null): LockscreenWisdomConfig {
  const filter: WisdomFilterMode =
    raw?.filter === 'ayat' || raw?.filter === 'hadits' ? raw.filter : 'all';
  const intervalHours: WisdomIntervalHours =
    raw?.intervalHours === 1 ||
    raw?.intervalHours === 3 ||
    raw?.intervalHours === 6 ||
    raw?.intervalHours === 24
      ? raw.intervalHours
      : 3;
  const enabled = typeof raw?.enabled === 'boolean' ? raw.enabled : true;
  const offset = Number.isFinite(raw?.offset) ? Math.max(0, Math.floor(Number(raw?.offset))) : 0;
  const theme: WisdomThemeMode =
    raw?.theme === 'dark' || raw?.theme === 'light' ? raw.theme : 'emerald';
  return { enabled, filter, intervalHours, offset, theme };
}

export function loadLockscreenWisdomConfig(): LockscreenWisdomConfig {
  try {
    const raw = localStorage.getItem('lockscreenWisdomConfig');
    if (raw) {
      return normalizeWisdomConfig(JSON.parse(raw) as Partial<LockscreenWisdomConfig>);
    }
  } catch {
    // ignore storage errors
  }
  return { ...DEFAULT_LOCKSCREEN_WISDOM_CONFIG };
}

export function saveLockscreenWisdomConfig(cfg: LockscreenWisdomConfig): void {
  try {
    localStorage.setItem('lockscreenWisdomConfig', JSON.stringify(cfg));
  } catch {
    // ignore
  }
}

export function getFilteredWisdomPool(filter: WisdomFilterMode): DailyWisdomEntry[] {
  if (filter === 'all') return DAILY_WISDOM_LIST;
  return DAILY_WISDOM_LIST.filter((item) => item.kind === filter);
}

export function selectWisdomItem(
  config: LockscreenWisdomConfig,
  nowMs: number = Date.now()
): { item: DailyWisdomEntry; nextRotateAtMs: number } {
  const pool = getFilteredWisdomPool(config.filter);
  const intervalMs = config.intervalHours * 3_600_000;
  const bucket = Math.floor(nowMs / intervalMs);
  const idx = ((bucket + config.offset) % pool.length + pool.length) % pool.length;
  const nextRotateAtMs = (bucket + 1) * intervalMs;
  return {
    item: pool[idx],
    nextRotateAtMs,
  };
}
