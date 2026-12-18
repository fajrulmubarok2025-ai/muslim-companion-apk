import type {
  ExtraReminderSettings,
  LockscreenWallpaperConfig,
  PrayerSoundOverrides,
  PrayerTimings,
  PushNotificationEntry,
  TasbihSoundStyle,
  WidgetThemeMode,
  WisdomThemeMode,
} from '../types/app';

interface AndroidBridgeApi {
  isAndroidApk?: () => boolean;
  hasNotificationPermission?: () => boolean;
  canScheduleExactAlarms?: () => boolean;
  isIgnoringBatteryOptimizations?: () => boolean;
  openExactAlarmSettings?: () => void;
  openBatteryOptimizationSettings?: () => void;
  openAppNotificationSettings?: () => void;
  requestNotificationPermission?: () => void;
  showNotification?: (title: string, body: string, category: string, tag: string) => void;
  syncPrayerData?: (jsonStr: string) => void;
  syncLockscreenWisdom?: (
    enabled: boolean,
    filter: string,
    intervalHours: number,
    offset: number,
    theme: string
  ) => void;
  refreshWidget?: () => void;
  setVolumeKeyIntercept?: (enabled: boolean) => void;
  setAdzanPickTarget?: (target: 'regular' | 'subuh') => void;
  copyToClipboard?: (text: string) => boolean;
  hasNativeCustomAdzan?: () => boolean;
  getNativeCustomAdzanName?: () => string;
  hasNativeSubuhAdzan?: () => boolean;
  getNativeSubuhAdzanName?: () => string;
  playNativeAdzan?: (label: string) => boolean;
  playNativeAdzanForKey?: (label: string, isSubuh: boolean) => boolean;
  stopNativeAdzan?: () => void;
  clearNativeCustomAdzan?: () => void;
  clearNativeSubuhAdzan?: () => void;
  saveCustomAdzanBase64?: (fileName: string, base64Data: string) => boolean;
  saveSubuhAdzanBase64?: (fileName: string, base64Data: string) => boolean;
  startCompassSensor?: () => boolean;
  stopCompassSensor?: () => void;
  getAppVersionName?: () => string;
  getAppVersionCode?: () => number;
  playNativeMurottalQueue?: (
    queueJson: string,
    startIndex: number,
    juzNum: number,
    speed: number,
    qariCode: string,
    repeatAyah: boolean,
    autoAdvanceSurah: boolean
  ) => boolean;
  controlNativeMurottal?: (command: string) => void;
  updateNativeMurottalOptions?: (speed: number, repeatAyah: boolean, autoAdvanceSurah: boolean) => void;
  openExternalUrl?: (url: string) => boolean;
  syncLockscreenWallpaper?: (configJson: string, customPhotoBase64: string) => boolean;
  applyLockscreenWallpaperNow?: () => boolean;
  clearCustomLockscreenWallpaperPhoto?: () => void;
  consumeWidgetTasbihDelta?: () => number;
  getLastKnownAndroidLocation?: () => string;
  speakText?: (text: string, lang: string) => void;
  stopSpeech?: () => void;
  syncAutoGpsPreference?: (enabled: boolean) => void;
}

declare global {
  interface Window {
    AndroidBridge?: AndroidBridgeApi;
  }
}

let sharedAudioCtx: AudioContext | null = null;
let swRegistration: ServiceWorkerRegistration | null = null;

export function isNativeAndroidApk(): boolean {
  try {
    return (
      typeof window !== 'undefined' &&
      (Boolean(window.AndroidBridge?.isAndroidApk?.()) ||
        window.location.hostname === 'appassets.androidplatform.net')
    );
  } catch {
    return false;
  }
}

export function getAudioCtx(): AudioContext | null {
  const AC =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  if (!sharedAudioCtx) sharedAudioCtx = new AC();
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

export function playGentleChime(volume = 1): void {
  try {
    const ctx = getAudioCtx();
    if (!ctx) return;
    const peak = Math.max(0.02, Math.min(0.22, 0.16 * volume));
    [523.25, 659.25, 783.99].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.001, ctx.currentTime + idx * 0.16);
      gain.gain.exponentialRampToValueAtTime(peak, ctx.currentTime + idx * 0.16 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.16 + 0.5);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + idx * 0.16);
      osc.stop(ctx.currentTime + idx * 0.16 + 0.52);
    });
  } catch {
    // ignore audio block
  }
}

