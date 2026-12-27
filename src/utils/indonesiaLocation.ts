import { getNativeLastKnownLocation } from './notifications';

export interface KemenagCity {
  id: string;
  lokasi: string;
}

export interface IndonesiaTimezoneInfo {
  tz: 'Asia/Jakarta' | 'Asia/Makassar' | 'Asia/Jayapura';
  label: 'WIB' | 'WITA' | 'WIT';
  offsetMinutes: number;
}

export interface ResolvedGpsLocation {
  displayName: string;
  inIndonesia: boolean;
  kemenagCity: KemenagCity | null;
  tzInfo: IndonesiaTimezoneInfo | null;
  kecamatanName?: string;
  regencyName?: string;
  villageName?: string;
}

export interface ResolvedIpLocation {
  lat: number;
  lon: number;
  displayName: string;
  inIndonesia: boolean;
  kemenagCity: KemenagCity | null;
  tzInfo: IndonesiaTimezoneInfo | null;
}

export interface LocationSearchResult {
  kind: 'kemenag' | 'coords';
  id?: string;
  name: string;
  subtitle: string;
  lat?: number;
  lon?: number;
}

const KEMENAG_CITIES_CACHE_KEY = 'kemenagCitiesCacheV1';
const KEMENAG_CITIES_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const REVERSE_GEO_CACHE_KEY = 'gpsReverseGeoCacheV2';
const REVERSE_GEO_TTL_MS = 2 * 60 * 60 * 1000;
const EMSIFA_BASE = 'https://www.emsifa.com/api-wilayah-indonesia/api';
const EMSIFA_CACHE_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const VILLAGE_KEC_CACHE_KEY = 'indoVillageToKecCacheV1';
let memoryKemenagCities: KemenagCity[] | null = null;

export function computeGeoDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function isInIndonesia(lat: number, lon: number): boolean {
  return lat >= -11.5 && lat <= 6.5 && lon >= 94.5 && lon <= 141.5;
}

export function getIndonesiaTimezone(
  lat: number,
  lon: number,
  regionHint?: string
): IndonesiaTimezoneInfo | null {
  if (!isInIndonesia(lat, lon)) return null;

  const hint = (regionHint || '').toLowerCase();
  if (hint) {
    if (hint.includes('maluku') || hint.includes('papua')) {
      return { tz: 'Asia/Jayapura', label: 'WIT', offsetMinutes: 540 };
    }
    if (
      hint.includes('bali') ||
      hint.includes('nusa tenggara') ||
      hint.includes('kalimantan selatan') ||
      hint.includes('kalimantan timur') ||
      hint.includes('kalimantan utara') ||
      hint.includes('sulawesi') ||
      hint.includes('gorontalo')
    ) {
      return { tz: 'Asia/Makassar', label: 'WITA', offsetMinutes: 480 };
    }
    if (
      hint.includes('aceh') ||
      hint.includes('sumatera') ||
      hint.includes('sumatra') ||
      hint.includes('riau') ||
      hint.includes('jambi') ||
      hint.includes('bengkulu') ||
      hint.includes('bangka') ||
      hint.includes('lampung') ||
      hint.includes('banten') ||
      hint.includes('jakarta') ||
      hint.includes('jawa') ||
      hint.includes('yogyakarta') ||
      hint.includes('kalimantan barat') ||
      hint.includes('kalimantan tengah')
    ) {
      return { tz: 'Asia/Jakarta', label: 'WIB', offsetMinutes: 420 };
    }
  }

  // Fallback by longitude covering Sabang (95E) to Merauke (141E)
  if (lon >= 125.6) {
    return { tz: 'Asia/Jayapura', label: 'WIT', offsetMinutes: 540 };
  }
  if (lon >= 114.45) {
    return { tz: 'Asia/Makassar', label: 'WITA', offsetMinutes: 480 };
  }
  return { tz: 'Asia/Jakarta', label: 'WIB', offsetMinutes: 420 };
}

export async function fetchAllKemenagCities(): Promise<KemenagCity[]> {
  if (memoryKemenagCities && memoryKemenagCities.length > 0) {
    return memoryKemenagCities;
  }
  try {
    const raw = localStorage.getItem(KEMENAG_CITIES_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { updatedAt: number; data: KemenagCity[] };
      if (
        Array.isArray(parsed.data) &&
        parsed.data.length > 100 &&
        Date.now() - (parsed.updatedAt || 0) < KEMENAG_CITIES_TTL_MS
      ) {
        memoryKemenagCities = parsed.data;
        return parsed.data;
      }
    }
  } catch {
    // ignore corrupted cache
  }

  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 7000);
    const res = await fetch('https://api.myquran.com/v2/sholat/kota/semua', {
      signal: controller.signal,
    });
    window.clearTimeout(timer);
    const json = await res.json();
    if (json?.status && Array.isArray(json.data) && json.data.length > 0) {
      memoryKemenagCities = json.data as KemenagCity[];
      try {
        localStorage.setItem(
          KEMENAG_CITIES_CACHE_KEY,
          JSON.stringify({ updatedAt: Date.now(), data: memoryKemenagCities })
        );
      } catch {
        // ignore storage quota errors
      }
      return memoryKemenagCities;
    }
  } catch {
    // fall back to stale cache if available
    try {
      const raw = localStorage.getItem(KEMENAG_CITIES_CACHE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { data?: KemenagCity[] };
        if (Array.isArray(parsed.data) && parsed.data.length > 0) {
          memoryKemenagCities = parsed.data;
          return parsed.data;
        }
      }
    } catch {
      // ignore
    }
  }
  return [];
}

