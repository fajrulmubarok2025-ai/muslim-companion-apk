import type { FamilyCityConfig, RegionalLanguage, SpeechRateOption } from '../types/app';

export const REGIONAL_LANGUAGE_LABELS: Record<RegionalLanguage, string> = {
  id: 'Indonesia',
  jw: 'Basa Jawa',
  su: 'Basa Sunda',
  ms: 'Melayu',
  bnj: 'Banjar',
  bug: 'Bugis',
};

const REGIONAL_NOTES: Record<RegionalLanguage, string[]> = {
  id: [
    'Semoga Allah memberkahi langkah dan ibadah hari ini.',
    'Jaga sholat tepat waktu, hati pun menjadi tenang.',
    'Perbanyak istighfar, dzikir, dan sedekah di waktu lapang.',
    'Setiap amal baik sekecil apa pun dicatat sebagai kebaikan.',
    'Luangkan waktu sejenak untuk menyapa keluarga dan orang tua.',
  ],
  jw: [
    'Mugi Gusti Allah maringi berkah dhateng langkah lan ibadah dinten menika.',
    'Jagi sholat tepat wekdal, insyaAllah manah dados ayem lan tentrem.',
    'Kathahaken istighfar, dzikir, lan sedekah nalika wekdal longgar.',
    'Saben amal sae senajan alit, tetep dipuncathet dados kesaenan.',
    'Ampun kesupen nyapa kulawarga lan tiyang sepuh kanthi sae.',
  ],
  su: [
    'Mugia Allah maparin kaberkahan kana léngkah sareng ibadah dinten ieu.',
    'Jagi solat tepat waktos, insyaAllah manah janten tengtrem sareng tenang.',
    'Seueurkeun istighfar, dzikir, sareng sedekah dina waktos luang.',
    'Unggal amal saé sanajan alit, tetep dicatet janten kahadéan.',
    'Ulah hilap nyapa kulawargi sareng sepuh kalayan lemah lembut.',
  ],
  ms: [
    'Semoga Allah memberkati langkah dan amal ibadah hari ini.',
    'Pelihara solat tepat pada waktunya, hati pasti menjadi tenang.',
    'Perbanyakkan istighfar, zikir, dan sedekah ketika ada kelapangan.',
    'Setiap kebaikan walau sekecil zarah tetap dicatat sebagai pahala.',
    'Luangkan masa seketika untuk bertanya khabar ibu bapa dan keluarga.',
  ],
  bnj: [
    'Mudahan Allah mambari barkat gasan langkah wan ibadah hari ini.',
    'Jaga sambahyang tepat waktu, hati jadi tanang wan nyaman.',
    'Banyak-banyak baistighfar, badzikir, wan basadakah pas ada kasampatan.',
    'Saban gawian baik biar halus tatap dicatat jadi pahala.',
    'Jangan kada ingat manyapa urang tuha wan kula-kula di rumah.',
  ],
  bug: [
    'Mammuare Allataala napabarakkai lampa sibawa ibada essoé.',
    'Jagai sempajang ri wettunna, namatennang atié.',
    'Pegaigi istighfar, zikiri, sibawa sidakka ri wettu malongangngé.',
    'Tunggeng gauk madécéng namoni baiccu, tetto riuki deceng.',
    'Aja luppai makkutana karéba ri tomatoa sibawa kaluargata.',
  ],
};

export function getRegionalWisdomNote(
  lang: RegionalLanguage = 'id',
  seedIndex = 0
): string {
  const list = REGIONAL_NOTES[lang] || REGIONAL_NOTES.id;
  return list[Math.abs(seedIndex) % list.length];
}