export function playDzikirTick(milestone = false, style: TasbihSoundStyle = 'wood'): void {
  try {
    const ctx = getAudioCtx();
    if (!ctx) return;
    if (milestone) {
      [659.25, 880].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.001, ctx.currentTime + idx * 0.1);
        gain.gain.exponentialRampToValueAtTime(0.14, ctx.currentTime + idx * 0.1 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.1 + 0.28);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + idx * 0.1);
        osc.stop(ctx.currentTime + idx * 0.1 + 0.3);
      });
      return;
    }
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    if (style === 'bell') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1320, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.07);
      gain.gain.setValueAtTime(0.001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.09, ctx.currentTime + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.09);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.095);
    } else if (style === 'soft') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(420, ctx.currentTime + 0.03);
      gain.gain.setValueAtTime(0.001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.06, ctx.currentTime + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.04);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.045);
    } else {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1040, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(620, ctx.currentTime + 0.035);
      gain.gain.setValueAtTime(0.001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.1, ctx.currentTime + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.045);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.05);
    }
  } catch {
    // ignore audio block
  }
}

export async function registerServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof window !== 'undefined' && (window.location.protocol === 'file:' || isNativeAndroidApk())) {
    return null;
  }
  if (!('serviceWorker' in navigator)) return null;
  try {
    swRegistration = await navigator.serviceWorker.register('/sw.js');
    swRegistration.update().catch(() => {});
    return swRegistration;
  } catch {
    return null;
  }
}

export function getNotificationPermissionState(): NotificationPermission | 'unsupported' {
  if (typeof window !== 'undefined' && window.AndroidBridge?.hasNotificationPermission) {
    return window.AndroidBridge.hasNotificationPermission() ? 'granted' : 'default';
  }
  if (!('Notification' in window)) return 'unsupported';
  return Notification.permission;
}

export function getAndroidAlarmDiagnostics(): {
  supported: boolean;
  notifications: boolean;
  exactAlarm: boolean;
  batteryUnrestricted: boolean;
} {
  if (!isNativeAndroidApk() || typeof window === 'undefined') {
    return { supported: false, notifications: true, exactAlarm: true, batteryUnrestricted: true };
  }
  return {
    supported: true,
    notifications: Boolean(window.AndroidBridge?.hasNotificationPermission?.() ?? true),
    exactAlarm: Boolean(window.AndroidBridge?.canScheduleExactAlarms?.() ?? true),
    batteryUnrestricted: Boolean(window.AndroidBridge?.isIgnoringBatteryOptimizations?.() ?? true),
  };
}

export function openAndroidExactAlarmSettings(): void {
  window.AndroidBridge?.openExactAlarmSettings?.();
}

export function openAndroidBatterySettings(): void {
  window.AndroidBridge?.openBatteryOptimizationSettings?.();
}

export function openAndroidNotificationSettings(): void {
  window.AndroidBridge?.openAppNotificationSettings?.();
}

export async function requestPushPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (typeof window !== 'undefined' && window.AndroidBridge?.requestNotificationPermission) {
    if (window.AndroidBridge.hasNotificationPermission?.()) {
      return 'granted';
    }
    return new Promise((resolve) => {
      let done = false;
      const finish = (state: NotificationPermission) => {
        if (done) return;
        done = true;
        window.removeEventListener('androidPermissionResult', onRes as EventListener);
        window.clearTimeout(timer);
        resolve(state);
      };
      const onRes = (e: CustomEvent<string>) => {
        finish(e.detail === 'granted' ? 'granted' : 'denied');
      };
      const timer = window.setTimeout(() => {
        finish(window.AndroidBridge?.hasNotificationPermission?.() ? 'granted' : 'default');
      }, 8000);
      window.addEventListener('androidPermissionResult', onRes as EventListener);
      window.AndroidBridge?.requestNotificationPermission?.();
    });
  }

  if (!('Notification' in window)) return 'unsupported';
  if (Notification.permission === 'granted') return 'granted';
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