const CITY_NAME_ALIASES: Record<string, string> = {
  SOLO: 'SURAKARTA',
  JOGJA: 'YOGYAKARTA',
  YOGYA: 'YOGYAKARTA',
  JOGJAKARTA: 'YOGYAKARTA',
  MAKASAR: 'MAKASSAR',
  TANGSEL: 'TANGERANG SELATAN',
  PURWOKERTO: 'BANYUMAS',
  PURWODADI: 'GROBOGAN',
  UNGARAN: 'SEMARANG',
  SLAWI: 'TEGAL',
  KAJEN: 'PEKALONGAN',
  MUNGKID: 'MAGELANG',
  CARUBAN: 'MADIUN',
  MEJAYAN: 'MADIUN',
  KANIGORO: 'BLITAR',
  KEPANJEN: 'MALANG',
  SUMBER: 'CIREBON',
  CIBINONG: 'BOGOR',
  CIKARANG: 'BEKASI',
  TIGARAKSA: 'TANGERANG',
  SORONG: 'SORONG',
};

function applyCityAlias(norm: string): string {
  return CITY_NAME_ALIASES[norm] || norm;
}

function normalizeAdminName(input: string): string {
  const cleaned = input
    .toUpperCase()
    .replace(/\b(KABUPATEN|KAB\.?|KOTA ADMINISTRASI|KOTA ADM\.?|KOTA|KECAMATAN|KEC\.?|REGENCY|CITY|MUNICIPALITY|SUBDISTRICT|DISTRICT)\b/g, ' ')
    .replace(/[^A-Z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return applyCityAlias(cleaned);
}

function compactName(input: string): string {
  return normalizeAdminName(input)
    .replace(/\bDAN\b/g, '')
    .replace(/\s+/g, '');
}

export function matchKemenagCity(
  candidates: {
    city?: string;
    county?: string;
    town?: string;
    municipality?: string;
    cityDistrict?: string;
    state?: string;
  },
  cities: KemenagCity[]
): KemenagCity | null {
  if (!cities.length) return null;

  const jakartaCheck = [candidates.city, candidates.cityDistrict, candidates.state, candidates.county]
    .filter(Boolean)
    .join(' ')
    .toUpperCase();

  if (jakartaCheck.includes('KEPULAUAN SERIBU')) {
    const seribu = cities.find((c) => c.lokasi.includes('SERIBU'));
    if (seribu) return seribu;
  }
  if (
    jakartaCheck.includes('JAKARTA') &&
    !jakartaCheck.includes('BEKASI') &&
    !jakartaCheck.includes('TANGERANG') &&
    !jakartaCheck.includes('DEPOK') &&
    !jakartaCheck.includes('BOGOR')
  ) {
    const jkt = cities.find((c) => c.lokasi === 'KOTA JAKARTA');
    if (jkt) return jkt;
  }

  const orderedHints: Array<{ raw: string; preferPrefix: 'KOTA' | 'KAB.' | null }> = [];
  if (candidates.county) {
    orderedHints.push({
      raw: candidates.county,
      preferPrefix: /\bKOTA\b/i.test(candidates.county) ? 'KOTA' : 'KAB.',
    });
  }
  if (candidates.city) {
    orderedHints.push({
      raw: candidates.city,
      preferPrefix: /\bKAB/i.test(candidates.city) ? 'KAB.' : 'KOTA',
    });
  }
  if (candidates.municipality) {
    orderedHints.push({ raw: candidates.municipality, preferPrefix: null });
  }
  if (candidates.town) {
    orderedHints.push({ raw: candidates.town, preferPrefix: null });
  }
  if (candidates.cityDistrict) {
    orderedHints.push({ raw: candidates.cityDistrict, preferPrefix: null });
  }

  for (const hint of orderedHints) {
    const norm = normalizeAdminName(hint.raw);
    const comp = compactName(hint.raw);
    if (!norm || norm.length < 3) continue;

    let best: KemenagCity | null = null;
    let bestScore = 0;

    for (const city of cities) {
      const cNorm = normalizeAdminName(city.lokasi);
      const cComp = compactName(city.lokasi);
      let score = 0;

      if (cNorm === norm || cComp === comp) {
        score = 100;
      } else if (cComp.includes(comp) && comp.length >= 4) {
        score = 75;
      } else if (comp.includes(cComp) && cComp.length >= 4) {
        score = 65;
      }

      if (score > 0 && hint.preferPrefix) {
        if (city.lokasi.startsWith(hint.preferPrefix)) score += 20;
        else score -= 5;
      }

      if (score > bestScore) {
        bestScore = score;
        best = city;
      }
    }

    if (best && bestScore >= 70) {
      return best;
    }
  }

  return null;
}

interface ReverseGeoResult {
  countryCode?: string;
  city?: string;
  county?: string;
  town?: string;
  municipality?: string;
  cityDistrict?: string;
  suburb?: string;
  village?: string;
  state?: string;
}

function cleanDistrictLabel(raw?: string): string {
  if (!raw) return '';
  return raw
    .replace(/^(Kecamatan|Kec\.?|Distrik|Persiapan|Desa|Kelurahan|Kel\.?)\s+/i, '')
    .trim();
}

function toTitleCaseIndo(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/\b([a-z])/g, (m) => m.toUpperCase())
    .replace(/\bKab\.\s*/i, 'Kab. ')
    .replace(/\bKota\s+/i, 'Kota ')
    .replace(/\bKec\.\s*/i, 'Kec. ')
    .trim();
}

function formatRegencyTitle(raw?: string): string {
  if (!raw) return '';
  const cleaned = raw.trim();
  if (!cleaned) return '';
  const isKota = /^KOTA\b/i.test(cleaned);
  const core = cleaned
    .replace(/^(KABUPATEN|KAB\.?|KOTA ADMINISTRASI|KOTA ADM\.?|KOTA)\s+/i, '')
    .trim();
  if (!core) return toTitleCaseIndo(cleaned);
  return `${isKota ? 'Kota' : 'Kab.'} ${toTitleCaseIndo(core)}`;
}

interface EmsifaItem {
  id: string;
  name: string;
}

interface VillageToKecCacheEntry {
  ts: number;
  regencyLabel: string;
  districts: string[];
  villageToDistrict: Record<string, string>;
}

const memoryEmsifa = new Map<string, EmsifaItem[]>();

async function fetchJsonWithTimeout<T>(url: string, timeoutMs = 5000): Promise<T | null> {
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), timeoutMs);
    const res = await fetch(url, { signal: controller.signal });
    window.clearTimeout(timer);
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

