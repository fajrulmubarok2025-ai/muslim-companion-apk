export type WeatherConditionKind = 'sun' | 'moon' | 'cloud-sun' | 'cloud' | 'fog' | 'rain' | 'storm';

export interface WeatherInfo {
  tempC: number;
  feelsLikeC: number;
  humidity: number;
  windKmh: number;
  code: number;
  isDay: boolean;
  description: string;
  kind: WeatherConditionKind;
  updatedAt: number;
}

const CACHE_TTL_MS = 15 * 60 * 1000; // 15 menit

export function mapWeatherCode(
  code: number,
  isDay: boolean
): { description: string; kind: WeatherConditionKind } {
  if (code === 0) {
    return {
      description: isDay ? 'Cerah' : 'Cerah Malam',
      kind: isDay ? 'sun' : 'moon',
    };
  }
  if (code === 1 || code === 2) {
    return {
      description: 'Cerah Berawan',
      kind: isDay ? 'cloud-sun' : 'cloud',
    };
  }
  if (code === 3) {
    return { description: 'Berawan', kind: 'cloud' };
  }
  if (code === 45 || code === 48) {
    return { description: 'Berkabut', kind: 'fog' };
  }
  if (code >= 51 && code <= 57) {
    return { description: 'Gerimis', kind: 'rain' };
  }
  if ((code >= 61 && code <= 65) || (code >= 80 && code <= 81)) {
    return { description: 'Hujan Ringan', kind: 'rain' };
  }
  if (code === 66 || code === 67 || code === 82) {
    return { description: 'Hujan Lebat', kind: 'rain' };
  }
  if (code >= 71 && code <= 86) {
    return { description: 'Hujan Dingin', kind: 'cloud' };
  }
  if (code >= 95) {
    return { description: 'Hujan Petir', kind: 'storm' };
  }
  return { description: 'Berawan', kind: 'cloud' };
}

function cacheKey(lat: number, lon: number): string {
  return `cachedWeather:${lat.toFixed(2)},${lon.toFixed(2)}`;
}

export function getCachedWeather(lat: number, lon: number): WeatherInfo | null {
  try {
    const raw = localStorage.getItem(cacheKey(lat, lon));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as WeatherInfo;
    if (typeof parsed.tempC === 'number' && typeof parsed.description === 'string') {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export async function fetchWeatherByCoords(
  lat: number,
  lon: number,
  forceRefresh = false
): Promise<WeatherInfo | null> {
  const key = cacheKey(lat, lon);
  const existing = getCachedWeather(lat, lon);

  if (!forceRefresh && existing && Date.now() - existing.updatedAt < CACHE_TTL_MS) {
    return existing;
  }

  const ctrl = new AbortController();
  const timer = window.setTimeout(() => ctrl.abort(), 7000);

  try {
    const url =
      `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(lat)}` +
      `&longitude=${encodeURIComponent(lon)}` +
      `&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,is_day` +
      `&timezone=auto`;

    const res = await fetch(url, { signal: ctrl.signal, cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as {
      current?: {
        temperature_2m?: number;
        relative_humidity_2m?: number;
        apparent_temperature?: number;
        weather_code?: number;
        wind_speed_10m?: number;
        is_day?: number;
      };
    };

    const cur = data.current;
    if (!cur || typeof cur.temperature_2m !== 'number') {
      return existing;
    }

    const code = typeof cur.weather_code === 'number' ? cur.weather_code : 3;
    const isDay = cur.is_day !== 0;
    const mapped = mapWeatherCode(code, isDay);

    const info: WeatherInfo = {
      tempC: Math.round(cur.temperature_2m),
      feelsLikeC: Math.round(cur.apparent_temperature ?? cur.temperature_2m),
      humidity: Math.round(cur.relative_humidity_2m ?? 70),
      windKmh: Math.round(cur.wind_speed_10m ?? 0),
      code,
      isDay,
      description: mapped.description,
      kind: mapped.kind,
      updatedAt: Date.now(),
    };

    try {
      localStorage.setItem(key, JSON.stringify(info));
    } catch {
      // ignore storage quota errors
    }

    return info;
  } catch {
    return existing;
  } finally {
    window.clearTimeout(timer);
  }
}

export function formatWeatherCompact(weather: WeatherInfo | null): string {
  if (!weather) return '';
  return `${weather.tempC}°C · ${weather.description}`;
}

export function formatWeatherWidgetText(weather: WeatherInfo | null): string {
  if (!weather) return '';
  return `Cuaca: ${weather.tempC}°C · ${weather.description} · Lembap ${weather.humidity}%`;
}