export function getRegionalGreeting(
  lang: RegionalLanguage = 'id',
  hour = new Date().getHours()
): string {
  if (lang === 'jw') {
    if (hour < 10) return 'Sugeng enjang, mugi berkah';
    if (hour < 15) return 'Sugeng siang, ampun lali sholat';
    if (hour < 18) return 'Sugeng sonten, wekdalipun dzikir';
    return 'Sugeng ndalu, mugi ayem tentrem';
  }
  if (lang === 'su') {
    if (hour < 10) return 'Wilujeng énjing, mugia berkah';
    if (hour < 15) return 'Wilujeng siang, ulah hilap solat';
    if (hour < 18) return 'Wilujeng sonten, waktosna dzikir';
    return 'Wilujeng wengi, mugia tengtrem';
  }
  if (lang === 'ms') {
    if (hour < 10) return 'Selamat pagi, semoga diberkati';
    if (hour < 15) return 'Selamat tengah hari, jaga solat tepat waktu';
    if (hour < 18) return 'Selamat petang, masa terbaik berzikir';
    return 'Selamat malam, luangkan tilawah dan doa';
  }
  if (lang === 'bnj') {
    if (hour < 10) return 'Salam baisukan, mudahan babarkat';
    if (hour < 15) return 'Salam tangah hari, jangan kada ingat sambahyang';
    if (hour < 18) return 'Salam kamarian, wayahnya badzikir';
    return 'Salam malam, tanangakan hati lawan doa';
  }
  if (lang === 'bug') {
    if (hour < 10) return 'Salama élé, mammuare barakka';
    if (hour < 15) return 'Salama tengnga esso, jagai sempajang';
    if (hour < 18) return 'Salama arawéng, wettu zikiri';
    return 'Salama wenni, matennang atié';
  }
  if (hour < 10) return 'Selamat pagi, semoga berkah';
  if (hour < 15) return 'Selamat siang, jaga sholat tepat waktu';
  if (hour < 18) return 'Selamat sore, waktunya dzikir petang';
  return 'Selamat malam, luangkan tilawah & tahajud';
}

export const FAMILY_CITY_PRESETS: FamilyCityConfig[] = [
  { name: 'Jakarta', lat: -6.2088, lon: 106.8456, timezoneLabel: 'WIB' },
  { name: 'Bandung', lat: -6.9175, lon: 107.6191, timezoneLabel: 'WIB' },
  { name: 'Semarang', lat: -6.9667, lon: 110.4167, timezoneLabel: 'WIB' },
  { name: 'Yogyakarta', lat: -7.7956, lon: 110.3695, timezoneLabel: 'WIB' },
  { name: 'Surabaya', lat: -7.2575, lon: 112.7521, timezoneLabel: 'WIB' },
  { name: 'Medan', lat: 3.5952, lon: 98.6722, timezoneLabel: 'WIB' },
  { name: 'Padang', lat: -0.9471, lon: 100.4172, timezoneLabel: 'WIB' },
  { name: 'Palembang', lat: -2.9761, lon: 104.7754, timezoneLabel: 'WIB' },
  { name: 'Banjarmasin', lat: -3.3194, lon: 114.5908, timezoneLabel: 'WITA' },
  { name: 'Makassar', lat: -5.1477, lon: 119.4327, timezoneLabel: 'WITA' },
  { name: 'Balikpapan', lat: -1.2379, lon: 116.8529, timezoneLabel: 'WITA' },
  { name: 'Denpasar', lat: -8.6705, lon: 115.2126, timezoneLabel: 'WITA' },
  { name: 'Jayapura', lat: -2.5337, lon: 140.7181, timezoneLabel: 'WIT' },
  { name: 'Makkah', lat: 21.4225, lon: 39.8262, timezoneLabel: 'AST' },
  { name: 'Madinah', lat: 24.4672, lon: 39.6112, timezoneLabel: 'AST' },
];

export function speakIndonesianOrNative(text: string, rate: SpeechRateOption = 1): boolean {
  const clean = text.trim();
  if (!clean || typeof window === 'undefined') return false;
  const safeRate = rate === 0.8 || rate === 1.2 ? rate : 1;
  try {
    const bridge = (window as unknown as {
      AndroidBridge?: {
        speakTextStyled?: (
          t: string,
          lang: string,
          id: string,
          rate: number,
          pitch: number,
          preferMale: boolean
        ) => boolean;
        speakText?: (t: string, lang: string) => boolean;
      };
    }).AndroidBridge;
    if (bridge?.speakTextStyled) {
      return Boolean(bridge.speakTextStyled(clean, 'id-ID', `wisdom-${Date.now()}`, safeRate, 1.0, false));
    }
    if (bridge?.speakText) {
      return Boolean(bridge.speakText(clean, 'id-ID'));
    }
  } catch {
    // fallback to browser SpeechSynthesis
  }
  try {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(clean);
      utter.lang = 'id-ID';
      utter.rate = safeRate;
      window.speechSynthesis.speak(utter);
      return true;
    }
  } catch {
    // ignore
  }
  return false;
}

export function stopSpeechPlayback(): void {
  try {
    const bridge = (window as unknown as {
      AndroidBridge?: { stopSpeech?: () => void };
    }).AndroidBridge;
    bridge?.stopSpeech?.();
  } catch {
    // ignore
  }
  try {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  } catch {
    // ignore
  }
}