async function fetchEmsifaList(path: string, storageKey: string): Promise<EmsifaItem[]> {
  const memHit = memoryEmsifa.get(storageKey);
  if (memHit && memHit.length > 0) return memHit;
  try {
    const raw = localStorage.getItem(storageKey);
    if (raw) {
      const parsed = JSON.parse(raw) as { ts?: number; data?: EmsifaItem[] };
      if (Array.isArray(parsed.data) && parsed.data.length > 0 && Date.now() - (parsed.ts || 0) < EMSIFA_CACHE_TTL_MS) {
        memoryEmsifa.set(storageKey, parsed.data);
        return parsed.data;
      }
    }
  } catch {
    // ignore corrupted cache
  }
  const data = await fetchJsonWithTimeout<EmsifaItem[]>(`${EMSIFA_BASE}/${path}`, 6000);
  if (Array.isArray(data) && data.length > 0) {
    memoryEmsifa.set(storageKey, data);
    try {
      localStorage.setItem(storageKey, JSON.stringify({ ts: Date.now(), data }));
    } catch {
      // ignore quota errors
    }
    return data;
  }
  return [];
}

function readVillageKecCache(regencyCacheKey: string): VillageToKecCacheEntry | null {
  try {
    const raw = localStorage.getItem(VILLAGE_KEC_CACHE_KEY);
    if (!raw) return null;
    const map = JSON.parse(raw) as Record<string, VillageToKecCacheEntry>;
    const hit = map[regencyCacheKey];
    if (hit && Date.now() - hit.ts < EMSIFA_CACHE_TTL_MS && hit.districts?.length) {
      return hit;
    }
  } catch {
    // ignore
  }
  return null;
}

function writeVillageKecCache(regencyCacheKey: string, entry: VillageToKecCacheEntry): void {
  try {
    const raw = localStorage.getItem(VILLAGE_KEC_CACHE_KEY);
    const map: Record<string, VillageToKecCacheEntry> = raw ? JSON.parse(raw) : {};
    map[regencyCacheKey] = entry;
    const entries = Object.entries(map)
      .sort((a, b) => b[1].ts - a[1].ts)
      .slice(0, 15);
    localStorage.setItem(VILLAGE_KEC_CACHE_KEY, JSON.stringify(Object.fromEntries(entries)));
  } catch {
    // ignore quota errors
  }
}

