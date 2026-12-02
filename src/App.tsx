import React, { useCallback, useEffect, useRef, useState } from 'react';
import { MotionConfig, motion } from 'motion/react';
import {
  Bell,
  BookOpen,
  CalendarDays,
  Compass,
  Download,
  HandHeart,
  Heart,
  Moon,
  Pencil,
  Sun,
  Tv,
  Watch,
  X,
} from 'lucide-react';
import { KajianPanel } from './components/KajianPanel';
import { KalenderPanel } from './components/KalenderPanel';
import { KiblatPanel } from './components/KiblatPanel';
import { type DzikirSensitivity, type DzikirTriggerSource, PanduanPanel } from './components/PanduanPanel';
import { PersistentVideoPlayer } from './components/PersistentVideoPlayer';
import { PushNotificationDrawer } from './components/PushNotificationDrawer';
import { QuranPanel } from './components/QuranPanel';
import { RealtimeWidgetHub } from './components/RealtimeWidgetHub';
import { PRAYER_LABELS, PRESET_CITIES, SholatPanel } from './components/SholatPanel';
import { parseYouTubeOrStreamUrl } from './data/tvChannels';
import type {
  ActiveStreamSource,
  DailyIbadahState,
  NextPrayerInfo,
  PrayerKey,
  PrayerTimings,
  PushNotificationEntry,
  SavedLocation,
  TabId,
  TvChannel,
  WajibPrayerKey,
} from './types/app';
import {
  DAYS_ID,
  formatDateKey,
  getFastingAndIslamicStatus,
  getHijriDate,
  getNextIslamicMilestone,
  getPasaran,
} from './utils/hijriCalendar';
import {
  dispatchSystemNotification,
  getAudioCtx,
  getNotificationPermissionState,
  isNativeAndroidApk,
  playDzikirTick,
  playGentleChime,
  refreshNativeAndroidWidget,
  registerServiceWorker,
  requestPushPermission,
  setNativeVolumeDzikir,
  syncNativeAndroidSchedule,
} from './utils/notifications';
import {
  detectLocationByIp,
  getAccuratePosition,
  getIndonesiaTimezone,
  type ResolvedIpLocation,
  resolveGpsLocation,
} from './utils/indonesiaLocation';
import {
  clearSavedAdzanFile,
  getMonthlyCachedTimings,
  loadDailyIbadah,
  loadPushHistory,
  loadSavedAdzanFile,
  saveCustomAdzanFile,
  saveDailyIbadah,
  saveMonthlyScheduleCache,
  savePushHistory,
} from './utils/storage';

const WAJIB_KEYS: WajibPrayerKey[] = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];
const NON_ADZAN_KEYS: PrayerKey[] = ['Imsak', 'Sunrise', 'Dhuha'];

function isValidHHMM(s: unknown): s is string {
  return /^\d{1,2}:\d{2}$/.test(String(s || ''));
}

function cleanTimeStr(val: unknown): string {
  return String(val || '').split(' ')[0].slice(0, 5);
}

function addMinutesToHHMM(hhmm: string, mins: number): string {
  if (!isValidHHMM(hhmm)) return '--:--';
  const [h, m] = hhmm.split(':').map(Number);
  const t = (h * 60 + m + mins + 1440) % 1440;
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
}

function calculateQibla(lat: number, lon: number): number {
  const r = (d: number) => (d * Math.PI) / 180;
  const deg = (x: number) => (x * 180) / Math.PI;
  const l1 = r(lat);
  const g1 = r(lon);
  const l2 = r(21.422487);
  const g2 = r(39.826206);
  const dg = g2 - g1;
  return (
    (deg(
      Math.atan2(
        Math.sin(dg) * Math.cos(l2),
        Math.cos(l1) * Math.sin(l2) - Math.sin(l1) * Math.cos(l2) * Math.cos(dg)
      )
    ) +
      360) %
    360
  );
}