export async function dispatchSystemNotification(
  title: string,
  body: string,
  category: PushNotificationEntry['category'] = 'system',
  tag?: string
): Promise<PushNotificationEntry> {
  const entry: PushNotificationEntry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title,
    body,
    category,
    timestamp: Date.now(),
    read: false,
  };

  if (typeof window !== 'undefined' && window.AndroidBridge?.showNotification) {
    try {
      window.AndroidBridge.showNotification(title, body, category, tag || `muslim-companion-${category}`);
      return entry;
    } catch {
      // fall through
    }
  }

  if ('Notification' in window && Notification.permission === 'granted') {
    try {
      const reg = swRegistration || (await navigator.serviceWorker?.getRegistration());
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(title, {
          body,
          tag: tag || `muslim-companion-${category}`,
          renotify: true,
        } as NotificationOptions);
      } else {
        new Notification(title, { body, tag: tag || `muslim-companion-${category}` });
      }
    } catch {
      try {
        new Notification(title, { body });
      } catch {
        // ignore in restricted iframes
      }
    }
  }

  return entry;
}

export function syncNativeAndroidSchedule(payload: {
  locationName: string;
  timezoneLabel: string;
  hijriText: string;
  hijriOffset?: number;
  weatherText?: string;
  lat?: number;
  lon?: number;
  alarmsEnabled: boolean;
  preAdzanMinutes: number;
  webSoundMode?: 'adzan_file' | 'chime' | 'silent';
  adzanVolume?: number;
  widgetTheme?: WidgetThemeMode;
  extraReminders?: ExtraReminderSettings;
  prayerSoundOverrides?: PrayerSoundOverrides;
  timings: PrayerTimings | null;
  monthlyDays?: Record<string, PrayerTimings> | null;
  streakDays?: number;
  weeklyDaysDone?: Array<{ label: string; count: number; isToday: boolean }>;
  dzikirToday?: number;
  tasbihCount?: number;
  tasbihTarget?: number;
  tasbihPhrase?: string;
}): void {
  if (typeof window === 'undefined' || !window.AndroidBridge?.syncPrayerData || !payload.timings) return;
  try {
    window.AndroidBridge.syncPrayerData(JSON.stringify(payload));
  } catch {
    // ignore native bridge error
  }
}

export function refreshNativeAndroidWidget(): boolean {
  if (typeof window !== 'undefined' && window.AndroidBridge?.refreshWidget) {
    try {
      window.AndroidBridge.refreshWidget();
      return true;
    } catch {
      return false;
    }
  }
  return false;
}

export function syncNativeLockscreenWisdom(config: {
  enabled: boolean;
  filter: string;
  intervalHours: number;
  offset: number;
  theme: WisdomThemeMode;
}): boolean {
  if (typeof window !== 'undefined' && window.AndroidBridge?.syncLockscreenWisdom) {
    try {
      window.AndroidBridge.syncLockscreenWisdom(
        config.enabled,
        config.filter,
        config.intervalHours,
        config.offset,
        config.theme
      );
      return true;
    } catch {
      return false;
    }
  }
  return false;
}

export function syncNativeLockscreenWallpaper(
  config: LockscreenWallpaperConfig,
  customPhotoBase64 = ''
): boolean {
  try {
    if (typeof window !== 'undefined' && window.AndroidBridge?.syncLockscreenWallpaper) {
      return Boolean(
        window.AndroidBridge.syncLockscreenWallpaper(JSON.stringify(config), customPhotoBase64)
      );
    }
  } catch {
    // ignore
  }
  return false;
}

export function applyNativeLockscreenWallpaperNow(): boolean {
  try {
    if (typeof window !== 'undefined' && window.AndroidBridge?.applyLockscreenWallpaperNow) {
      return Boolean(window.AndroidBridge.applyLockscreenWallpaperNow());
    }
  } catch {
    // ignore
  }
  return false;
}

export function clearNativeLockscreenWallpaperPhoto(): void {
  try {
    window.AndroidBridge?.clearCustomLockscreenWallpaperPhoto?.();
  } catch {
    // ignore
  }
}

export function consumeNativeWidgetTasbihDelta(): number {
  try {
    if (typeof window !== 'undefined' && window.AndroidBridge?.consumeWidgetTasbihDelta) {
      return Number(window.AndroidBridge.consumeWidgetTasbihDelta()) || 0;
    }
  } catch {
    // ignore
  }
  return 0;
}