function normalizeIndoPlaceKey(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/\b(PROVINSI|KABUPATEN|KAB\.?|KOTA ADMINISTRASI|KOTA ADM\.?|KOTA|KECAMATAN|KEC\.?|DESA|KELURAHAN|KEL\.?|PERSIAPAN|UPT|DISTRIK)\b/g, ' ')
    .replace(/[^A-Z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function matchEmsifaEntity(name: string, list: EmsifaItem[]): EmsifaItem | null {
  const target = normalizeIndoPlaceKey(name);
  if (!target || target.length < 3) return null;
  const targetCompact = target.replace(/\s+/g, '');
  let best: EmsifaItem | null = null;
  let bestScore = 0;
  for (const item of list) {
    const cNorm = normalizeIndoPlaceKey(item.name);
    const cComp = cNorm.replace(/\s+/g, '');
    let score = 0;
    if (cNorm === target || cComp === targetCompact) score = 100;
    else if (cComp.includes(targetCompact) && targetCompact.length >= 4) score = 80;
    else if (targetCompact.includes(cComp) && cComp.length >= 4) score = 70;
    if (score > bestScore) {
      bestScore = score;
      best = item;
    }
  }
  return bestScore >= 70 ? best : null;
}

function matchDistrictInIndex(
  candidate: string,
  index: VillageToKecCacheEntry
): { kecamatan: string; matchedDirect: boolean } | null {
  const norm = normalizeIndoPlaceKey(candidate);
  const comp = norm.replace(/\s+/g, '');
  if (!norm || norm.length < 3) return null;

  // 1. Direct match against kecamatan list (e.g. "Kumai", "Persiapan Pangkalan Lada")
  for (const dist of index.districts) {
    const dNorm = normalizeIndoPlaceKey(dist);
    const dComp = dNorm.replace(/\s+/g, '');
    if (dNorm === norm || dComp === comp) {
      return { kecamatan: toTitleCaseIndo(dist), matchedDirect: true };
    }
  }
  for (const dist of index.districts) {
    const dNorm = normalizeIndoPlaceKey(dist);
    const dComp = dNorm.replace(/\s+/g, '');
    if (dComp.length >= 5 && (norm.startsWith(dNorm + ' ') || dComp === comp)) {
      return { kecamatan: toTitleCaseIndo(dist), matchedDirect: true };
    }
  }

  // 2. Exact village-to-district match (e.g. "Candi" -> "Kumai", "Pandu Senjaya" -> "Pangkalan Lada")
  if (index.villageToDistrict[norm]) {
    return { kecamatan: toTitleCaseIndo(index.villageToDistrict[norm]), matchedDirect: false };
  }
  // 3. Compact / substring fuzzy match (handles slight spelling diffs like Sanjaya vs Senjaya)
  for (const [vKey, distName] of Object.entries(index.villageToDistrict)) {
    const vComp = vKey.replace(/\s+/g, '');
    if (vComp === comp) {
      return { kecamatan: toTitleCaseIndo(distName), matchedDirect: false };
    }
  }
  if (comp.length >= 5) {
    for (const [vKey, distName] of Object.entries(index.villageToDistrict)) {
      if (vKey.length >= 5 && (vKey.includes(norm) || norm.includes(vKey))) {
        return { kecamatan: toTitleCaseIndo(distName), matchedDirect: false };
      }
    }
  }
  return null;
}

async function resolveKecamatanFromVillage(
  stateName: string | undefined,
  regencyName: string | undefined,
  candidates: Array<string | undefined>
): Promise<{ kecamatanName: string; regencyLabel: string; matchedDirect: boolean } | null> {
  const cleanCandidates = candidates
    .map((c) => (c || '').trim())
    .filter((c) => c.length >= 3);
  if (!stateName || !regencyName || cleanCandidates.length === 0) return null;

  const regKey = `${normalizeIndoPlaceKey(stateName)}::${normalizeIndoPlaceKey(regencyName)}`;
  const cached = readVillageKecCache(regKey);
  if (cached) {
    for (const cand of cleanCandidates) {
      const hit = matchDistrictInIndex(cand, cached);
      if (hit) {
        return {
          kecamatanName: hit.kecamatan,
          regencyLabel: cached.regencyLabel,
          matchedDirect: hit.matchedDirect,
        };
      }
    }
    return null;
  }

  const provinces = await fetchEmsifaList('provinces.json', 'emsifaProvincesV1');
  const prov = matchEmsifaEntity(stateName, provinces);
  if (!prov) return null;

  const regencies = await fetchEmsifaList(`regencies/${prov.id}.json`, `emsifaRegencies_${prov.id}`);
  const regency = matchEmsifaEntity(regencyName, regencies);
  if (!regency) return null;

  const districts = await fetchEmsifaList(`districts/${regency.id}.json`, `emsifaDistricts_${regency.id}`);
  if (!districts.length) return null;

  const regencyLabel = formatRegencyTitle(regency.name);
  const districtNames = districts.map((d) => d.name);

  // Quick check: if a candidate directly matches a district name, no need to fetch all villages yet
  const quickIndex: VillageToKecCacheEntry = {
    ts: Date.now(),
    regencyLabel,
    districts: districtNames,
    villageToDistrict: {},
  };
  for (const cand of cleanCandidates) {
    const hit = matchDistrictInIndex(cand, quickIndex);
    if (hit && hit.matchedDirect) {
      return {
        kecamatanName: hit.kecamatan,
        regencyLabel,
        matchedDirect: true,
      };
    }
  }

  // Fetch villages in bounded batches (max 8 concurrent) so regencies with many kecamatan stay fast
  const villageToDistrict: Record<string, string> = {};
  const batchSize = 8;
  for (let i = 0; i < districts.length; i += batchSize) {
    const batch = districts.slice(i, i + batchSize);
    const results = await Promise.all(
      batch.map((d) =>
        fetchEmsifaList(`villages/${d.id}.json`, `emsifaVillages_${d.id}`).then((vs) => ({
          districtName: d.name,
          villages: vs,
        }))
      )
    );
    for (const r of results) {
      for (const v of r.villages) {
        const key = normalizeIndoPlaceKey(v.name);
        if (key && !villageToDistrict[key]) {
          villageToDistrict[key] = r.districtName;
        }
      }
    }
  }

  const fullIndex: VillageToKecCacheEntry = {
    ts: Date.now(),
    regencyLabel,
    districts: districtNames,
    villageToDistrict,
  };
  writeVillageKecCache(regKey, fullIndex);

  for (const cand of cleanCandidates) {
    const hit = matchDistrictInIndex(cand, fullIndex);
    if (hit) {
      return {
        kecamatanName: hit.kecamatan,
        regencyLabel,
        matchedDirect: hit.matchedDirect,
      };
    }
  }
  return null;
}

async function reverseGeocodeNominatim(lat: number, lon: number): Promise<ReverseGeoResult | null> {
  const data = await fetchJsonWithTimeout<{
    address?: Record<string, string | undefined>;
  }>(
    `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}&accept-language=id&zoom=16`,
    5500
  );
  const addr = data?.address;
  if (!addr) return null;
  return {
    countryCode: String(addr.country_code || '').toLowerCase(),
    city: addr.city,
    county: addr.county || addr.regency || addr.state_district,
    town: addr.town,
    municipality: addr.municipality,
    cityDistrict: addr.city_district || addr.district,
    suburb: addr.suburb || addr.neighbourhood,
    village: addr.village || addr.hamlet,
    state: addr.state,
  };
}

async function reverseGeocodeBigDataCloud(lat: number, lon: number): Promise<ReverseGeoResult | null> {
  const data = await fetchJsonWithTimeout<{
    countryCode?: string;
    city?: string;
    locality?: string;
    principalSubdivision?: string;
    localityInfo?: {
      administrative?: Array<{ name?: string; adminLevel?: number; order?: number }>;
    };
  }>(
    `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=id`,
    5000
  );
  if (!data) return null;
  const admins = data?.localityInfo?.administrative || [];
  const level8 = admins.find((a) => a.adminLevel === 8)?.name; // Rural Kecamatan / Kelurahan
  const level7 = admins.find((a) => a.adminLevel === 7)?.name; // Kecamatan / Distrik
  const level6 = admins.find((a) => a.adminLevel === 6)?.name; // Kabupaten / Kota
  const level5 = admins.find((a) => a.adminLevel === 5)?.name; // Fallback Kabupaten
  const level4 = admins.find((a) => a.adminLevel === 4)?.name; // Provinsi
  const regencyOrCity = level6 || level5 || data.city || '';
  const isKota = /\bKOTA\b/i.test(regencyOrCity);
  const localDifferent = data.locality && data.locality !== regencyOrCity ? data.locality : undefined;
  return {
    countryCode: String(data.countryCode || '').toLowerCase(),
    city: isKota ? regencyOrCity : data.city || undefined,
    county: !isKota && regencyOrCity ? regencyOrCity : level6 || level5 || undefined,
    cityDistrict: level7 || undefined,
    suburb: level8 || localDifferent || undefined,
    village: localDifferent || undefined,
    state: level4 || data.principalSubdivision || undefined,
  };
}

async function reverseGeocodePhoton(lat: number, lon: number): Promise<ReverseGeoResult | null> {
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 5000);
    const res = await fetch(`https://photon.komoot.io/reverse?lat=${lat}&lon=${lon}`, {
      signal: controller.signal,
    });
    window.clearTimeout(timer);
    if (!res.ok) return null;
    const data = await res.json();
    const props = data?.features?.[0]?.properties;
    if (!props) return null;
    return {
      countryCode: String(props.countrycode || '').toLowerCase(),
      city: props.city,
      county: props.county,
      town: props.locality || props.district,
      suburb: props.district,
      state: props.state,
    };
  } catch {
    return null;
  }
}

