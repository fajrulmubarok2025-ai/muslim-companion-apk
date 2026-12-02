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
}

export interface ResolvedIpLocation {
  lat: number;
  lon: number;
  displayName: string;
  inIndonesia: boolean;
  kemenagCity: KemenagCity | null;
  tzInfo: IndonesiaTimezoneInfo | null;
}

const KEMENAG_CITIES_CACHE_KEY = 'kemenagCitiesCacheV1';
const KEMENAG_CITIES_TTL_MS = 30 * 24 * 60 * 60 * 1000;
let memoryKemenagCities: KemenagCity[] | null = null;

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

function normalizeAdminName(input: string): string {
  return input
    .toUpperCase()
    .replace(/\b(KABUPATEN|KAB\.?|KOTA ADMINISTRASI|KOTA ADM\.?|KOTA|REGENCY|CITY|MUNICIPALITY)\b/g, ' ')
    .replace(/[^A-Z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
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
    orderedHints.push({ raw: candidates.municipality, preferPrefix: 'KOTA' });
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

async function reverseGeocodeNominatim(lat: number, lon: number): Promise<ReverseGeoResult | null> {
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 5000);
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}&accept-language=id&zoom=12`,
      { signal: controller.signal }
    );
    window.clearTimeout(timer);
    if (!res.ok) return null;
    const data = await res.json();
    const addr = data?.address;
    if (!addr) return null;
    return {
      countryCode: String(addr.country_code || '').toLowerCase(),
      city: addr.city,
      county: addr.county || addr.regency || addr.state_district,
      town: addr.town,
      municipality: addr.municipality,
      cityDistrict: addr.city_district || addr.district,
      suburb: addr.suburb,
      village: addr.village,
      state: addr.state,
    };
  } catch {
    return null;
  }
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

export async function resolveGpsLocation(lat: number, lon: number): Promise<ResolvedGpsLocation> {
  const inIdCoord = isInIndonesia(lat, lon);
  const [geoPrimary, kemenagCities] = await Promise.all([
    reverseGeocodeNominatim(lat, lon),
    inIdCoord ? fetchAllKemenagCities() : Promise.resolve([]),
  ]);

  const geo = geoPrimary || (await reverseGeocodePhoton(lat, lon));
  const inIndonesia = geo?.countryCode ? geo.countryCode === 'id' : inIdCoord;
  const tzInfo = inIndonesia ? getIndonesiaTimezone(lat, lon, geo?.state) : null;

  const kemenagCity = inIndonesia && geo ? matchKemenagCity(geo, kemenagCities) : null;

  const localArea =
    geo?.cityDistrict || geo?.suburb || geo?.village || geo?.town || '';
  const regencyOrCity =
    kemenagCity?.lokasi ||
    geo?.city ||
    geo?.county ||
    geo?.municipality ||
    geo?.state ||
    '';

  let displayName = '';
  if (localArea && regencyOrCity && !regencyOrCity.toUpperCase().includes(localArea.toUpperCase())) {
    displayName = `${localArea}, ${regencyOrCity} (GPS)`;
  } else if (regencyOrCity) {
    displayName = `${regencyOrCity} (GPS)`;
  } else if (tzInfo) {
    displayName = `GPS (${lat.toFixed(3)}, ${lon.toFixed(3)}) · ${tzInfo.label}`;
  } else {
    displayName = `Lokasi GPS (${lat.toFixed(3)}, ${lon.toFixed(3)})`;
  }

  return {
    displayName,
    inIndonesia,
    kemenagCity,
    tzInfo,
  };
}

export function getAccuratePosition(onStatus?: (msg: string) => void): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    const makeErr = (msg: string, code: 'denied' | 'timeout' | 'unavailable' | 'unsupported') =>
      Object.assign(new Error(msg), { gpsCode: code });

    if (!navigator.geolocation) {
      reject(makeErr('Perangkat atau browser tidak mendukung fitur GPS.', 'unsupported'));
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
              reject(makeErr('Waktu deteksi GPS habis.', 'timeout'));
            } else {
              reject(makeErr('Lokasi GPS tidak tersedia.', 'unavailable'));
            }
          },
          { enableHighAccuracy: false, timeout: 15000, maximumAge: 300000 }
        );
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 }
    );
  });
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