export function setNativeVolumeDzikir(enabled: boolean): void {
  if (typeof window !== 'undefined' && window.AndroidBridge?.setVolumeKeyIntercept) {
    try {
      window.AndroidBridge.setVolumeKeyIntercept(enabled);
    } catch {
      // ignore
    }
  }
}

export function setNativeAdzanPickTarget(target: 'regular' | 'subuh'): void {
  try {
    window.AndroidBridge?.setAdzanPickTarget?.(target);
  } catch {
    // ignore
  }
}

export async function copyTextSafe(text: string): Promise<boolean> {
  if (typeof window !== 'undefined' && window.AndroidBridge?.copyToClipboard) {
    try {
      if (window.AndroidBridge.copyToClipboard(text)) return true;
    } catch {
      // fall through
    }
  }
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fall through
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export function hasNativeAdzanAudio(): boolean {
  try {
    return Boolean(typeof window !== 'undefined' && window.AndroidBridge?.hasNativeCustomAdzan?.());
  } catch {
    return false;
  }
}

export function getNativeAdzanAudioName(): string {
  try {
    return (typeof window !== 'undefined' && window.AndroidBridge?.getNativeCustomAdzanName?.()) || '';
  } catch {
    return '';
  }
}

export function hasNativeSubuhAdzanAudio(): boolean {
  try {
    return Boolean(typeof window !== 'undefined' && window.AndroidBridge?.hasNativeSubuhAdzan?.());
  } catch {
    return false;
  }
}

export function getNativeSubuhAdzanName(): string {
  try {
    return (typeof window !== 'undefined' && window.AndroidBridge?.getNativeSubuhAdzanName?.()) || '';
  } catch {
    return '';
  }
}

export function playNativeAdzanAudio(label: string, isSubuh = false): boolean {
  try {
    if (typeof window === 'undefined') return false;
    if (window.AndroidBridge?.playNativeAdzanForKey) {
      return Boolean(window.AndroidBridge.playNativeAdzanForKey(label, isSubuh));
    }
    return Boolean(window.AndroidBridge?.playNativeAdzan?.(label));
  } catch {
    return false;
  }
}

export function stopNativeAdzanAudio(): void {
  try {
    if (typeof window !== 'undefined') window.AndroidBridge?.stopNativeAdzan?.();
  } catch {
    // ignore
  }
}

export function clearNativeAdzanAudio(): void {
  try {
    if (typeof window !== 'undefined') window.AndroidBridge?.clearNativeCustomAdzan?.();
  } catch {
    // ignore
  }
}

export function clearNativeSubuhAdzanAudio(): void {
  try {
    if (typeof window !== 'undefined') window.AndroidBridge?.clearNativeSubuhAdzan?.();
  } catch {
    // ignore
  }
}

export function saveNativeAdzanBase64(fileName: string, dataUrlOrBase64: string): boolean {
  try {
    return Boolean(
      typeof window !== 'undefined' &&
        window.AndroidBridge?.saveCustomAdzanBase64?.(fileName, dataUrlOrBase64)
    );
  } catch {
    return false;
  }
}

export function saveNativeSubuhAdzanBase64(fileName: string, dataUrlOrBase64: string): boolean {
  try {
    return Boolean(
      typeof window !== 'undefined' &&
        window.AndroidBridge?.saveSubuhAdzanBase64?.(fileName, dataUrlOrBase64)
    );
  } catch {
    return false;
  }
}

export function startNativeCompassSensor(): boolean {
  try {
    return Boolean(typeof window !== 'undefined' && window.AndroidBridge?.startCompassSensor?.());
  } catch {
    return false;
  }
}

export function stopNativeCompassSensor(): void {
  try {
    if (typeof window !== 'undefined') window.AndroidBridge?.stopCompassSensor?.();
  } catch {
    // ignore
  }
}

export function getNativeAppVersionInfo(): { versionName: string; versionCode: number } {
  try {
    if (typeof window !== 'undefined' && window.AndroidBridge?.getAppVersionName) {
      return {
        versionName: window.AndroidBridge.getAppVersionName() || '1.3.0',
        versionCode: window.AndroidBridge.getAppVersionCode?.() ?? 4,
      };
    }
  } catch {
    // ignore
  }
  return { versionName: '1.3.0', versionCode: 4 };
}

export interface NativeMurottalTrackItem {
  url: string;
  surahNum: number;
  surahName: string;
  totalAyat: number;
  ayatNum: number;
}

export interface NativeMurottalStatePayload {
  status: 'loading' | 'playing' | 'paused' | 'stopped' | 'error';
  surahNum: number;
  surahName: string;
  ayatNum: number;
  totalAyat: number;
  juzNum: number;
  completedJuzNum: number;
}

export function playNativeMurottalQueue(
  tracks: NativeMurottalTrackItem[],
  startIndex: number,
  opts: {
    juzNum: number | null;
    speed: number;
    qariCode: string;
    repeatAyah: boolean;
    autoAdvanceSurah: boolean;
  }
): boolean {
  try {
    if (typeof window === 'undefined' || !window.AndroidBridge?.playNativeMurottalQueue) return false;
    return Boolean(
      window.AndroidBridge.playNativeMurottalQueue(
        JSON.stringify(tracks),
        startIndex,
        opts.juzNum ?? 0,
        opts.speed,
        opts.qariCode,
        opts.repeatAyah,
        opts.autoAdvanceSurah
      )
    );
  } catch {
    return false;
  }
}

export function controlNativeMurottal(command: 'pause' | 'resume' | 'toggle' | 'next' | 'prev' | 'stop'): void {
  try {
    if (typeof window !== 'undefined') window.AndroidBridge?.controlNativeMurottal?.(command);
  } catch {
    // ignore
  }
}

export function updateNativeMurottalOptions(speed: number, repeatAyah: boolean, autoAdvanceSurah: boolean): void {
  try {
    if (typeof window !== 'undefined') {
      window.AndroidBridge?.updateNativeMurottalOptions?.(speed, repeatAyah, autoAdvanceSurah);
    }
  } catch {
    // ignore
  }
}

export function openExternalUrlSafe(url: string): boolean {
  try {
    if (typeof window === 'undefined') return false;
    if (window.AndroidBridge?.openExternalUrl) {
      return Boolean(window.AndroidBridge.openExternalUrl(url));
    }
    const a = document.createElement('a');
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return true;
  } catch {
    return false;
  }
}

export interface NativeAndroidLocation {
  lat: number;
  lon: number;
  accuracy: number;
  timestamp: number;
}

export function getNativeLastKnownLocation(): NativeAndroidLocation | null {
  try {
    if (typeof window === 'undefined' || !window.AndroidBridge?.getLastKnownAndroidLocation) {
      return null;
    }
    const raw = window.AndroidBridge.getLastKnownAndroidLocation();
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<NativeAndroidLocation> & { time?: number };
    const ts =
      typeof parsed.timestamp === 'number'
        ? parsed.timestamp
        : typeof parsed.time === 'number'
          ? parsed.time
          : Date.now();
    if (
      typeof parsed.lat === 'number' &&
      Number.isFinite(parsed.lat) &&
      typeof parsed.lon === 'number' &&
      Number.isFinite(parsed.lon)
    ) {
      return {
        lat: parsed.lat,
        lon: parsed.lon,
        accuracy: typeof parsed.accuracy === 'number' ? parsed.accuracy : 100,
        timestamp: ts,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function speakArabicOrIndo(text: string, lang: 'ar-SA' | 'id-ID' = 'id-ID'): boolean {
  const clean = text.trim();
  if (!clean || typeof window === 'undefined') return false;
  try {
    if (window.AndroidBridge?.speakText) {
      window.AndroidBridge.speakText(clean, lang);
      return true;
    }
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(clean);
      utter.lang = lang;
      utter.rate = lang === 'ar-SA' ? 0.88 : 0.96;
      const voices = window.speechSynthesis.getVoices();
      const langPrefix = lang.slice(0, 2).toLowerCase();
      const matched = voices.find((v) => v.lang.toLowerCase().startsWith(langPrefix));
      if (matched) utter.voice = matched;
      window.speechSynthesis.speak(utter);
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export function stopSpeechSafe(): void {
  try {
    if (typeof window === 'undefined') return;
    window.AndroidBridge?.stopSpeech?.();
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  } catch {
    // ignore
  }
}

export function syncNativeAutoGpsPreference(enabled: boolean): void {
  try {
    if (typeof window !== 'undefined') {
      window.AndroidBridge?.syncAutoGpsPreference?.(enabled);
    }
  } catch {
    // ignore
  }
}