function mergeReverseGeoResults(
  primary: ReverseGeoResult | null,
  secondary: ReverseGeoResult | null
): ReverseGeoResult | null {
  if (!primary && !secondary) return null;
  if (!primary) return secondary;
  if (!secondary) return primary;
  return {
    countryCode: primary.countryCode || secondary.countryCode,
    city: primary.city || secondary.city,
    county: primary.county || secondary.county,
    town: primary.town || secondary.town,
    municipality: primary.municipality || secondary.municipality,
    cityDistrict: primary.cityDistrict || secondary.cityDistrict,
    suburb: primary.suburb || secondary.suburb,
    village: primary.village || secondary.village,
    state: primary.state || secondary.state,
  };
}

function readReverseGeoGridCache(lat: number, lon: number): ResolvedGpsLocation | null {
  try {
    const key = `${lat.toFixed(3)},${lon.toFixed(3)}`;
    const raw = localStorage.getItem(REVERSE_GEO_CACHE_KEY);
    if (!raw) return null;
    const map = JSON.parse(raw) as Record<string, { ts: number; data: ResolvedGpsLocation }>;
    const hit = map[key];
    if (hit && Date.now() - hit.ts < REVERSE_GEO_TTL_MS && hit.data?.displayName) {
      return hit.data;
    }
  } catch {
    // ignore
  }
  return null;
}

function writeReverseGeoGridCache(lat: number, lon: number, data: ResolvedGpsLocation): void {
  try {
    const key = `${lat.toFixed(3)},${lon.toFixed(3)}`;
    const raw = localStorage.getItem(REVERSE_GEO_CACHE_KEY);
    const map: Record<string, { ts: number; data: ResolvedGpsLocation }> = raw ? JSON.parse(raw) : {};
    map[key] = { ts: Date.now(), data };
    const entries = Object.entries(map)
      .sort((a, b) => b[1].ts - a[1].ts)
      .slice(0, 40);
    localStorage.setItem(REVERSE_GEO_CACHE_KEY, JSON.stringify(Object.fromEntries(entries)));
  } catch {
    // ignore quota errors
  }
}

export async function resolveGpsLocation(lat: number, lon: number): Promise<ResolvedGpsLocation> {
  const cached = readReverseGeoGridCache(lat, lon);
  if (cached) return cached;

  const inIdCoord = isInIndonesia(lat, lon);
  const [geoNominatim, geoBdc, kemenagCities] = await Promise.all([
    reverseGeocodeNominatim(lat, lon),
    reverseGeocodeBigDataCloud(lat, lon),
    inIdCoord ? fetchAllKemenagCities() : Promise.resolve([]),
  ]);

  let geo = mergeReverseGeoResults(geoNominatim, geoBdc);
  if (!geo) {
    geo = await reverseGeocodePhoton(lat, lon);
  }
  const inIndonesia = geo?.countryCode ? geo.countryCode === 'id' : inIdCoord;
  const tzInfo = inIndonesia ? getIndonesiaTimezone(lat, lon, geo?.state) : null;

  const kemenagCity = inIndonesia && geo ? matchKemenagCity(geo, kemenagCities) : null;

  const rawRegency =
    kemenagCity?.lokasi ||
    geo?.county ||
    geo?.city ||
    geo?.state ||
    '';
  const regencyOrCity = inIndonesia && rawRegency ? formatRegencyTitle(rawRegency) : rawRegency;

  const explicitKec = cleanDistrictLabel(geo?.cityDistrict || geo?.municipality);
  const villageOrTown = cleanDistrictLabel(geo?.village || geo?.town || geo?.suburb);

  let kecamatanName = '';
  if (
    explicitKec &&
    !regencyOrCity.toUpperCase().includes(explicitKec.toUpperCase())
  ) {
    kecamatanName = toTitleCaseIndo(explicitKec);
  }

  // Crucial: OSM/Nominatim in Indonesia often omits city_district (e.g., Kumai returns village="Candi", county="Kotawaringin Barat").
  // Resolve exact Kecamatan from official Indonesian BPS/Kemendagri Emsifa wilayah hierarchy.
  if (inIndonesia && !kecamatanName && geo?.state && (geo?.county || geo?.city || kemenagCity?.lokasi)) {
    const regHint = geo.county || geo.city || kemenagCity?.lokasi;
    const resolvedAdmin = await resolveKecamatanFromVillage(geo.state, regHint, [
      geo.cityDistrict,
      geo.municipality,
      geo.town,
      geo.suburb,
      geo.village,
    ]);
    if (resolvedAdmin) {
      kecamatanName = resolvedAdmin.kecamatanName;
    }
  }

  const villageDisplay =
    villageOrTown &&
    !regencyOrCity.toUpperCase().includes(villageOrTown.toUpperCase()) &&
    villageOrTown.toUpperCase() !== kecamatanName.toUpperCase()
      ? toTitleCaseIndo(villageOrTown)
      : '';

  let localArea = '';
  if (villageDisplay && kecamatanName) {
    localArea = inIndonesia ? `Desa ${villageDisplay}, Kec. ${kecamatanName}` : `${villageDisplay}, ${kecamatanName}`;
  } else if (villageDisplay) {
    localArea = inIndonesia ? `Desa ${villageDisplay}` : villageDisplay;
  } else if (kecamatanName) {
    localArea = inIndonesia ? `Kec. ${kecamatanName}` : kecamatanName;
  }

  let displayName = '';
  if (
    localArea &&
    regencyOrCity &&
    !regencyOrCity.toUpperCase().includes(cleanDistrictLabel(localArea).toUpperCase())
  ) {
    displayName = `${localArea}, ${regencyOrCity} (GPS)`;
  } else if (regencyOrCity) {
    displayName = `${regencyOrCity} (GPS)`;
  } else if (tzInfo) {
    displayName = `GPS (${lat.toFixed(3)}, ${lon.toFixed(3)}) · ${tzInfo.label}`;
  } else {
    displayName = `Lokasi GPS (${lat.toFixed(3)}, ${lon.toFixed(3)})`;
  }

  const resolved: ResolvedGpsLocation = {
    displayName,
    inIndonesia,
    kemenagCity,
    tzInfo,
    kecamatanName: kecamatanName || undefined,
    regencyName: regencyOrCity || undefined,
    villageName: villageOrTown || undefined,
  };
  writeReverseGeoGridCache(lat, lon, resolved);
  return resolved;
}