function calculateDistanceKm(lat: number, lon: number): number {
  const R = 6371;
  const r = (d: number) => (d * Math.PI) / 180;
  const dLat = r(21.422487 - lat);
  const dLon = r(39.826206 - lon);
  const a =
    Math.sin(dLat / 2) ** 2 + Math.cos(r(lat)) * Math.cos(r(21.422487)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function getTimezoneLabel(): string {
  const m = -new Date().getTimezoneOffset();
  return m === 420 ? 'WIB' : m === 480 ? 'WITA' : m === 540 ? 'WIT' : '';
}

function computeNextPrayer(timings: PrayerTimings | null, now: Date): NextPrayerInfo | null {
  if (!timings) return null;
  const nowSec = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();

  let nextKey: WajibPrayerKey = 'Fajr';
  let isTomorrow = true;
  let prevKey: WajibPrayerKey = 'Isha';

  for (let i = 0; i < WAJIB_KEYS.length; i++) {
    const k = WAJIB_KEYS[i];
    if (!isValidHHMM(timings[k])) continue;
    const [h, m] = timings[k].split(':').map(Number);
    if (h * 3600 + m * 60 > nowSec) {
      nextKey = k;
      isTomorrow = false;
      prevKey = i > 0 ? WAJIB_KEYS[i - 1] : 'Isha';
      break;
    }
  }

  const label = PRAYER_LABELS.find((p) => p.key === nextKey)?.label || nextKey;
  const prevLabel = PRAYER_LABELS.find((p) => p.key === prevKey)?.label || prevKey;
  const timeStr = isValidHHMM(timings[nextKey]) ? timings[nextKey] : '--:--';
  const prevTimeStr = isValidHHMM(timings[prevKey]) ? timings[prevKey] : '--:--';

  let remainingSeconds = 0;
  let countdown = '--:--:--';
  let progressPercent = 0;

  if (isValidHHMM(timeStr)) {
    const [nh, nm] = timeStr.split(':').map(Number);
    const tgt = new Date(now);
    tgt.setHours(nh, nm, 0, 0);
    if (isTomorrow) tgt.setDate(tgt.getDate() + 1);
    remainingSeconds = Math.max(0, Math.floor((tgt.getTime() - now.getTime()) / 1000));
    countdown = `-${String(Math.floor(remainingSeconds / 3600)).padStart(2, '0')}:${String(
      Math.floor((remainingSeconds % 3600) / 60)
    ).padStart(2, '0')}:${String(remainingSeconds % 60).padStart(2, '0')}`;

    if (isValidHHMM(prevTimeStr)) {
      const [ph, pm] = prevTimeStr.split(':').map(Number);
      const prevDt = new Date(now);
      prevDt.setHours(ph, pm, 0, 0);
      if (prevDt.getTime() > now.getTime()) {
        prevDt.setDate(prevDt.getDate() - 1);
      }
      const span = Math.max(60, Math.floor((tgt.getTime() - prevDt.getTime()) / 1000));
      const elapsed = Math.max(0, Math.floor((now.getTime() - prevDt.getTime()) / 1000));
      progressPercent = Math.min(100, Math.max(0, (elapsed / span) * 100));
    }
  }

  return {
    key: nextKey,
    label,
    timeStr,
    isTomorrow,
    countdown,
    remainingSeconds,
    progressPercent,
    prevLabel,
    prevTimeStr,
  };
}

export default function App() {
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const t = localStorage.getItem('appTheme');
    return t === 'light' ? 'light' : 'dark';
  });
  const [activeTab, setActiveTab] = useState<TabId>('sholat');
  const [userName, setUserName] = useState(() => localStorage.getItem('userName') || 'Sahabat Muslim');
  const [nameModalOpen, setNameModalOpen] = useState(false);
  const [familyModalOpen, setFamilyModalOpen] = useState(false);
  const [downloadingHtml, setDownloadingHtml] = useState(false);
  const [downloadingZip, setDownloadingZip] = useState(false);
  const [nameDraft, setNameDraft] = useState('');

  const [now, setNow] = useState(() => new Date());
  const [hijriOffset, setHijriOffset] = useState(() => Number(localStorage.getItem('hijriOffset') || '0'));

  const [locationName, setLocationName] = useState('Memuat lokasi...');
  const [regionTimezoneLabel, setRegionTimezoneLabel] = useState<string>(() => getTimezoneLabel());
  const [gpsLoading, setGpsLoading] = useState(false);
  const [sourceNote, setSourceNote] = useState(
    'Sumber: Kemenag RI (myQuran API) & AlAdhan API. Cache otomatis 1 bulan penuh untuk mode offline.'
  );
  const [selectedPresetValue, setSelectedPresetValue] = useState(PRESET_CITIES[0].value);
  const [coords, setCoords] = useState<{ lat: number; lon: number; isApprox: boolean }>({
    lat: -2.6833,
    lon: 111.6167,
    isApprox: false,
  });
  const [timings, setTimings] = useState<PrayerTimings | null>(null);

  const [dailyIbadah, setDailyIbadah] = useState<DailyIbadahState>(() => loadDailyIbadah());

  // Tasbih & Hands-Free Dzikir state (motion / volume triggers)
  const [tasbihCount, setTasbihCount] = useState(() => Number(localStorage.getItem('tasbihCount') || '0'));
  const [tasbihRound, setTasbihRound] = useState(() => Number(localStorage.getItem('tasbihRound') || '1'));
  const [tasbihTotal, setTasbihTotal] = useState(() => Number(localStorage.getItem('tasbihTotal') || '0'));
  const [tasbihTarget, setTasbihTarget] = useState(() => Number(localStorage.getItem('tasbihTarget') || '33'));
  const [tasbihPhrase, setTasbihPhrase] = useState(() => localStorage.getItem('tasbihPhrase') || 'Subhanallah');
  const [vibrateOn, setVibrateOn] = useState(() => localStorage.getItem('tasbihVibrate') !== 'false');
  const [dzikirMotionEnabled, setDzikirMotionEnabled] = useState(() => {
    const saved = localStorage.getItem('dzikirMotionEnabled') === 'true';
    const isIOS =
      typeof navigator !== 'undefined' &&
      (/iPad|iPhone|iPod/.test(navigator.userAgent) ||
        (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));
    return saved && !isIOS;
  });
  const [dzikirVolumeEnabled, setDzikirVolumeEnabled] = useState(
    () => localStorage.getItem('dzikirVolumeEnabled') === 'true'
  );
  const [dzikirAudioCue, setDzikirAudioCue] = useState(() => localStorage.getItem('dzikirAudioCue') === 'true');
  const [dzikirSensitivity, setDzikirSensitivity] = useState<DzikirSensitivity>(() => {
    const s = localStorage.getItem('dzikirSensitivity');
    return s === 'high' || s === 'low' ? s : 'medium';
  });
  const [lastTriggerLabel, setLastTriggerLabel] = useState<string | null>(null);

  // Notifications & Audio
  const [alarmsEnabled, setAlarmsEnabled] = useState(() => localStorage.getItem('alarmsEnabled') === 'true');
  const [preAdzanMinutes, setPreAdzanMinutes] = useState(() =>
    Number(localStorage.getItem('preAdzanMinutes') || '10')
  );
  const [webSoundMode, setWebSoundMode] = useState<'adzan_file' | 'chime' | 'silent'>(() => {
    const m = localStorage.getItem('webSoundMode');
    return m === 'chime' || m === 'silent' ? m : 'adzan_file';
  });
  const [adzanFileLabel, setAdzanFileLabel] = useState('Belum dipilih (Nada Lembut)');
  const [hasCustomAdzan, setHasCustomAdzan] = useState(false);
  const [adzanPlayingLabel, setAdzanPlayingLabel] = useState<string | null>(null);
  const [pushDrawerOpen, setPushDrawerOpen] = useState(false);
  const [notifPerm, setNotifPerm] = useState<NotificationPermission | 'unsupported'>(() =>
    getNotificationPermissionState()
  );
  const [pushHistory, setPushHistory] = useState<PushNotificationEntry[]>(() => loadPushHistory());

  // Video / Audio coordination
  const [activeStream, setActiveStream] = useState<ActiveStreamSource | null>(null);
  const [activeTvId, setActiveTvId] = useState<string | null>(null);
  const [deadTvIds, setDeadTvIds] = useState<Set<string>>(() => {
    try {
      return new Set(JSON.parse(localStorage.getItem('deadTvIds') || '[]') as string[]);
    } catch {
      return new Set();
    }
  });
  const [allTvChannels, setAllTvChannels] = useState<TvChannel[]>([]);
  const [quranStopSignal, setQuranStopSignal] = useState(0);

  const [toastMsg, setToastMsg] = useState('');
  const toastTimerRef = useRef<number | null>(null);
  const adzanAudioRef = useRef<HTMLAudioElement | null>(null);
  const customAdzanBlobRef = useRef<string | null>(null);
  const customAdzanDataRef = useRef<string | null>(localStorage.getItem('customAdzanDataUrl'));
  const locationTokenRef = useRef(0);
  const currentScheduleDateRef = useRef(formatDateKey(new Date()));
  const firedNotificationsRef = useRef<Set<string>>(
    (() => {
      try {
        const raw = localStorage.getItem('firedNotifsToday');
        if (raw) {
          const parsed = JSON.parse(raw) as { dateKey?: string; ids?: string[] };
          if (parsed.dateKey === formatDateKey(new Date()) && Array.isArray(parsed.ids)) {
            return new Set(parsed.ids);
          }
        }
      } catch {
        // ignore
      }
      return new Set<string>();
    })()
  );

  const tasbihCountRef = useRef(tasbihCount);
  const tasbihTargetRef = useRef(tasbihTarget);
  const vibrateOnRef = useRef(vibrateOn);
  const dzikirAudioCueRef = useRef(dzikirAudioCue);
  const dzikirSensitivityRef = useRef(dzikirSensitivity);
  const dzikirHandlerRef = useRef<(source?: DzikirTriggerSource) => void>(() => {});
  const gravityRef = useRef({ x: 0, y: 0, z: 0 });
  const gravityInitRef = useRef(false);
  const lastMotionTriggerRef = useRef(0);
  const lastVolumeTriggerRef = useRef(0);

  tasbihCountRef.current = tasbihCount;
  tasbihTargetRef.current = tasbihTarget;
  vibrateOnRef.current = vibrateOn;
  dzikirAudioCueRef.current = dzikirAudioCue;
  dzikirSensitivityRef.current = dzikirSensitivity;

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(''), 2800);
  }, []);

  // Theme sync on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    localStorage.setItem('appTheme', theme);
  }, [theme]);

  // Service Worker registration & Android native permission sync
  useEffect(() => {
    registerServiceWorker();
    const onAndroidPerm = (e: CustomEvent<string>) => {
      setNotifPerm(e.detail === 'granted' ? 'granted' : 'denied');
    };
    window.addEventListener('androidPermissionResult', onAndroidPerm as EventListener);
    return () => {
      window.removeEventListener('androidPermissionResult', onAndroidPerm as EventListener);
    };
  }, []);

  // Load saved custom Adzan MP3
  useEffect(() => {
    loadSavedAdzanFile().then((s) => {
      if (s?.buffer && adzanAudioRef.current) {
        const blobUrl = URL.createObjectURL(new Blob([s.buffer], { type: s.type || 'audio/mpeg' }));
        customAdzanBlobRef.current = blobUrl;
        adzanAudioRef.current.src = blobUrl;
        setAdzanFileLabel(`Tersimpan: ${s.name}`);
        setHasCustomAdzan(true);
      } else if (customAdzanDataRef.current && adzanAudioRef.current) {
        adzanAudioRef.current.src = customAdzanDataRef.current;
        setAdzanFileLabel(`Tersimpan: ${localStorage.getItem('customAdzanFileName') || 'MP3 Adzan'}`);
        setHasCustomAdzan(true);
      }
    });
    return () => {
      if (customAdzanBlobRef.current) URL.revokeObjectURL(customAdzanBlobRef.current);
    };
  }, []);

  const stopWebAdzan = useCallback(() => {
    if (adzanAudioRef.current) {
      try {
        adzanAudioRef.current.pause();
        adzanAudioRef.current.currentTime = 0;
      } catch {
        // ignore
      }
    }
    setAdzanPlayingLabel(null);
  }, []);

  const playWebAdzan = useCallback(
    async (label: string, isTest = false) => {
      try {
        setQuranStopSignal((s) => s + 1);
        setActiveStream(null);
        setActiveTvId(null);
        getAudioCtx();

        const audio = adzanAudioRef.current;
        if (!audio) return;

        if (!audio.getAttribute('src')) {
          const s = await loadSavedAdzanFile();
          if (s?.buffer) {
            if (customAdzanBlobRef.current) URL.revokeObjectURL(customAdzanBlobRef.current);
            customAdzanBlobRef.current = URL.createObjectURL(
              new Blob([s.buffer], { type: s.type || 'audio/mpeg' })
            );
            audio.src = customAdzanBlobRef.current;
          } else if (customAdzanDataRef.current) {
            audio.src = customAdzanDataRef.current;
          } else {
            setAdzanPlayingLabel(null);
            playGentleChime();
            if (isTest) {
              showToast('Belum ada MP3 dipilih. Nada lembut bawaan diputar.');
            }
            return;
          }
        }
        audio.muted = false;
        audio.currentTime = 0;
        await audio.play();
        setAdzanPlayingLabel(label);
      } catch {
        setAdzanPlayingLabel(null);
        playGentleChime();
        if (isTest) {
          showToast('Tidak dapat memutar MP3. Nada lembut bawaan diputar.');
        }
      }
    },
    [showToast]
  );

  const pushAndRecord = useCallback(
    async (
      title: string,
      body: string,
      category: PushNotificationEntry['category'],
      tag?: string
    ) => {
      const entry = await dispatchSystemNotification(title, body, category, tag);
      setPushHistory((prev) => {
        const next = [entry, ...prev].slice(0, 30);
        savePushHistory(next);
        return next;
      });
    },
    []
  );

  // Location & Schedule Loaders
  const applyTimings = useCallback(
    (newTimings: PrayerTimings, name: string, note: string, locKey: string) => {
      const todayKey = formatDateKey(new Date());
      setTimings(newTimings);
      setLocationName(name);
      setSourceNote(note);
      localStorage.setItem(
        'cachedTimings',
        JSON.stringify({ dateKey: todayKey, locKey, timings: newTimings })
      );
    },
    []
  );

  const loadOfflineFallback = useCallback(
    (name: string, locKey: string) => {
      const todayKey = formatDateKey(new Date());
      const monthly = locKey ? getMonthlyCachedTimings(locKey, todayKey) : null;
      if (monthly) {
        setTimings(monthly);
        setLocationName(`${name} (Offline)`);
        setSourceNote(`Mode Offline: Menggunakan jadwal tersimpan akurat untuk tanggal ${todayKey}.`);
        return;
      }
      try {
        const raw = localStorage.getItem('cachedTimings');
        if (raw) {
          const parsed = JSON.parse(raw) as { timings?: PrayerTimings };
          if (parsed.timings) {
            setTimings(parsed.timings);
            setLocationName(`${name} (Cache)`);
            setSourceNote('Mode Offline: Menggunakan cache jadwal terakhir yang tersimpan.');
          }
        }
      } catch {
        // ignore
      }
    },
    []
  );

  const loadByCoords = useCallback(
    async (lat: number, lon: number, labelName: string, saveLoc = true, explicitTz?: string) => {
      const token = ++locationTokenRef.current;
      const locKey = `coords:${lat.toFixed(2)},${lon.toFixed(2)}`;
      const tzInfo = getIndonesiaTimezone(lat, lon);
      const tzString = explicitTz || tzInfo?.tz;
      setRegionTimezoneLabel(tzInfo?.label || getTimezoneLabel());

      if (saveLoc) {
        const saved: SavedLocation = { mode: 'coords', lat, lon, name: labelName };
        localStorage.setItem('savedLocation', JSON.stringify(saved));
      }
      setCoords({ lat, lon, isApprox: false });

      const n = new Date();
      const dd = String(n.getDate()).padStart(2, '0');
      const mm = String(n.getMonth() + 1).padStart(2, '0');
      const yyyy = n.getFullYear();
      const todayKey = formatDateKey(n);
      const tzParam = tzString ? `&timezonestring=${encodeURIComponent(tzString)}` : '';

      const mapT = (t: Record<string, string>): PrayerTimings => {
        const sr = cleanTimeStr(t.Sunrise);
        return {
          Imsak: cleanTimeStr(t.Imsak),
          Fajr: cleanTimeStr(t.Fajr),
          Sunrise: sr,
          Dhuha: addMinutesToHHMM(sr, 23),
          Dhuhr: cleanTimeStr(t.Dhuhr),
          Asr: cleanTimeStr(t.Asr),
          Maghrib: cleanTimeStr(t.Maghrib),
          Isha: cleanTimeStr(t.Isha),
        };
      };

      try {
        const resM = await fetch(
          `https://api.aladhan.com/v1/calendar/${yyyy}/${Number(mm)}?latitude=${lat}&longitude=${lon}&method=20${tzParam}`
        );
        const jsonM = await resM.json();
        if (token !== locationTokenRef.current) return;
        if (jsonM.code === 200 && Array.isArray(jsonM.data)) {
          const monthMap: Record<string, PrayerTimings> = {};
          jsonM.data.forEach((item: { date?: { gregorian?: { date?: string } }; timings?: Record<string, string> }) => {
            const gDate = item.date?.gregorian?.date;
            if (gDate && /^\d{2}-\d{2}-\d{4}$/.test(gDate) && item.timings) {
              const [dS, mS, yS] = gDate.split('-');
              monthMap[`${yS}-${mS}-${dS}`] = mapT(item.timings);
            }
          });
          if (monthMap[todayKey]) {
            saveMonthlyScheduleCache(locKey, monthMap);
            applyTimings(
              monthMap[todayKey],
              labelName,
              `Sumber: AlAdhan API (Metode Kemenag RI${tzInfo ? ` · ${tzInfo.label}` : ''} · Cache 1 bulan offline).`,
              locKey
            );
            return;
          }
        }
      } catch {
        // fallback below
      }

      if (token !== locationTokenRef.current) return;
      try {
        const res = await fetch(
          `https://api.aladhan.com/v1/timings/${dd}-${mm}-${yyyy}?latitude=${lat}&longitude=${lon}&method=20${tzParam}`
        );
        const json = await res.json();
        if (token !== locationTokenRef.current) return;
        if (json.code === 200 && json.data?.timings) {
          applyTimings(
            mapT(json.data.timings),
            labelName,
            `Sumber: AlAdhan API (Metode Kemenag RI berdasarkan koordinat GPS${tzInfo ? ` · ${tzInfo.label}` : ''}).`,
            locKey
          );
          return;
        }
      } catch {
        // fallback below
      }

      if (token === locationTokenRef.current) loadOfflineFallback(labelName, locKey);
    },
    [applyTimings, loadOfflineFallback]
  );

  const loadByKemenagCity = useCallback(
    async (cityId: string, cityName: string, lat: number | null, lon: number | null) => {
      const token = ++locationTokenRef.current;
      const locKey = `kemenag:${cityId}`;
      let resolvedLat = lat;
      let resolvedLon = lon;
      let isApprox = false;

      if (resolvedLat == null || resolvedLon == null) {
        const cleanName = cityName.replace(/^(KAB\.|KOTA)\s+/i, '').trim();
        try {
          const j = await (
            await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cleanName)}&count=5&language=id`)
          ).json();
          if (j.results?.length) {
            const m = j.results.find((r: { country_code: string }) => r.country_code === 'ID') || j.results[0];
            resolvedLat = m.latitude;
            resolvedLon = m.longitude;
          }
        } catch {
          // ignore
        }
        if (resolvedLat == null || resolvedLon == null) {
          resolvedLat = -6.2088;
          resolvedLon = 106.8456;
          isApprox = true;
        }
      }

      if (token !== locationTokenRef.current) return;
      const saved: SavedLocation = {
        mode: 'kemenag',
        cityId,
        name: cityName,
        lat: isApprox ? null : resolvedLat,
        lon: isApprox ? null : resolvedLon,
        isApprox,
      };
      localStorage.setItem('savedLocation', JSON.stringify(saved));
      setCoords({ lat: resolvedLat, lon: resolvedLon, isApprox });
      const initialTz = getIndonesiaTimezone(resolvedLat, resolvedLon, cityName);
      if (initialTz) setRegionTimezoneLabel(initialTz.label);

      const n = new Date();
      const dd = String(n.getDate()).padStart(2, '0');
      const mm = String(n.getMonth() + 1).padStart(2, '0');
      const yyyy = n.getFullYear();
      const todayKey = formatDateKey(n);

      const mapQ = (j: Record<string, string>): PrayerTimings => ({
        Imsak: j.imsak,
        Fajr: j.subuh,
        Sunrise: j.terbit,
        Dhuha: j.dhuha,
        Dhuhr: j.dzuhur,
        Asr: j.ashar,
        Maghrib: j.maghrib,
        Isha: j.isya,
      });

      try {
        const jsonM = await (await fetch(`https://api.myquran.com/v2/sholat/jadwal/${cityId}/${yyyy}/${mm}`)).json();
        if (token !== locationTokenRef.current) return;
        if (jsonM.status && Array.isArray(jsonM.data?.jadwal)) {
          const regionTz = getIndonesiaTimezone(resolvedLat, resolvedLon, jsonM.data?.daerah || cityName);
          if (regionTz) setRegionTimezoneLabel(regionTz.label);
          const monthMap: Record<string, PrayerTimings> = {};
          jsonM.data.jadwal.forEach((item: Record<string, string>) => {
            if (/^\d{4}-\d{2}-\d{2}$/.test(item.date || '')) {
              monthMap[item.date] = mapQ(item);
            }
          });
          if (monthMap[todayKey]) {
            saveMonthlyScheduleCache(locKey, monthMap);
            applyTimings(
              monthMap[todayKey],
              cityName,
              `Sumber: Data Resmi Bimas Islam Kemenag RI${regionTz ? ` (${regionTz.label})` : ''} (Cache 1 bulan offline).`,
              locKey
            );
            return;
          }
        }
      } catch {
        // fallback below
      }

      if (token !== locationTokenRef.current) return;
      try {
        const json = await (await fetch(`https://api.myquran.com/v2/sholat/jadwal/${cityId}/${yyyy}-${mm}-${dd}`)).json();
        if (token !== locationTokenRef.current) return;
        if (json.status && json.data?.jadwal) {
          const regionTz = getIndonesiaTimezone(resolvedLat, resolvedLon, json.data?.daerah || cityName);
          if (regionTz) setRegionTimezoneLabel(regionTz.label);
          applyTimings(
            mapQ(json.data.jadwal),
            cityName,
            `Sumber: Data Resmi Bimas Islam Kemenag RI${regionTz ? ` (${regionTz.label})` : ''} (via myQuran API).`,
            locKey
          );
          return;
        }
      } catch {
        // fallback below
      }

      if (token === locationTokenRef.current) {
        const hit = getMonthlyCachedTimings(locKey, todayKey);
        if (hit) loadOfflineFallback(cityName, locKey);
        else await loadByCoords(resolvedLat, resolvedLon, cityName, false, initialTz?.tz);
      }
    },
    [applyTimings, loadByCoords, loadOfflineFallback]
  );

  const loadPreset = useCallback(
    async (value: string, kemenagQuery: string, label: string) => {
      setSelectedPresetValue(value);
      const [lat, lon] = value.split(',').map(Number);
      try {
        const j = await (
          await fetch(`https://api.myquran.com/v2/sholat/kota/cari/${encodeURIComponent(kemenagQuery)}`)
        ).json();
        if (j.status && j.data?.length) {
          await loadByKemenagCity(j.data[0].id, j.data[0].lokasi, lat, lon);
          return;
        }
      } catch {
        // fallback
      }
      await loadByCoords(lat, lon, label, true);
    },
    [loadByCoords, loadByKemenagCity]
  );

  const applyIpLocation = useCallback(
    async (ipLoc: ResolvedIpLocation) => {
      if (ipLoc.tzInfo) {
        setRegionTimezoneLabel(ipLoc.tzInfo.label);
      }
      if (ipLoc.kemenagCity) {
        await loadByKemenagCity(ipLoc.kemenagCity.id, ipLoc.displayName, ipLoc.lat, ipLoc.lon);
      } else {
        await loadByCoords(ipLoc.lat, ipLoc.lon, ipLoc.displayName, true, ipLoc.tzInfo?.tz);
      }
    },
    [loadByCoords, loadByKemenagCity]
  );

  const initLocation = useCallback(async () => {
    try {
      const raw = localStorage.getItem('savedLocation');
      if (raw) {
        const loc = JSON.parse(raw) as SavedLocation;
        if (loc.mode === 'kemenag' && loc.cityId) {
          loadByKemenagCity(loc.cityId, loc.name, loc.lat, loc.lon);
          return;
        }
        if (loc.mode === 'coords' && loc.lat != null && loc.lon != null) {
          loadByCoords(loc.lat, loc.lon, loc.name);
          return;
        }
      }
    } catch {
      // ignore
    }

    // First-visit automatic detection: try GPS, fall back automatically to IP location if denied/unavailable
    setLocationName('Mendeteksi lokasi otomatis...');
    const ipPromise = detectLocationByIp();

    let permState: PermissionState | 'unsupported' = 'unsupported';
    try {
      if (navigator.permissions?.query) {
        const status = await navigator.permissions.query({ name: 'geolocation' });
        permState = status.state;
      }
    } catch {
      permState = 'unsupported';
    }

    if (permState === 'denied' || !navigator.geolocation) {
      const ipLoc = await ipPromise;
      if (ipLoc) {
        await applyIpLocation(ipLoc);
        return;
      }
      const first = PRESET_CITIES[0];
      await loadPreset(first.value, first.kemenag, first.label);
      return;
    }

    if (permState === 'granted') {
      try {
        const pos = await getAccuratePosition();
        const { latitude, longitude } = pos.coords;
        const resolved = await resolveGpsLocation(latitude, longitude);
        if (resolved.tzInfo) setRegionTimezoneLabel(resolved.tzInfo.label);
        if (resolved.kemenagCity) {
          await loadByKemenagCity(resolved.kemenagCity.id, resolved.displayName, latitude, longitude);
        } else {
          await loadByCoords(latitude, longitude, resolved.displayName, true, resolved.tzInfo?.tz);
        }
        return;
      } catch {
        const ipLoc = await ipPromise;
        if (ipLoc) {
          await applyIpLocation(ipLoc);
          return;
        }
        const first = PRESET_CITIES[0];
        await loadPreset(first.value, first.kemenag, first.label);
        return;
      }
    }

    // Permission is 'prompt' or unsupported: load IP location immediately so prayer times appear without user interaction,
    // while simultaneously letting GPS upgrade to exact location if granted.
    let gpsResolved = false;
    let ipApplied = false;

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        gpsResolved = true;
        const { latitude, longitude } = pos.coords;
        const resolved = await resolveGpsLocation(latitude, longitude);
        if (resolved.tzInfo) setRegionTimezoneLabel(resolved.tzInfo.label);
        if (resolved.kemenagCity) {
          await loadByKemenagCity(resolved.kemenagCity.id, resolved.displayName, latitude, longitude);
        } else {
          await loadByCoords(latitude, longitude, resolved.displayName, true, resolved.tzInfo?.tz);
        }
      },
      async (err) => {
        const ipLoc = await ipPromise;
        if (ipLoc) {
          if (!ipApplied) {
            ipApplied = true;
            await applyIpLocation(ipLoc);
          }
          if (err.code === err.PERMISSION_DENIED) {
            showToast(`Akses GPS ditolak. Lokasi otomatis IP: ${ipLoc.displayName}`);
          }
        } else if (!ipApplied) {
          const first = PRESET_CITIES[0];
          await loadPreset(first.value, first.kemenag, first.label);
        }
      },
      { enableHighAccuracy: true, timeout: 6000, maximumAge: 60000 }
    );

    const ipLoc = await ipPromise;
    if (!gpsResolved && ipLoc) {
      ipApplied = true;
      await applyIpLocation(ipLoc);
    } else if (!gpsResolved && !ipLoc) {
      const first = PRESET_CITIES[0];
      await loadPreset(first.value, first.kemenag, first.label);
    }
  }, [applyIpLocation, loadByCoords, loadByKemenagCity, loadPreset, showToast]);

  useEffect(() => {
    initLocation();
  }, [initLocation]);

  // 1-second ticker + throttle-resistant prayer/pre-adzan alarm evaluator
  useEffect(() => {
    const markFired = (todayKey: string, fireId: string) => {
      firedNotificationsRef.current.add(fireId);
      try {
        localStorage.setItem(
          'firedNotifsToday',
          JSON.stringify({ dateKey: todayKey, ids: [...firedNotificationsRef.current] })
        );
      } catch {
        // ignore
      }
    };

    const checkAlarms = (currentNow: Date) => {
      if (!alarmsEnabled || !timings) return;
      const todayKey = formatDateKey(currentNow);
      const nowSec = currentNow.getHours() * 3600 + currentNow.getMinutes() * 60 + currentNow.getSeconds();

      for (const k of WAJIB_KEYS) {
        const tStr = timings[k];
        if (!isValidHHMM(tStr)) continue;
        const [h, m] = tStr.split(':').map(Number);
        const targetSec = h * 3600 + m * 60;
        const lbl = PRAYER_LABELS.find((p) => p.key === k)?.label || k;

        // Exact window (0..90s after prayer time) so background browser throttling doesn't miss it
        const fireId = `${todayKey}:${k}`;
        if (nowSec >= targetSec && nowSec <= targetSec + 90 && !firedNotificationsRef.current.has(fireId)) {
          markFired(todayKey, fireId);
          pushAndRecord(`Waktu ${lbl} Telah Tiba`, `Sekarang pukul ${tStr} (${locationName}).`, 'adzan', fireId);
          if (webSoundMode === 'adzan_file') playWebAdzan(lbl, false);
          else if (webSoundMode === 'chime') playGentleChime();
        }

        // Pre-adzan reminder
        if (preAdzanMinutes > 0) {
          const preTargetSec = targetSec - preAdzanMinutes * 60;
          const preId = `${todayKey}:pre:${k}:${preAdzanMinutes}`;
          if (
            preTargetSec >= 0 &&
            nowSec >= preTargetSec &&
            nowSec <= preTargetSec + 90 &&
            !firedNotificationsRef.current.has(preId)
          ) {
            markFired(todayKey, preId);
            pushAndRecord(
              `${preAdzanMinutes} Menit Menuju ${lbl}`,
              `Bersiap menunaikan sholat ${lbl} pukul ${tStr}.`,
              'pre-adzan',
              preId
            );
            if (webSoundMode !== 'silent') playGentleChime();
          }
        }
      }

      for (const k of NON_ADZAN_KEYS) {
        const tStr = timings[k];
        if (!isValidHHMM(tStr)) continue;
        const [h, m] = tStr.split(':').map(Number);
        const targetSec = h * 3600 + m * 60;
        const lbl = PRAYER_LABELS.find((p) => p.key === k)?.label || k;
        const fireId = `${todayKey}:${k}`;
        if (nowSec >= targetSec && nowSec <= targetSec + 90 && !firedNotificationsRef.current.has(fireId)) {
          markFired(todayKey, fireId);
          pushAndRecord(`Pengingat ${lbl}`, `Masuk waktu ${lbl} (${tStr}).`, 'adzan', fireId);
          if (webSoundMode !== 'silent') playGentleChime();
        }
      }
    };

    const tick = () => {
      const currentNow = new Date();
      setNow(currentNow);
      const key = formatDateKey(currentNow);
      if (key !== currentScheduleDateRef.current) {
        currentScheduleDateRef.current = key;
        firedNotificationsRef.current.clear();
        setDailyIbadah(loadDailyIbadah());
        initLocation();
      }
      checkAlarms(currentNow);
    };

    checkAlarms(new Date());
    const id = window.setInterval(tick, 1000);
    const onVis = () => {
      if (document.visibilityState === 'visible') tick();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [alarmsEnabled, initLocation, locationName, playWebAdzan, preAdzanMinutes, pushAndRecord, timings, webSoundMode]);

  // Derived hero & widget metrics
  let afterMaghrib = false;
  if (isValidHHMM(timings?.Maghrib)) {
    const [mh, mm] = timings.Maghrib.split(':').map(Number);
    if (now.getHours() * 60 + now.getMinutes() >= mh * 60 + mm) afterMaghrib = true;
  }
  const hijriHero = getHijriDate(now, hijriOffset, afterMaghrib ? 1 : 0);
  const refPasaranDate = afterMaghrib ? new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1) : now;
  const nextMilestone = getNextIslamicMilestone(now, hijriOffset);
  const nextPrayer = computeNextPrayer(timings, now);

  const todayFast = getFastingAndIslamicStatus(now, getHijriDate(now, hijriOffset)).items.filter(
    (x) => x.type !== 'haram'
  );
  const tmrDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const tmrFast = getFastingAndIslamicStatus(tmrDate, getHijriDate(tmrDate, hijriOffset)).items.filter(
    (x) => x.type !== 'haram'
  );

  const qiblaBearing = calculateQibla(coords.lat, coords.lon);
  const qiblaDistanceKm = calculateDistanceKm(coords.lat, coords.lon);
  const unreadNotifs = pushHistory.filter((n) => !n.read).length;
  const hijriSummaryText = `${hijriHero.day} ${hijriHero.monthName} ${hijriHero.year} H · ${DAYS_ID[refPasaranDate.getDay()]} ${getPasaran(refPasaranDate)}`;

  // Keep Native Android Alarms + Home Screen Widget & Volume Key Dzikir synced
  useEffect(() => {
    syncNativeAndroidSchedule({
      locationName,
      timezoneLabel: regionTimezoneLabel,
      hijriText: hijriSummaryText,
      alarmsEnabled,
      preAdzanMinutes,
      timings,
    });
  }, [alarmsEnabled, hijriSummaryText, locationName, preAdzanMinutes, regionTimezoneLabel, timings]);

  useEffect(() => {
    setNativeVolumeDzikir(dzikirVolumeEnabled);
  }, [dzikirVolumeEnabled]);

  const handleTogglePrayerDone = (key: WajibPrayerKey) => {
    setDailyIbadah((prev) => {
      const next: DailyIbadahState = {
        ...prev,
        dateKey: formatDateKey(new Date()),
        prayersDone: { ...prev.prayersDone, [key]: !prev.prayersDone[key] },
      };
      saveDailyIbadah(next);
      return next;
    });
  };

  const handleDzikirIncrement = useCallback(
    (source: DzikirTriggerSource = 'tasbih') => {
      setDailyIbadah((prev) => {
        const next: DailyIbadahState = {
          ...prev,
          dateKey: formatDateKey(new Date()),
          dzikirToday: prev.dzikirToday + 1,
        };
        saveDailyIbadah(next);
        return next;
      });

      if (source !== 'tap') {
        const target = tasbihTargetRef.current;
        const nextCountRaw = tasbihCountRef.current + 1;
        const reachedTarget = target > 0 && nextCountRaw >= target;

        setTasbihTotal((prevTotal) => {
          const nextTotal = prevTotal + 1;
          localStorage.setItem('tasbihTotal', String(nextTotal));
          return nextTotal;
        });

        if (reachedTarget) {
          tasbihCountRef.current = 0;
          setTasbihCount(0);
          localStorage.setItem('tasbihCount', '0');
          setTasbihRound((r) => {
            const nr = r + 1;
            localStorage.setItem('tasbihRound', String(nr));
            return nr;
          });
        } else {
          tasbihCountRef.current = nextCountRaw;
          setTasbihCount(nextCountRaw);
          localStorage.setItem('tasbihCount', String(nextCountRaw));
        }

        if (vibrateOnRef.current && 'vibrate' in navigator) {
          navigator.vibrate(reachedTarget ? [120, 60, 140] : 35);
        }
        if (dzikirAudioCueRef.current) {
          playDzikirTick(reachedTarget);
        }

        if (source === 'motion') {
          setLastTriggerLabel('Getaran / Gerak HP');
        } else if (source === 'volume') {
          setLastTriggerLabel('Tombol Volume');
        }
      }
    },
    []
  );

  dzikirHandlerRef.current = handleDzikirIncrement;

  const handleToggleMotionTrigger = useCallback(
    async (val: boolean) => {
      if (!val) {
        setDzikirMotionEnabled(false);
        localStorage.setItem('dzikirMotionEnabled', 'false');
        showToast('Deteksi getaran/gerak HP dimatikan');
        return;
      }
      if (typeof DeviceMotionEvent === 'undefined') {
        showToast('Perangkat/browser tidak mendukung sensor gerak.');
        return;
      }
      const isIOS =
        /iPad|iPhone|iPod/.test(navigator.userAgent) ||
        (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
      const reqPerm = (DeviceMotionEvent as unknown as { requestPermission?: () => Promise<string> })
        .requestPermission;
      if (isIOS && typeof reqPerm === 'function') {
        try {
          const res = await reqPerm();
          if (res !== 'granted') {
            showToast('Izin sensor gerak ditolak oleh perangkat.');
            return;
          }
        } catch {
          showToast('Sensor gerak memerlukan koneksi HTTPS di perangkat iOS.');
          return;
        }
      }
      gravityInitRef.current = false;
      setDzikirMotionEnabled(true);
      localStorage.setItem('dzikirMotionEnabled', 'true');
      showToast('Mode getar/goyang aktif. Goyangkan atau ketuk HP perlahan untuk berdzikir.');
    },
    [showToast]
  );

  const handleToggleVolumeTrigger = useCallback(
    (val: boolean) => {
      setDzikirVolumeEnabled(val);
      localStorage.setItem('dzikirVolumeEnabled', String(val));
      showToast(
        val
          ? 'Tombol Volume (+/-) aktif untuk menambah hitungan dzikir.'
          : 'Pemicu tombol Volume dimatikan.'
      );
    },
    [showToast]
  );

  // Device shake / tap vibration detection for eyes-free dzikir
  useEffect(() => {
    if (!dzikirMotionEnabled) return;

    const thresholds: Record<DzikirSensitivity, number> = {
      high: 6.5,
      medium: 10.5,
      low: 15.5,
    };

    const onDeviceMotion = (e: DeviceMotionEvent) => {
      let mag = 0;
      const acc = e.acceleration;
      if (
        acc &&
        typeof acc.x === 'number' &&
        typeof acc.y === 'number' &&
        typeof acc.z === 'number'
      ) {
        mag = Math.sqrt(acc.x * acc.x + acc.y * acc.y + acc.z * acc.z);
      } else {
        const ag = e.accelerationIncludingGravity;
        if (
          !ag ||
          typeof ag.x !== 'number' ||
          typeof ag.y !== 'number' ||
          typeof ag.z !== 'number'
        ) {
          return;
        }
        if (!gravityInitRef.current) {
          gravityRef.current = { x: ag.x, y: ag.y, z: ag.z };
          gravityInitRef.current = true;
          return;
        }
        const alpha = 0.8;
        gravityRef.current.x = alpha * gravityRef.current.x + (1 - alpha) * ag.x;
        gravityRef.current.y = alpha * gravityRef.current.y + (1 - alpha) * ag.y;
        gravityRef.current.z = alpha * gravityRef.current.z + (1 - alpha) * ag.z;
        const lx = ag.x - gravityRef.current.x;
        const ly = ag.y - gravityRef.current.y;
        const lz = ag.z - gravityRef.current.z;
        mag = Math.sqrt(lx * lx + ly * ly + lz * lz);
      }

      const threshold = thresholds[dzikirSensitivityRef.current];
      const nowMs = Date.now();
      if (mag >= threshold && nowMs - lastMotionTriggerRef.current >= 480) {
        lastMotionTriggerRef.current = nowMs;
        dzikirHandlerRef.current('motion');
      }
    };

    window.addEventListener('devicemotion', onDeviceMotion, true);
    return () => {
      window.removeEventListener('devicemotion', onDeviceMotion, true);
    };
  }, [dzikirMotionEnabled]);

  // Hardware Volume Up / Volume Down key detection for eyes-free dzikir
  useEffect(() => {
    if (!dzikirVolumeEnabled) return;

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return;
      }
      const isVolumeKey =
        e.key === 'AudioVolumeUp' ||
        e.key === 'AudioVolumeDown' ||
        e.key === 'VolumeUp' ||
        e.key === 'VolumeDown' ||
        e.keyCode === 24 ||
        e.keyCode === 25;
      if (!isVolumeKey) return;

      e.preventDefault();
      const nowMs = Date.now();
      if (nowMs - lastVolumeTriggerRef.current >= 180) {
        lastVolumeTriggerRef.current = nowMs;
        dzikirHandlerRef.current('volume');
      }
    };

    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [dzikirVolumeEnabled]);

  // Keep screen responsive via Wake Lock while hands-free dzikir is active
  useEffect(() => {
    if (!dzikirMotionEnabled && !dzikirVolumeEnabled) return;
    let sentinel: { release: () => Promise<void> } | null = null;
    const wakeLockApi = (
      navigator as unknown as {
        wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> };
      }
    ).wakeLock;

    const acquire = async () => {
      try {
        if (wakeLockApi && document.visibilityState === 'visible') {
          sentinel = await wakeLockApi.request('screen');
        }
      } catch {
        // ignore unsupported/blocked wakeLock
      }
    };

    acquire();
    const onVis = () => {
      if (document.visibilityState === 'visible' && !sentinel) acquire();
    };
    document.addEventListener('visibilitychange', onVis);

    return () => {
      document.removeEventListener('visibilitychange', onVis);
      if (sentinel) {
        sentinel.release().catch(() => {});
      }
    };
  }, [dzikirMotionEnabled, dzikirVolumeEnabled]);

  const handleUseGps = useCallback(async () => {
    getAudioCtx();
    setGpsLoading(true);
    try {
      const pos = await getAccuratePosition((statusMsg) => {
        setLocationName(statusMsg);
      });
      const { latitude, longitude } = pos.coords;
      setLocationName('Mengidentifikasi wilayah Indonesia...');
      const resolved = await resolveGpsLocation(latitude, longitude);
      if (resolved.tzInfo) {
        setRegionTimezoneLabel(resolved.tzInfo.label);
      }

      if (resolved.kemenagCity) {
        await loadByKemenagCity(resolved.kemenagCity.id, resolved.displayName, latitude, longitude);
      } else {
        await loadByCoords(latitude, longitude, resolved.displayName, true, resolved.tzInfo?.tz);
      }
      showToast(`Lokasi GPS diperbarui: ${resolved.displayName}`);
    } catch (err) {
      const gpsCode = (err as { gpsCode?: string })?.gpsCode;
      setLocationName('Mendeteksi lokasi otomatis berbasis IP...');
      const ipLoc = await detectLocationByIp();
      if (ipLoc) {
        await applyIpLocation(ipLoc);
        showToast(
          gpsCode === 'denied'
            ? `Akses GPS ditolak. Lokasi otomatis IP: ${ipLoc.displayName}`
            : `Sinyal GPS lemah. Lokasi otomatis IP: ${ipLoc.displayName}`
        );
      } else {
        const msg = err instanceof Error ? err.message : 'Gagal mengambil GPS. Pastikan izin lokasi aktif.';
        showToast(msg);
        initLocation();
      }
    } finally {
      setGpsLoading(false);
    }
  }, [applyIpLocation, initLocation, loadByCoords, loadByKemenagCity, showToast]);

  const handleToggleAlarms = async (val: boolean) => {
    if (val) {
      getAudioCtx();
      const perm = await requestPushPermission();
      setNotifPerm(perm);
      if (perm === 'denied') {
        showToast('Izin notifikasi browser diblokir. Tetap aktif dengan suara in-app.');
      } else {
        showToast('Pengingat waktu sholat & push aktif');
      }
    }
    setAlarmsEnabled(val);
    localStorage.setItem('alarmsEnabled', String(val));
  };

  const handleTriggerInstantPush = async (preset: 'adzan' | 'fasting' | 'kajian') => {
    const perm = await requestPushPermission();
    setNotifPerm(perm);
    if (preset === 'adzan') {
      await pushAndRecord(
        `Pembaruan Sholat (${locationName})`,
        nextPrayer
          ? `Berikutnya: ${nextPrayer.label} pukul ${nextPrayer.timeStr} (${nextPrayer.countdown}).`
          : 'Jadwal sholat hari ini telah diperbarui.',
        'adzan'
      );
    } else if (preset === 'fasting') {
      const msg =
        tmrFast.length > 0
          ? `Besok jadwal: ${tmrFast.map((f) => f.label).join(' & ')}. Siapkan niat malam ini.`
          : todayFast.length > 0
            ? `Hari ini: ${todayFast.map((f) => f.label).join(' & ')}.`
            : 'Cek jadwal puasa Senin-Kamis & Ayyamul Bidh di menu Kalender.';
      await pushAndRecord('Pengingat Puasa Sunnah', msg, 'puasa');
    } else {
      await pushAndRecord(
        'Siaran Kajian & Makkah Live',
        'Siaran langsung Masjidil Haram & Masjid Nabawi tersedia di menu Kajian.',
        'kajian'
      );
    }
    playGentleChime();
    showToast('Notifikasi push instan dikirim');
  };

  const handlePlayTvChannel = (ch: TvChannel, serverIdx: number) => {
    setQuranStopSignal((s) => s + 1);
    stopWebAdzan();
    setActiveTvId(ch.id);
    if (serverIdx < ch.hls.length) {
      const suffix = ch.hls.length > 1 ? ` · Server ${serverIdx + 1}/${ch.hls.length}` : '';
      setActiveStream({
        type: 'hls',
        url: ch.hls[serverIdx],
        title: `${ch.name}${suffix}`,
        liveBadge: true,
        channelObj: ch,
        serverIdx,
      });
    } else if (ch.ytId) {
      setActiveStream({
        type: 'yt',
        ytId: ch.ytId,
        title: `${ch.name} · YouTube Live`,
        liveBadge: true,
        channelObj: ch,
        serverIdx,
      });
    }
    showToast(`Memutar ${ch.name}`);
  };

  const handlePlayCustomUrl = (title: string, url: string) => {
    const parsed = parseYouTubeOrStreamUrl(url);
    if (!parsed) {
      showToast('Tautan tidak valid.');
      return;
    }
    setQuranStopSignal((s) => s + 1);
    stopWebAdzan();
    setActiveTvId(null);
    if (parsed.kind === 'yt') {
      setActiveStream({
        type: 'yt',
        ytId: parsed.vid,
        listId: parsed.listId,
        title: title || 'Kajian YouTube',
        liveBadge: false,
        channelObj: { id: 'custom', name: title, cat: 'global', badge: 'YouTube', sub: '', hls: [], watchUrl: parsed.watchUrl },
      });
    } else {
      setActiveStream({
        type: 'hls',
        url: parsed.url,
        title: title || 'Stream Kajian',
        liveBadge: false,
        channelObj: { id: 'custom', name: title, cat: 'global', badge: 'Stream', sub: '', hls: [parsed.url], watchUrl: parsed.watchUrl },
        serverIdx: 0,
      });
    }
  };

  const navItems: Array<{ id: TabId; label: string; icon: React.ReactNode }> = [
    { id: 'sholat', label: 'Sholat', icon: <Watch className="w-5 h-5" /> },
    { id: 'quran', label: "Al-Qur'an", icon: <BookOpen className="w-5 h-5" /> },
    { id: 'kalender', label: 'Kalender', icon: <CalendarDays className="w-5 h-5" /> },
    { id: 'panduan', label: 'Panduan', icon: <HandHeart className="w-5 h-5" /> },
    { id: 'kiblat', label: 'Kiblat', icon: <Compass className="w-5 h-5" /> },
    { id: 'kajian', label: 'Kajian', icon: <Tv className="w-5 h-5" /> },
  ];

  return (
    <MotionConfig reducedMotion="user">
    <div className="min-h-screen bg-slate-100 dark:bg-[#090f1d] text-slate-900 dark:text-slate-100 transition-colors">
      <audio ref={adzanAudioRef} preload="none" onEnded={() => setAdzanPlayingLabel(null)} />

      {/* Desktop Left Navigation Rail */}
      <aside className="hidden lg:flex fixed top-0 left-0 bottom-0 w-60 bg-white dark:bg-slate-950 border-r border-slate-200 dark:border-slate-800/80 flex-col p-4 z-30">
        <div className="px-2 py-2 mb-4">
          <div className="text-base font-extrabold tracking-tight text-slate-900 dark:text-white">
            Muslim Companion
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400">Ibadah &amp; Real-Time Tracker</div>
        </div>

        <nav className="flex-1 space-y-1">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-3 active:scale-[0.98] transition-all duration-150 whitespace-nowrap ${
                  active
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2">
          <button
            type="button"
            onClick={() => setPushDrawerOpen(true)}
            className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-900 text-slate-800 dark:text-slate-200 text-xs font-semibold flex items-center justify-between"
          >
            <span className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              Notifikasi Push
            </span>
            {unreadNotifs > 0 && (
              <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                {unreadNotifs}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setFamilyModalOpen(true)}
            className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 hover:border-emerald-500/50 transition-colors flex items-center gap-2.5 text-left"
          >
            <img
              src="/assets/aistudio/file_00000000d7ac8207b61bf6532464a421_e96ed9d6.png"
              alt="Foto Keluarga Fajrul Mubarok"
              className="w-10 h-10 rounded-lg object-cover object-top shrink-0 border border-emerald-500/30"
            />
            <div className="min-w-0">
              <div className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                Pembuat Aplikasi
              </div>
              <div className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                Fajrul Mubarok
              </div>
            </div>
          </button>
        </div>
      </aside>

      {/* Main Content Canvas */}
      <div className="lg:pl-60 pb-24 lg:pb-8">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 pt-3 sm:pt-5 space-y-4">
          {/* Compact Top Bar */}
          <header className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-xs text-slate-500 dark:text-slate-400">Assalamu&apos;alaikum Warahmatullah</div>
              <button
                type="button"
                onClick={() => {
                  setNameDraft(userName);
                  setNameModalOpen(true);
                }}
                className="flex items-center gap-1.5 text-sm sm:text-base font-bold text-slate-900 dark:text-white hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors min-h-[36px]"
              >
                <span className="truncate max-w-[210px] sm:max-w-xs">{userName}</span>
                <Pencil className="w-3.5 h-3.5 opacity-60 shrink-0" />
              </button>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setFamilyModalOpen(true)}
                aria-label="Pembuat Aplikasi & Foto Keluarga"
                title="Pembuat Aplikasi: Fajrul Mubarok"
                className="min-h-[44px] pl-1.5 pr-2.5 py-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center gap-2 hover:border-emerald-500/50 transition-colors"
              >
                <img
                  src="/assets/aistudio/file_00000000d7ac8207b61bf6532464a421_e96ed9d6.png"
                  alt="Keluarga Fajrul Mubarok"
                  className="w-8 h-8 rounded-lg object-cover object-top shrink-0"
                />
                <span className="hidden sm:inline text-xs font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap">
                  Fajrul Mubarok
                </span>
              </button>

              <button
                type="button"
                onClick={() => setPushDrawerOpen(true)}
                aria-label="Notifikasi Push"
                className="relative min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200"
              >
                <Bell className="w-5 h-5" />
                {unreadNotifs > 0 && (
                  <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-emerald-500" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
                aria-label="Ganti Tema"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200"
              >
                {theme === 'dark' ? <Sun className="w-5 h-5 text-amber-400" /> : <Moon className="w-5 h-5" />}
              </button>
            </div>
          </header>

          {/* Hero Clock & Hijri Summary */}
          <section className="rounded-2xl bg-gradient-to-br from-emerald-800 via-teal-800 to-emerald-950 text-white p-4 sm:p-5 border border-emerald-700/40 space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-3xl sm:text-4xl font-extrabold tabular-nums tracking-tight leading-none">
                    {`${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(
                      2,
                      '0'
                    )}:${String(now.getSeconds()).padStart(2, '0')}`}
                  </span>
                  <span className="text-xs font-bold opacity-85">{getTimezoneLabel()}</span>
                </div>
                <div className="text-xs sm:text-sm text-emerald-100 mt-1">
                  {now.toLocaleDateString('id-ID', {
                    weekday: 'long',
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  })}
                </div>
              </div>

              <div className="text-left sm:text-right">
                <div className="text-[11px] text-emerald-200">
                  {afterMaghrib ? 'Sejak Magrib (Malam)' : 'Tanggal Hijriah'}
                </div>
                <div className="text-sm sm:text-base font-extrabold text-amber-200 tabular-nums">
                  {hijriHero.day} {hijriHero.monthName} {hijriHero.year} H
                </div>
                <div className="text-xs text-emerald-100">
                  {DAYS_ID[refPasaranDate.getDay()]} {getPasaran(refPasaranDate)}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-white/15 text-xs">
              <span className="text-emerald-100">{nextMilestone}</span>
              <span className="font-bold text-amber-200 tabular-nums">
                {nextPrayer
                  ? `Mendekati ${nextPrayer.label} ${nextPrayer.timeStr} (${nextPrayer.countdown})`
                  : 'Memuat waktu sholat...'}
              </span>
            </div>
          </section>

          {/* Fasting Reminder Strip */}
          {activeTab === 'sholat' && ((todayFast.length > 0 && !afterMaghrib) || tmrFast.length > 0) && (
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-xs font-semibold text-amber-800 dark:text-amber-300">
              <span>
                {todayFast.length > 0 && !afterMaghrib
                  ? `Hari ini: ${todayFast.map((f) => f.label).join(' & ')}`
                  : `Besok: ${tmrFast.map((f) => f.label).join(' & ')}`}
              </span>
              <button
                type="button"
                onClick={() => setActiveTab('kalender')}
                className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 text-xs font-semibold text-amber-800 dark:text-amber-300"
              >
                Lihat Kalender
              </button>
            </div>
          )}

          {/* Persistent Video Player (Docked on Kajian tab, Mini-Player elsewhere) */}
          <PersistentVideoPlayer
            stream={activeStream}
            isMini={activeTab !== 'kajian'}
            onExpandToKajian={() => setActiveTab('kajian')}
            onClose={() => {
              setActiveStream(null);
              setActiveTvId(null);
            }}
            onSwitchServer={() => {
              const ch = activeStream?.channelObj;
              if (!ch) return;
              const total = ch.hls.length + (ch.ytId ? 1 : 0);
              if (total <= 1) {
                showToast('Hanya tersedia 1 server untuk saluran ini');
                return;
              }
              const nextIdx = ((activeStream.serverIdx ?? 0) + 1) % total;
              handlePlayTvChannel(ch, nextIdx);
            }}
            onFallbackNextServer={(channelId, nextIdx) => {
              const ch = allTvChannels.find((c) => c.id === channelId);
              if (ch) handlePlayTvChannel(ch, nextIdx);
            }}
            onMarkDead={(channelId) => {
              setDeadTvIds((prev) => {
                const next = new Set(prev);
                next.add(channelId);
                localStorage.setItem('deadTvIds', JSON.stringify([...next]));
                return next;
              });
            }}
            onClearDead={(channelId) => {
              setDeadTvIds((prev) => {
                if (!prev.has(channelId)) return prev;
                const next = new Set(prev);
                next.delete(channelId);
                localStorage.setItem('deadTvIds', JSON.stringify([...next]));
                return next;
              });
            }}
          />

          {/* Active Tab Content with Smooth Fade-In Transition */}
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          >
          {activeTab === 'sholat' && (
            <div className="space-y-4">
              <RealtimeWidgetHub
                locationName={locationName}
                regionTimezoneLabel={regionTimezoneLabel}
                hijriText={hijriSummaryText}
                timings={timings}
                nextPrayer={nextPrayer}
                dailyIbadah={dailyIbadah}
                qiblaBearing={qiblaBearing}
                handsFreeDzikirActive={dzikirMotionEnabled || dzikirVolumeEnabled}
                onTogglePrayerDone={handleTogglePrayerDone}
                onOpenPushCenter={() => setPushDrawerOpen(true)}
                onSyncHomeWidget={() => {
                  syncNativeAndroidSchedule({
                    locationName,
                    timezoneLabel: regionTimezoneLabel,
                    hijriText: hijriSummaryText,
                    alarmsEnabled,
                    preAdzanMinutes,
                    timings,
                  });
                  const synced = refreshNativeAndroidWidget();
                  showToast(
                    synced
                      ? 'Widget layar depan Android disinkronkan'
                      : 'Pratinjau widget disinkronkan dengan jadwal terbaru'
                  );
                }}
              />

              <SholatPanel
                locationName={locationName}
                regionTimezoneLabel={regionTimezoneLabel}
                gpsLoading={gpsLoading}
                sourceNote={sourceNote}
                timings={timings}
                nextPrayer={nextPrayer}
                selectedPresetValue={selectedPresetValue}
                alarmsEnabled={alarmsEnabled}
                webSoundMode={webSoundMode}
                adzanFileLabel={adzanFileLabel}
                hasCustomAdzan={hasCustomAdzan}
                adzanPlayingLabel={adzanPlayingLabel}
                onSelectPreset={(v, k, l) => loadPreset(v, k, l)}
                onUseGps={handleUseGps}
                onSelectKemenagCity={(id, name) => loadByKemenagCity(id, name, null, null)}
                onSelectCoords={(lat, lon, name) => loadByCoords(lat, lon, name, true)}
                onToggleAlarms={handleToggleAlarms}
                onChangeSoundMode={(m) => {
                  setWebSoundMode(m);
                  localStorage.setItem('webSoundMode', m);
                }}
                onPickAdzanFile={async (file) => {
                  const prevLabel = adzanFileLabel;
                  setAdzanFileLabel(`Memproses: ${file.name}...`);
                  try {
                    const { buffer, mimeType } = await saveCustomAdzanFile(file);
                    if (customAdzanBlobRef.current) URL.revokeObjectURL(customAdzanBlobRef.current);
                    const blobUrl = URL.createObjectURL(new Blob([buffer], { type: mimeType }));
                    customAdzanBlobRef.current = blobUrl;
                    if (adzanAudioRef.current) {
                      adzanAudioRef.current.src = blobUrl;
                      adzanAudioRef.current.load();
                    }
                    localStorage.setItem('customAdzanFileName', file.name);
                    setAdzanFileLabel(`Tersimpan: ${file.name}`);
                    setHasCustomAdzan(true);
                    showToast(`"${file.name}" tersimpan. Klik Tes Adzan untuk mencoba.`);
                  } catch {
                    setAdzanFileLabel(prevLabel);
                    showToast('Gagal membaca file audio. Pilih file MP3/M4A/WAV dari memori HP.');
                  }
                }}
                onClearAdzanFile={async () => {
                  await clearSavedAdzanFile();
                  if (customAdzanBlobRef.current) {
                    URL.revokeObjectURL(customAdzanBlobRef.current);
                    customAdzanBlobRef.current = null;
                  }
                  localStorage.removeItem('customAdzanDataUrl');
                  localStorage.removeItem('customAdzanFileName');
                  if (adzanAudioRef.current) {
                    adzanAudioRef.current.removeAttribute('src');
                    adzanAudioRef.current.load();
                  }
                  setAdzanFileLabel('Belum dipilih (Nada Lembut)');
                  setHasCustomAdzan(false);
                  showToast('Audio adzan dikembalikan ke nada lembut');
                }}
                onTestSound={async () => {
                  getAudioCtx();
                  const perm = await requestPushPermission();
                  setNotifPerm(perm);
                  if (webSoundMode === 'adzan_file') await playWebAdzan('Tes', true);
                  else if (webSoundMode === 'chime') playGentleChime();
                  await pushAndRecord(
                    'Tes Pengingat Sholat',
                    'Pengingat waktu sholat & push instan aktif.',
                    'system'
                  );
                }}
                onStopAdzan={stopWebAdzan}
                onToast={showToast}
              />
            </div>
          )}

          {activeTab === 'quran' && (
            <QuranPanel
              onBeforePlayAudio={() => {
                stopWebAdzan();
                setActiveStream(null);
                setActiveTvId(null);
              }}
              onAyahBookmarked={() => {
                setDailyIbadah((prev) => {
                  const next = {
                    ...prev,
                    dateKey: formatDateKey(new Date()),
                    quranReadToday: prev.quranReadToday + 1,
                  };
                  saveDailyIbadah(next);
                  return next;
                });
              }}
              onToast={showToast}
              stopSignal={quranStopSignal}
            />
          )}

          {activeTab === 'kalender' && (
            <KalenderPanel
              hijriOffset={hijriOffset}
              onChangeHijriOffset={(v) => {
                setHijriOffset(v);
                localStorage.setItem('hijriOffset', String(v));
              }}
            />
          )}

          {activeTab === 'panduan' && (
            <PanduanPanel
              tasbihCount={tasbihCount}
              tasbihRound={tasbihRound}
              tasbihTotal={tasbihTotal}
              tasbihTarget={tasbihTarget}
              tasbihPhrase={tasbihPhrase}
              vibrateOn={vibrateOn}
              dzikirMotionEnabled={dzikirMotionEnabled}
              dzikirVolumeEnabled={dzikirVolumeEnabled}
              dzikirAudioCue={dzikirAudioCue}
              dzikirSensitivity={dzikirSensitivity}
              lastTriggerLabel={lastTriggerLabel}
              onDzikirIncrement={handleDzikirIncrement}
              onChangeTasbihTarget={(v) => {
                setTasbihTarget(v);
                setTasbihCount(0);
                setTasbihRound(1);
                localStorage.setItem('tasbihTarget', String(v));
                localStorage.setItem('tasbihCount', '0');
                localStorage.setItem('tasbihRound', '1');
              }}
              onChangeTasbihPhrase={(phrase) => {
                setTasbihPhrase(phrase);
                localStorage.setItem('tasbihPhrase', phrase);
              }}
              onResetTasbihRound={() => {
                setTasbihCount(0);
                setTasbihRound(1);
                localStorage.setItem('tasbihCount', '0');
                localStorage.setItem('tasbihRound', '1');
              }}
              onResetTasbihTotal={() => {
                setTasbihCount(0);
                setTasbihRound(1);
                setTasbihTotal(0);
                localStorage.setItem('tasbihCount', '0');
                localStorage.setItem('tasbihRound', '1');
                localStorage.setItem('tasbihTotal', '0');
              }}
              onToggleVibrate={(val) => {
                setVibrateOn(val);
                localStorage.setItem('tasbihVibrate', String(val));
              }}
              onToggleMotionTrigger={handleToggleMotionTrigger}
              onToggleVolumeTrigger={handleToggleVolumeTrigger}
              onToggleAudioCue={(val) => {
                if (val) getAudioCtx();
                setDzikirAudioCue(val);
                localStorage.setItem('dzikirAudioCue', String(val));
              }}
              onChangeSensitivity={(val) => {
                setDzikirSensitivity(val);
                localStorage.setItem('dzikirSensitivity', val);
              }}
              onToast={showToast}
            />
          )}

          {activeTab === 'kiblat' && (
            <KiblatPanel
              locationName={locationName}
              lat={coords.lat}
              lon={coords.lon}
              isApprox={coords.isApprox}
              qiblaBearing={qiblaBearing}
              qiblaDistanceKm={qiblaDistanceKm}
              gpsLoading={gpsLoading}
              onUseGps={handleUseGps}
              onToast={showToast}
            />
          )}

          {activeTab === 'kajian' && (
            <KajianPanel
              activeTvId={activeTvId}
              deadTvIds={deadTvIds}
              onPlayChannel={handlePlayTvChannel}
              onPlayCustomUrl={(title, url) => handlePlayCustomUrl(title, url)}
              onChannelsLoaded={setAllTvChannels}
              onToast={showToast}
            />
          )}
          </motion.div>

          {/* Creator & Family Card */}
          <footer className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 flex flex-col sm:flex-row items-center sm:items-start gap-4">
            <button
              type="button"
              onClick={() => setFamilyModalOpen(true)}
              className="shrink-0 group relative rounded-2xl overflow-hidden border-2 border-emerald-500/30 hover:border-emerald-500 transition-colors"
            >
              <img
                src="/assets/aistudio/file_00000000d7ac8207b61bf6532464a421_e96ed9d6.png"
                alt="Foto Keluarga Fajrul Mubarok"
                className="w-28 h-28 sm:w-24 sm:h-24 object-cover object-top group-hover:scale-105 transition-transform duration-300"
              />
            </button>
            <div className="flex-1 min-w-0 text-center sm:text-left space-y-1.5">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                <Heart className="w-3.5 h-3.5" />
                <span>Pembuat Aplikasi</span>
              </div>
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                Fajrul Mubarok &amp; Keluarga
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Muslim Companion — Pendamping ibadah harian dengan jadwal sholat Kemenag RI, Al-Qur&apos;an
                offline, pelacakan real-time, kompas kiblat, dan kajian langsung.
              </p>
              <div className="pt-1 flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <button
                  type="button"
                  onClick={() => setFamilyModalOpen(true)}
                  className="min-h-[36px] px-3.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-emerald-700 dark:hover:text-emerald-300 transition-colors"
                >
                  Lihat Foto Keluarga
                </button>
                {typeof window !== 'undefined' && window.location.protocol !== 'file:' && !isNativeAndroidApk() && (
                  <>
                    <button
                      type="button"
                      disabled={downloadingHtml}
                      onClick={async () => {
                        setDownloadingHtml(true);
                        try {
                          const res = await fetch('/downloads/muslim-companion.html');
                          if (!res.ok) throw new Error('HTTP ' + res.status);
                          const blob = new Blob([await res.arrayBuffer()], {
                            type: 'text/html;charset=utf-8',
                          });
                          const url = URL.createObjectURL(blob);
                          const a = document.createElement('a');
                          a.href = url;
                          a.download = 'index.html';
                          document.body.appendChild(a);
                          a.click();
                          document.body.removeChild(a);
                          window.setTimeout(() => URL.revokeObjectURL(url), 4000);
                          showToast('File index.html siap disimpan ke perangkat.');
                        } catch {
                          showToast('Gagal mengunduh file HTML. Coba muat ulang halaman.');
                        } finally {
                          setDownloadingHtml(false);
                        }
                      }}
                      className="min-h-[36px] px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-xs font-semibold text-white inline-flex items-center gap-1.5 transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>{downloadingHtml ? 'Menyiapkan...' : 'Unduh index.html'}</span>
                    </button>

                    <button
                      type="button"
                      disabled={downloadingZip}
                      onClick={async () => {
                        setDownloadingZip(true);
                        try {
                          const res = await fetch('/downloads/muslim-companion-github-apk.zip');
                          if (!res.ok) throw new Error('HTTP ' + res.status);
                          const blob = new Blob([await res.arrayBuffer()], {
                            type: 'application/zip',
                          });
                          const url = URL.createObjectURL(blob);
                          const a = document.createElement('a');
                          a.href = url;
                          a.download = 'muslim-companion-github-apk.zip';
                          document.body.appendChild(a);
                          a.click();
                          document.body.removeChild(a);
                          window.setTimeout(() => URL.revokeObjectURL(url), 4000);
                          showToast('Paket GitHub APK (.zip) siap diunggah ke GitHub.');
                        } catch {
                          showToast('Gagal mengunduh paket GitHub APK.');
                        } finally {
                          setDownloadingZip(false);
                        }
                      }}
                      className="min-h-[36px] px-3.5 py-1.5 rounded-xl bg-slate-800 dark:bg-slate-700 hover:bg-slate-700 dark:hover:bg-slate-600 disabled:opacity-60 text-xs font-semibold text-white inline-flex items-center gap-1.5 transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>{downloadingZip ? 'Menyiapkan...' : 'Paket APK GitHub (.zip)'}</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          </footer>
        </div>
      </div>

      {/* Mobile Bottom Navigation Bar (Compact Thumb Zone) */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 px-1.5 py-1.5">
        <div className="grid grid-cols-6 gap-0.5 max-w-xl mx-auto">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`relative min-h-[48px] px-1 py-1 rounded-xl flex flex-col items-center justify-center gap-0.5 active:scale-95 transition-all duration-150 ${
                  active
                    ? 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 font-bold'
                    : 'text-slate-500 dark:text-slate-400 font-medium hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="mobileTabIndicator"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute top-0.5 w-6 h-0.5 rounded-full bg-emerald-600 dark:bg-emerald-400"
                  />
                )}
                {item.icon}
                <span className="text-[10px] leading-tight truncate max-w-full">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Push Notification Center Drawer */}
      <PushNotificationDrawer
        open={pushDrawerOpen}
        onClose={() => setPushDrawerOpen(false)}
        permissionState={notifPerm}
        alarmsEnabled={alarmsEnabled}
        preAdzanMinutes={preAdzanMinutes}
        history={pushHistory}
        onRequestPermission={async () => {
          const p = await requestPushPermission();
          setNotifPerm(p);
          showToast(p === 'granted' ? 'Izin push diaktifkan' : 'Izin notifikasi tidak diberikan');
        }}
        onToggleAlarms={handleToggleAlarms}
        onChangePreAdzan={(mins) => {
          setPreAdzanMinutes(mins);
          localStorage.setItem('preAdzanMinutes', String(mins));
          showToast(mins > 0 ? `Pengingat ${mins} menit sebelum sholat aktif` : 'Pengingat pra-adzan dimatikan');
        }}
        onTriggerInstantPush={handleTriggerInstantPush}
        onMarkAllRead={() => {
          setPushHistory((prev) => {
            const next = prev.map((x) => ({ ...x, read: true }));
            savePushHistory(next);
            return next;
          });
        }}
        onClearHistory={() => {
          setPushHistory([]);
          savePushHistory([]);
        }}
      />

      {/* In-App Edit Name Modal */}
      {nameModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">Ubah Nama Sapaan</h2>
              <button
                type="button"
                onClick={() => setNameModalOpen(false)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="text"
              value={nameDraft}
              onChange={(e) => setNameDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && nameDraft.trim()) {
                  setUserName(nameDraft.trim());
                  localStorage.setItem('userName', nameDraft.trim());
                  setNameModalOpen(false);
                  showToast('Nama sapaan diperbarui');
                }
              }}
              placeholder="Masukkan nama Anda"
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setNameModalOpen(false)}
                className="min-h-[40px] px-4 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  if (nameDraft.trim()) {
                    setUserName(nameDraft.trim());
                    localStorage.setItem('userName', nameDraft.trim());
                    setNameModalOpen(false);
                    showToast('Nama sapaan diperbarui');
                  }
                }}
                className="min-h-[40px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
              >
                Simpan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Family & Creator Modal */}
      {familyModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setFamilyModalOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
              <div>
                <div className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                  Pembuat Aplikasi
                </div>
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  Fajrul Mubarok &amp; Keluarga
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setFamilyModalOpen(false)}
                aria-label="Tutup"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 space-y-3">
              <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 aspect-square bg-slate-100 dark:bg-slate-950">
                <img
                  src="/assets/aistudio/file_00000000d7ac8207b61bf6532464a421_e96ed9d6.png"
                  alt="Foto Keluarga Fajrul Mubarok"
                  className="w-full h-full object-cover object-top"
                />
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed text-center">
                Dibuat dengan sepenuh hati oleh <strong className="text-slate-900 dark:text-slate-100">Fajrul Mubarok</strong>. Semoga menjadi amal jariyah dan sahabat ibadah sehari-hari bagi keluarga serta kaum Muslimin.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      {toastMsg && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-slate-800 text-white border border-emerald-500/60 text-xs font-semibold shadow-xl max-w-[90vw] text-center"
        >
          {toastMsg}
        </div>
      )}
    </div>
    </MotionConfig>
  );
}