export async function searchIndonesiaLocations(rawQuery: string): Promise<LocationSearchResult[]> {
  const q = rawQuery.trim();
  if (q.length < 2) return [];
  const cleanK = q.replace(/^(kabupaten|kab\.?|kota|kecamatan|kec\.?|desa|kelurahan|kel\.?)\s+/i, '').trim();
  if (cleanK.length < 2) return [];

  const [kr, allCities, nomRes, photonRes, meteoRes] = await Promise.allSettled([
    fetchJsonWithTimeout<{ status?: boolean; data?: Array<{ id: string; lokasi: string }> }>(
      `https://api.myquran.com/v2/sholat/kota/cari/${encodeURIComponent(cleanK)}`,
      5000
    ),
    fetchAllKemenagCities(),
    fetchJsonWithTimeout<
      Array<{
        name?: string;
        display_name?: string;
        category?: string;
        type?: string;
        lat?: string;
        lon?: string;
        address?: Record<string, string | undefined>;
      }>
    >(
      `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&countrycodes=id&accept-language=id&limit=10&q=${encodeURIComponent(cleanK)}`,
      6000
    ),
    fetchJsonWithTimeout<{
      features?: Array<{
        properties?: {
          name?: string;
          osm_key?: string;
          osm_value?: string;
          county?: string;
          city?: string;
          state?: string;
          country?: string;
          countrycode?: string;
        };
        geometry?: { coordinates?: [number, number] };
      }>;
    }>(
      `https://photon.komoot.io/api/?q=${encodeURIComponent(cleanK)}&limit=10`,
      5500
    ),
    fetchJsonWithTimeout<{
      results?: Array<{
        name: string;
        admin1?: string;
        admin2?: string;
        country?: string;
        country_code?: string;
        latitude: number;
        longitude: number;
      }>;
    }>(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cleanK)}&count=6&language=id`,
      5000
    ),
  ]);

  const queryNorm = normalizeIndoPlaceKey(cleanK);

  // Collect coordinate-based candidates with quality score so real kecamatan/villages beat buildings/rivers
  const coordCandidates: Array<{
    score: number;
    lat: number;
    lon: number;
    label: string;
    rawName: string;
    regency?: string;
    state?: string;
    countryCode: string;
    isIndo: boolean;
    needsAdminCheck: boolean;
  }> = [];

  if (meteoRes.status === 'fulfilled' && Array.isArray(meteoRes.value?.results)) {
    for (const p of meteoRes.value.results) {
      const cc = String(p.country_code || '').toLowerCase();
      const isIndo = cc === 'id';
      const pNorm = normalizeIndoPlaceKey(p.name || '');
      let score = pNorm === queryNorm ? 110 : pNorm.includes(queryNorm) ? 80 : 50;
      if (isIndo) score += 30;
      const regency = p.admin2 ? formatRegencyTitle(p.admin2) : '';
      const prov = p.admin1 ? p.admin1.replace(/^Provinsi\s+/i, '').trim() : '';
      const label = [
        isIndo && regency ? `Kec. ${cleanDistrictLabel(p.name)}` : p.name,
        regency || prov || p.country,
      ]
        .filter(Boolean)
        .join(', ');
      coordCandidates.push({
        score,
        lat: p.latitude,
        lon: p.longitude,
        label,
        rawName: p.name,
        regency: p.admin2 || undefined,
        state: prov || undefined,
        countryCode: cc,
        isIndo,
        needsAdminCheck: isIndo && Boolean(p.admin2 && prov),
      });
    }
  }

  if (nomRes.status === 'fulfilled' && Array.isArray(nomRes.value)) {
    for (const n of nomRes.value) {
      const lat = Number(n.lat);
      const lon = Number(n.lon);
      if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
      const cat = String(n.category || '').toLowerCase();
      const type = String(n.type || '').toLowerCase();
      // Skip non-place POIs unless nothing better exists
      const isRealPlace = cat === 'place' || cat === 'boundary' || type === 'administrative';
      const addr = n.address || {};
      const cleanedName = cleanDistrictLabel(n.name || addr.city_district || addr.town || addr.village || '');
      const nNorm = normalizeIndoPlaceKey(cleanedName);
      if (!cleanedName) continue;
      let score = isRealPlace ? 90 : 15;
      if (nNorm === queryNorm) score += 35;
      else if (nNorm.includes(queryNorm)) score += 20;
      if (type === 'administrative' || type === 'town' || type === 'city' || type === 'village') score += 10;
      if (cat === 'building' || cat === 'amenity' || cat === 'waterway' || cat === 'highway') score -= 35;

      const regencyRaw = addr.county || addr.city || addr.state_district || '';
      const regency = regencyRaw ? formatRegencyTitle(regencyRaw) : '';
      const state = addr.state || '';
      const label = [
        cleanedName,
        regency && !regency.toUpperCase().includes(cleanedName.toUpperCase()) ? regency : state,
      ]
        .filter(Boolean)
        .join(', ');
      coordCandidates.push({
        score,
        lat,
        lon,
        label,
        rawName: cleanedName,
        regency: regencyRaw || undefined,
        state: state || undefined,
        countryCode: String(addr.country_code || 'id').toLowerCase(),
        isIndo: true,
        needsAdminCheck: isRealPlace && Boolean(regencyRaw && state),
      });
    }
  }

  if (photonRes.status === 'fulfilled' && Array.isArray(photonRes.value?.features)) {
    for (const f of photonRes.value.features) {
      const props = f.properties;
      const coords = f.geometry?.coordinates;
      if (!props || !coords || coords.length < 2) continue;
      const [lon, lat] = coords;
      if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
      const cc = String(props.countrycode || '').toLowerCase();
      const isIndo = cc === 'id';
      if (!isIndo && !isInIndonesia(lat, lon)) continue;
      const osmKey = String(props.osm_key || '').toLowerCase();
      const isRealPlace = osmKey === 'place' || osmKey === 'boundary';
      const cleanedName = cleanDistrictLabel(props.name || '');
      const nNorm = normalizeIndoPlaceKey(cleanedName);
      if (!cleanedName) continue;
      let score = isRealPlace ? 85 : 15;
      if (nNorm === queryNorm) score += 35;
      else if (nNorm.includes(queryNorm)) score += 20;
      const regencyRaw = props.county || props.city || '';
      const regency = regencyRaw ? formatRegencyTitle(regencyRaw) : '';
      const label = [cleanedName, regency || props.state || props.country].filter(Boolean).join(', ');
      coordCandidates.push({
        score,
        lat,
        lon,
        label,
        rawName: cleanedName,
        regency: regencyRaw || undefined,
        state: props.state || undefined,
        countryCode: cc,
        isIndo: true,
        needsAdminCheck: isRealPlace && Boolean(regencyRaw && props.state),
      });
    }
  }

  // Filter out buildings/rivers when we already have real places
  const hasGoodPlaces = coordCandidates.some((c) => c.score >= 70);
  const filteredCoords = (hasGoodPlaces ? coordCandidates.filter((c) => c.score >= 60) : coordCandidates)
    .sort((a, b) => b.score - a.score);

  // Deduplicate coordinate candidates by rounded location (~1 km)
  const dedupedCoords: typeof filteredCoords = [];
  const seenCoordKeys = new Set<string>();
  for (const c of filteredCoords) {
    const key = `${c.lat.toFixed(2)},${c.lon.toFixed(2)}`;
    if (seenCoordKeys.has(key)) continue;
    seenCoordKeys.add(key);
    dedupedCoords.push(c);
    if (dedupedCoords.length >= 8) break;
  }

  // Enrich top Indonesian coordinate hits with official Emsifa Kecamatan names
  const enrichedCoords: LocationSearchResult[] = await Promise.all(
    dedupedCoords.map(async (c) => {
      let displayLabel = c.label;
      let subtitle = `Jadwal sholat akurat koordinat (${c.lat.toFixed(3)}, ${c.lon.toFixed(3)})`;
      if (c.isIndo && c.needsAdminCheck && c.state && c.regency) {
        const hit = await resolveKecamatanFromVillage(c.state, c.regency, [c.rawName]);
        if (hit) {
          displayLabel = `Kec. ${hit.kecamatanName}, ${hit.regencyLabel}`;
          subtitle = hit.matchedDirect
            ? `Kecamatan · Jadwal akurat koordinat (${c.lat.toFixed(3)}, ${c.lon.toFixed(3)})`
            : `${toTitleCaseIndo(c.rawName)} · Jadwal akurat koordinat (${c.lat.toFixed(3)}, ${c.lon.toFixed(3)})`;
        }
      }
      return {
        kind: 'coords' as const,
        name: displayLabel,
        subtitle,
        lat: c.lat,
        lon: c.lon,
      };
    })
  );

  // Official Kemenag Kab/Kota results
  const kemenagItems: LocationSearchResult[] = [];
  const seenKemenagIds = new Set<string>();
  if (kr.status === 'fulfilled' && kr.value?.status && Array.isArray(kr.value.data)) {
    kr.value.data.slice(0, 6).forEach((c) => {
      seenKemenagIds.add(c.id);
      kemenagItems.push({
        kind: 'kemenag',
        id: c.id,
        name: c.lokasi,
        subtitle: 'Data Resmi Bimas Islam Kemenag RI (Pusat Kab/Kota)',
      });
    });
  }
  if (allCities.status === 'fulfilled' && Array.isArray(allCities.value)) {
    const needle = cleanK.toUpperCase();
    allCities.value
      .filter((c) => !seenKemenagIds.has(c.id) && c.lokasi.toUpperCase().includes(needle))
      .slice(0, 6)
      .forEach((c) => {
        seenKemenagIds.add(c.id);
        kemenagItems.push({
          kind: 'kemenag',
          id: c.id,
          name: c.lokasi,
          subtitle: 'Data Resmi Bimas Islam Kemenag RI (Pusat Kab/Kota)',
        });
      });
  }

  // Deduplicate enriched coord items by final display label
  const finalCoords: LocationSearchResult[] = [];
  const seenNames = new Set<string>();
  for (const item of enrichedCoords) {
    const key = item.name.toUpperCase();
    if (seenNames.has(key)) continue;
    seenNames.add(key);
    finalCoords.push(item);
  }

  return [...finalCoords, ...kemenagItems];
}

function nativeLocationToGeoPosition(
  nativeLoc: NonNullable<ReturnType<typeof getNativeLastKnownLocation>>
): GeolocationPosition {
  return {
    coords: {
      latitude: nativeLoc.lat,
      longitude: nativeLoc.lon,
      accuracy: nativeLoc.accuracy,
      altitude: null,
      altitudeAccuracy: null,
      heading: null,
      speed: null,
      toJSON: () => ({
        latitude: nativeLoc.lat,
        longitude: nativeLoc.lon,
        accuracy: nativeLoc.accuracy,
      }),
    },
    timestamp: nativeLoc.timestamp,
    toJSON: () => ({}),
  };
}

export function getAccuratePosition(onStatus?: (msg: string) => void): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    const makeErr = (msg: string, code: 'denied' | 'timeout' | 'unavailable' | 'unsupported') =>
      Object.assign(new Error(msg), { gpsCode: code });

    const tryNativeFallback = (errMsg: string, errCode: 'denied' | 'timeout' | 'unavailable' | 'unsupported') => {
      const nativeLoc = getNativeLastKnownLocation();
      if (nativeLoc) {
        resolve(nativeLocationToGeoPosition(nativeLoc));
        return;
      }
      reject(makeErr(errMsg, errCode));
    };

    if (!navigator.geolocation) {
      tryNativeFallback('Perangkat atau browser tidak mendukung fitur GPS.', 'unsupported');
      return;
    }

    onStatus?.('Mengunci sinyal GPS akurat...');
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve(pos),
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          reject(makeErr('Izin lokasi ditolak.', 'denied'));
          return;
        }
        // Fallback stage 2: network / Wi-Fi / cell-tower positioning (works indoors across Indonesia)
        onStatus?.('Sinyal satelit lemah, mengambil lokasi jaringan/Wi-Fi...');
        navigator.geolocation.getCurrentPosition(
          (pos2) => resolve(pos2),
          (err2) => {
            if (err2.code === err2.PERMISSION_DENIED) {
              reject(makeErr('Izin lokasi ditolak.', 'denied'));
            } else if (err2.code === err2.TIMEOUT) {
              tryNativeFallback('Waktu deteksi GPS habis.', 'timeout');
            } else {
              tryNativeFallback('Lokasi GPS tidak tersedia.', 'unavailable');
            }
          },
          { enableHighAccuracy: false, timeout: 15000, maximumAge: 300000 }
        );
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 }
    );
  });
}

export async function getQuickPosition(preferFresh = true): Promise<GeolocationPosition | null> {
  if (typeof navigator !== 'undefined' && navigator.geolocation) {
    // Stage 1: Fresh high-accuracy GPS fix (never accept stale city from earlier in the trip)
    try {
      const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 9000,
          maximumAge: preferFresh ? 0 : 15000,
        });
      });
      return pos;
    } catch (err) {
      const code = (err as GeolocationPositionError | undefined)?.code;
      if (code === 1 /* PERMISSION_DENIED */) {
        return null;
      }
    }

    // Stage 2: Fresh network / Wi-Fi / cell-tower fix (works indoors)
    try {
      const pos2 = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: false,
          timeout: 9000,
          maximumAge: preferFresh ? 0 : 30000,
        });
      });
      return pos2;
    } catch {
      // fall through to native fresh-only fallback below
    }
  }
  const nativeLoc = getNativeLastKnownLocation();
  // Only accept Android last-known cache if it is genuinely recent (<= 5 min),
  // never a 45–120 minute old coordinate from a previous kecamatan.
  if (nativeLoc && Date.now() - nativeLoc.timestamp <= 5 * 60 * 1000) {
    return nativeLocationToGeoPosition(nativeLoc);
  }
  return null;
}

interface RawIpGeo {
  lat: number;
  lon: number;
  city?: string;
  region?: string;
  countryCode?: string;
}

async function fetchIpWhoIs(): Promise<RawIpGeo | null> {
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 4500);
    const res = await fetch('https://ipwho.is/', { signal: controller.signal });
    window.clearTimeout(timer);
    if (!res.ok) return null;
    const d = await res.json();
    if (d?.success === false) return null;
    const lat = Number(d?.latitude);
    const lon = Number(d?.longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
    return {
      lat,
      lon,
      city: d.city || undefined,
      region: d.region || undefined,
      countryCode: String(d.country_code || '').toLowerCase(),
    };
  } catch {
    return null;
  }
}

async function fetchGeoJs(): Promise<RawIpGeo | null> {
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 4500);
    const res = await fetch('https://get.geojs.io/v1/ip/geo.json', { signal: controller.signal });
    window.clearTimeout(timer);
    if (!res.ok) return null;
    const d = await res.json();
    const lat = Number(d?.latitude);
    const lon = Number(d?.longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
    return {
      lat,
      lon,
      city: d.city || undefined,
      region: d.region || undefined,
      countryCode: String(d.country_code || '').toLowerCase(),
    };
  } catch {
    return null;
  }
}

export async function detectLocationByIp(): Promise<ResolvedIpLocation | null> {
  const ipGeo = (await fetchIpWhoIs()) || (await fetchGeoJs());
  if (!ipGeo) return null;

  const { lat, lon, city, region, countryCode } = ipGeo;
  const inIndonesia = countryCode ? countryCode === 'id' : isInIndonesia(lat, lon);
  const tzInfo = inIndonesia ? getIndonesiaTimezone(lat, lon, region || city) : null;

  let kemenagCity: KemenagCity | null = null;
  if (inIndonesia) {
    const cities = await fetchAllKemenagCities();
    kemenagCity = matchKemenagCity(
      {
        city: city || undefined,
        state: region || undefined,
        town: city || undefined,
      },
      cities
    );
    if (!kemenagCity && city && region) {
      // Fallback: try matching IP coordinates via reverse-geocode or provincial capital hint
      kemenagCity = matchKemenagCity({ city: region, state: region }, cities);
    }
  }

  let displayName = '';
  if (kemenagCity) {
    displayName = `${kemenagCity.lokasi} (IP Otomatis)`;
  } else if (city && region && city.toLowerCase() !== region.toLowerCase()) {
    displayName = `${city}, ${region} (IP Otomatis)`;
  } else if (city || region) {
    displayName = `${city || region} (IP Otomatis)`;
  } else if (tzInfo) {
    displayName = `Lokasi IP (${lat.toFixed(2)}, ${lon.toFixed(2)}) · ${tzInfo.label}`;
  } else {
    displayName = `Lokasi IP (${lat.toFixed(2)}, ${lon.toFixed(2)})`;
  }

  return {
    lat,
    lon,
    displayName,
    inIndonesia,
    kemenagCity,
    tzInfo,
  };
}

