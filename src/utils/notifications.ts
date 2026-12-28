import type {
  ExtraReminderSettings,
  FamilyCityConfig,
  IqamahOffsets,
  LockscreenWallpaperConfig,
  LockscreenWallpaperStatus,
  PrayerSoundOverrides,
  PrayerTimings,
  PushNotificationEntry,
  RegionalLanguage,
  TasbihSoundStyle,
  WajibPrayerKey,
  WidgetFontScale,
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
  syncLockscreenWisdomExtended?: (
    enabled: boolean,
    filter: string,
    intervalHours: number,
    offset: number,
    theme: string,
    quietEnabled: boolean,
    quietStartHour: number,
    quietEndHour: number,
    interactiveActions: boolean
  ) => void;
  setSmartwatchCompactMode?: (enabled: boolean) => void;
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
  openLiveWallpaperPicker?: () => boolean;
  getLockscreenWallpaperStatus?: () => string;
  testLockscreenWallpaperRestore?: () => string;
  clearCustomLockscreenWallpaperPhoto?: () => void;
  syncLockscreenSlideshowPhotos?: (photosJson: string) => boolean;
  clearLockscreenSlideshowPhotos?: () => void;
  pinAppWidget?: (preset: string) => boolean;
  consumeWidgetTasbihDelta?: () => number;
  consumeWidgetPrayerDoneKeys?: () => string;
  getLastKnownAndroidLocation?: () => string;
  speakText?: (text: string, lang: string) => boolean;
  speakTextWithId?: (text: string, lang: string, utteranceId: string) => boolean;
  speakTextStyled?: (
    text: string,
    lang: string,
    utteranceId: string,
    rate: number,
    pitch: number,
    preferMale: boolean
  ) => boolean;
  stopSpeech?: () => void;
  syncAutoGpsPreference?: (enabled: boolean) => void;
  hasBackgroundLocationPermission?: () => boolean;
  requestBackgroundLocationPermission?: () => void;
  getBgLocationDiagnosticsJson?: () => string;
  triggerBackgroundLocationSyncNow?: () => boolean;
  openAppLocationSettings?: () => void;
  saveNativeMurottalAudio?: (qari: string, surahNum: number, ayatNum: number, base64Data: string) => boolean;
  hasNativeMurottalAudio?: (qari: string, surahNum: number, ayatNum: number) => boolean;
  hasNotificationPolicyAccess?: () => boolean;
  openNotificationPolicySettings?: () => void;
  requestFreshAndroidLocation?: () => boolean;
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
  dndPolicyGranted: boolean;
} {
  if (!isNativeAndroidApk() || typeof window === 'undefined') {
    return {
      supported: false,
      notifications: true,
      exactAlarm: true,
      batteryUnrestricted: true,
      dndPolicyGranted: true,
    };
  }
  return {
    supported: true,
    notifications: Boolean(window.AndroidBridge?.hasNotificationPermission?.() ?? true),
    exactAlarm: Boolean(window.AndroidBridge?.canScheduleExactAlarms?.() ?? true),
    batteryUnrestricted: Boolean(window.AndroidBridge?.isIgnoringBatteryOptimizations?.() ?? true),
    dndPolicyGranted: Boolean(window.AndroidBridge?.hasNotificationPolicyAccess?.() ?? false),
  };
}

export function openAndroidDndPolicySettings(): void {
  window.AndroidBridge?.openNotificationPolicySettings?.();
}

export async function cacheNativeMurottalAudioBlob(
  qari: string,
  surahNum: number,
  ayatNum: number,
  blob: Blob
): Promise<void> {
  if (!isNativeAndroidApk() || typeof window === 'undefined') return;
  const saveFn = window.AndroidBridge?.saveNativeMurottalAudio;
  if (!saveFn) return;
  try {
    const base64 = await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(typeof reader.result === 'string' ? reader.result : '');
      reader.onerror = () => resolve('');
      reader.readAsDataURL(blob);
    });
    if (base64) {
      saveFn(qari, surahNum, ayatNum, base64);
    }
  } catch {
    // ignore native cache write errors
  }
}

export function hasNativeMurottalOffline(qari: string, surahNum: number, ayatNum: number): boolean {
  if (!isNativeAndroidApk() || typeof window === 'undefined') return false;
  return Boolean(window.AndroidBridge?.hasNativeMurottalAudio?.(qari, surahNum, ayatNum) ?? false);
}

export function triggerNativeFreshLocation(): boolean {
  if (!isNativeAndroidApk() || typeof window === 'undefined') return false;
  return Boolean(window.AndroidBridge?.requestFreshAndroidLocation?.() ?? false);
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
  widgetOpacity?: number;
  widgetFontScale?: WidgetFontScale;
  widgetShowWeather?: boolean;
  widgetShowPasaran?: boolean;
  widgetHighContrast?: boolean;
  regionalLanguage?: RegionalLanguage;
  familyCity?: FamilyCityConfig | null;
  familyCities?: FamilyCityConfig[];
  iqamahOffsets?: IqamahOffsets;
  prayersDoneToday?: Record<WajibPrayerKey, boolean>;
  qiblaBearing?: number;
  qiblaDistanceKm?: number;
  isSafar?: boolean;
  lastSurahNum?: number;
  lastSurahName?: string;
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
  quietHoursEnabled?: boolean;
  quietStartHour?: number;
  quietEndHour?: number;
  interactiveActions?: boolean;
  smartwatchCompact?: boolean;
}): boolean {
  try {
    if (typeof window !== 'undefined' && window.AndroidBridge?.setSmartwatchCompactMode) {
      window.AndroidBridge.setSmartwatchCompactMode(Boolean(config.smartwatchCompact));
    }
    if (typeof window !== 'undefined' && window.AndroidBridge?.syncLockscreenWisdomExtended) {
      window.AndroidBridge.syncLockscreenWisdomExtended(
        config.enabled,
        config.filter,
        config.intervalHours,
        config.offset,
        config.theme,
        Boolean(config.quietHoursEnabled),
        typeof config.quietStartHour === 'number' ? config.quietStartHour : 22,
        typeof config.quietEndHour === 'number' ? config.quietEndHour : 4,
        config.interactiveActions !== false
      );
      return true;
    }
    if (typeof window !== 'undefined' && window.AndroidBridge?.syncLockscreenWisdom) {
      window.AndroidBridge.syncLockscreenWisdom(
        config.enabled,
        config.filter,
        config.intervalHours,
        config.offset,
        config.theme
      );
      return true;
    }
  } catch {
    return false;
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

export function openNativeLiveWallpaperPicker(): boolean {
  try {
    if (typeof window !== 'undefined' && window.AndroidBridge?.openLiveWallpaperPicker) {
      return Boolean(window.AndroidBridge.openLiveWallpaperPicker());
    }
  } catch {
    // ignore
  }
  return false;
}

export function getNativeLockscreenWallpaperStatus(): LockscreenWallpaperStatus | null {
  try {
    const raw = window.AndroidBridge?.getLockscreenWallpaperStatus?.();
    if (!raw) return null;
    const p = JSON.parse(raw) as Partial<LockscreenWallpaperStatus>;
    return {
      enabled: Boolean(p.enabled),
      applyTarget: p.applyTarget === 'both' ? 'both' : 'lock',
      autoRestore: p.autoRestore !== false,
      status:
        p.status === 'applied' ||
        p.status === 'restored' ||
        p.status === 'blocked' ||
        p.status === 'error'
          ? p.status
          : 'idle',
      error: typeof p.error === 'string' ? p.error : '',
      appliedAt: typeof p.appliedAt === 'number' ? p.appliedAt : 0,
      restoreCount: typeof p.restoreCount === 'number' ? p.restoreCount : 0,
      lastLockId: typeof p.lastLockId === 'number' ? p.lastLockId : -1,
      hasRenderedBackup: Boolean(p.hasRenderedBackup),
      lastRestoreTestAt: typeof p.lastRestoreTestAt === 'number' ? p.lastRestoreTestAt : 0,
      lastRestoreTestOk: Boolean(p.lastRestoreTestOk),
      lastRestoreTestDetail: typeof p.lastRestoreTestDetail === 'string' ? p.lastRestoreTestDetail : '',
    };
  } catch {
    return null;
  }
}

export function testNativeLockscreenWallpaperRestore(): LockscreenWallpaperStatus | null {
  try {
    const raw = window.AndroidBridge?.testLockscreenWallpaperRestore?.();
    if (!raw) return null;
    const p = JSON.parse(raw) as Partial<LockscreenWallpaperStatus>;
    return {
      enabled: Boolean(p.enabled),
      applyTarget: p.applyTarget === 'both' ? 'both' : 'lock',
      autoRestore: p.autoRestore !== false,
      status:
        p.status === 'applied' ||
        p.status === 'restored' ||
        p.status === 'blocked' ||
        p.status === 'error'
          ? p.status
          : 'idle',
      error: typeof p.error === 'string' ? p.error : '',
      appliedAt: typeof p.appliedAt === 'number' ? p.appliedAt : 0,
      restoreCount: typeof p.restoreCount === 'number' ? p.restoreCount : 0,
      lastLockId: typeof p.lastLockId === 'number' ? p.lastLockId : -1,
      hasRenderedBackup: Boolean(p.hasRenderedBackup),
      lastRestoreTestAt: typeof p.lastRestoreTestAt === 'number' ? p.lastRestoreTestAt : 0,
      lastRestoreTestOk: Boolean(p.lastRestoreTestOk),
      lastRestoreTestDetail: typeof p.lastRestoreTestDetail === 'string' ? p.lastRestoreTestDetail : '',
    };
  } catch {
    return null;
  }
}

export function clearNativeLockscreenWallpaperPhoto(): void {
  try {
    window.AndroidBridge?.clearCustomLockscreenWallpaperPhoto?.();
  } catch {
    // ignore
  }
}

export function syncNativeLockscreenSlideshowPhotos(photos: string[]): boolean {
  try {
    if (typeof window !== 'undefined' && window.AndroidBridge?.syncLockscreenSlideshowPhotos) {
      return Boolean(window.AndroidBridge.syncLockscreenSlideshowPhotos(JSON.stringify(photos.slice(0, 5))));
    }
  } catch {
    // ignore
  }
  return false;
}

export function clearNativeLockscreenSlideshowPhotos(): void {
  try {
    window.AndroidBridge?.clearLockscreenSlideshowPhotos?.();
  } catch {
    // ignore
  }
}

export function pinNativeAndroidWidget(preset: string): boolean {
  try {
    if (typeof window !== 'undefined' && window.AndroidBridge?.pinAppWidget) {
      return Boolean(window.AndroidBridge.pinAppWidget(preset));
    }
  } catch {
    // ignore
  }
  return false;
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

export function consumeNativeWidgetPrayerDoneKeys(): WajibPrayerKey[] {
  try {
    if (typeof window !== 'undefined' && window.AndroidBridge?.consumeWidgetPrayerDoneKeys) {
      const raw = window.AndroidBridge.consumeWidgetPrayerDoneKeys();
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      const valid = new Set<WajibPrayerKey>(['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha']);
      return parsed.filter((k): k is WajibPrayerKey => typeof k === 'string' && valid.has(k as WajibPrayerKey));
    }
  } catch {
    // ignore
  }
  return [];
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

const INDO_MALE_VOICE_TOKENS = [
  'male',
  'pria',
  'laki',
  'ardi',
  'ardhi',
  'andika',
  'budi',
  'smtm',
  'm00',
  'x-idd',
  'x-ide',
];

const INDO_FEMALE_VOICE_TOKENS = [
  'female',
  'wanita',
  'perempuan',
  'gadis',
  'damayanti',
  'smtf',
  'f00',
  'x-idc',
  'x-idf',
];

function pickBrowserVoice(
  voices: SpeechSynthesisVoice[],
  lang: 'id-ID' | 'ar-SA',
  preferMale: boolean
): { voice?: SpeechSynthesisVoice; explicitMale: boolean } {
  const prefix = lang.slice(0, 2).toLowerCase();
  const candidates = voices.filter((v) => {
    const l = v.lang.toLowerCase();
    return prefix === 'id' ? l.startsWith('id') || l.startsWith('in') : l.startsWith(prefix);
  });
  if (candidates.length === 0) return { voice: undefined, explicitMale: false };

  const isMale = (v: SpeechSynthesisVoice) => {
    const n = v.name.toLowerCase();
    return INDO_MALE_VOICE_TOKENS.some((t) => n.includes(t)) && !INDO_FEMALE_VOICE_TOKENS.some((t) => n.includes(t));
  };
  const isFemale = (v: SpeechSynthesisVoice) => {
    const n = v.name.toLowerCase();
    return INDO_FEMALE_VOICE_TOKENS.some((t) => n.includes(t));
  };

  if (preferMale) {
    const exactMale = candidates.find(isMale);
    if (exactMale) return { voice: exactMale, explicitMale: true };
    const neutral = candidates.find((v) => !isFemale(v));
    if (neutral) return { voice: neutral, explicitMale: false };
  }
  const first = candidates[0];
  return { voice: first, explicitMale: isMale(first) };
}

function ensureBrowserVoicesReady(): Promise<SpeechSynthesisVoice[]> {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return Promise.resolve([]);
  const existing = window.speechSynthesis.getVoices();
  if (existing.length > 0) return Promise.resolve(existing);
  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      window.speechSynthesis.removeEventListener?.('voiceschanged', onVoices);
      window.clearTimeout(timer);
      resolve(window.speechSynthesis.getVoices());
    };
    const onVoices = () => finish();
    const timer = window.setTimeout(finish, 350);
    window.speechSynthesis.addEventListener?.('voiceschanged', onVoices);
  });
}

function normalizeIndonesianSpeechText(raw: string): string {
  return raw
    .replace(/\[\s*\d+\s*\]/g, '')
    .replace(/\bSwt\.?(?=\s|$|[.,;:])/gi, 'Subhanahu wa Taala')
    .replace(/\bSaw\.?(?=\s|$|[.,;:])/gi, 'shallallahu alaihi wasallam')
    .replace(/\bQS\.\s*/gi, 'Surat ')
    .replace(/\ba\.s\./gi, 'alaihissalam')
    .replace(/\br\.a\./gi, 'radhiyallahu anhu')
    .replace(/\)\s*-\s*/g, '')
    .replace(/\(/g, ', ')
    .replace(/\)/g, ', ')
    .replace(/[—–]/g, ', ')
    .replace(/\s+-\s+/g, ', ')
    .replace(/\.{2,}/g, '.')
    .replace(/,\s*,+/g, ', ')
    .replace(/,\s*([.;:!?])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

interface SpeechClause {
  text: string;
  pauseAfterMs: number;
  pitchOffset: number;
  rateFactor: number;
}

function splitIndonesianSpeechClauses(rawText: string): SpeechClause[] {
  const normalized = normalizeIndonesianSpeechText(rawText);
  if (!normalized) return [];

  const rawMatches = normalized.match(/[^.!?;:,]+(?:[.,!?;:](?!\d)|$)/g) || [normalized];
  const clauses: SpeechClause[] = [];

  const pushWithBreathSplit = (segRaw: string) => {
    const trimmed = segRaw.replace(/^[\s,;:.!?-]+/, '').trim();
    if (!trimmed) return;

    const punctMatch = trimmed.match(/([.!?;:,])$/);
    const punct = punctMatch ? punctMatch[1] : '';

    if (trimmed.length > 115) {
      const conjunctions = [' dan ', ' yang ', ' serta ', ' karena ', ' agar ', ' supaya ', ' melainkan ', ' tetapi '];
      const mid = Math.floor(trimmed.length / 2);
      let bestIdx = -1;
      let bestDist = Infinity;
      for (const conj of conjunctions) {
        let pos = trimmed.indexOf(conj, 24);
        while (pos !== -1 && pos < trimmed.length - 20) {
          const dist = Math.abs(pos - mid);
          if (dist < bestDist) {
            bestDist = dist;
            bestIdx = pos;
          }
          pos = trimmed.indexOf(conj, pos + conj.length);
        }
      }
      if (bestIdx > 20) {
        const part1 = trimmed.slice(0, bestIdx).trim();
        const part2 = trimmed.slice(bestIdx).trim();
        if (part1) {
          clauses.push({ text: `${part1},`, pauseAfterMs: 160, pitchOffset: 0.01, rateFactor: 1.0 });
        }
        if (part2) {
          pushWithBreathSplit(part2);
        }
        return;
      }
    }

    let pauseAfterMs = 300;
    let pitchOffset = 0;
    let rateFactor = 0.98;
    if (punct === '?') {
      pauseAfterMs = 470;
      pitchOffset = 0.05;
      rateFactor = 0.97;
    } else if (punct === '!') {
      pauseAfterMs = 440;
      pitchOffset = 0.02;
      rateFactor = 0.98;
    } else if (punct === '.') {
      pauseAfterMs = 460;
      pitchOffset = -0.03;
      rateFactor = 0.95;
    } else if (punct === ';' || punct === ':') {
      pauseAfterMs = 310;
      pitchOffset = -0.01;
      rateFactor = 0.97;
    } else if (punct === ',') {
      pauseAfterMs = 215;
      pitchOffset = 0.01;
      rateFactor = 1.0;
    }

    clauses.push({ text: trimmed, pauseAfterMs, pitchOffset, rateFactor });
  };

  for (const part of rawMatches) {
    pushWithBreathSplit(part);
  }
  return clauses;
}

function waitCancelable(ms: number, isCancelled?: () => boolean): Promise<void> {
  if (ms <= 0 || isCancelled?.()) return Promise.resolve();
  return new Promise((resolve) => {
    const start = Date.now();
    const tick = window.setInterval(() => {
      if (isCancelled?.() || Date.now() - start >= ms) {
        window.clearInterval(tick);
        resolve();
      }
    }, 45);
  });
}

function speakSingleClauseNative(
  clauseText: string,
  lang: 'id-ID' | 'ar-SA',
  rate: number,
  pitch: number,
  preferMale: boolean,
  isCancelled?: () => boolean
): Promise<void> {
  const maxWaitMs = Math.min(20000, Math.max(3000, clauseText.length * 140));
  return new Promise((resolve) => {
    const uid = `qarti_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    let settled = false;
    const done = () => {
      if (settled) return;
      settled = true;
      window.removeEventListener('nativeTtsFinished', onTtsDone as EventListener);
      window.clearTimeout(timer);
      window.clearInterval(pollCancel);
      resolve();
    };
    const onTtsDone = (e: CustomEvent<{ id?: string }>) => {
      if (e.detail?.id === uid) done();
    };
    const timer = window.setTimeout(done, maxWaitMs);
    const pollCancel = window.setInterval(() => {
      if (isCancelled?.()) {
        window.AndroidBridge?.stopSpeech?.();
        done();
      }
    }, 100);
    window.addEventListener('nativeTtsFinished', onTtsDone as EventListener);
    const ok = window.AndroidBridge?.speakTextStyled
      ? window.AndroidBridge.speakTextStyled(clauseText, lang, uid, rate, pitch, preferMale)
      : window.AndroidBridge?.speakTextWithId?.(clauseText, lang, uid);
    if (!ok) done();
  });
}

function speakSingleClauseBrowser(
  clauseText: string,
  lang: 'id-ID' | 'ar-SA',
  rate: number,
  pitch: number,
  voice: SpeechSynthesisVoice | undefined,
  isCancelled?: () => boolean
): Promise<void> {
  const maxWaitMs = Math.min(20000, Math.max(3000, clauseText.length * 140));
  return new Promise((resolve) => {
    let settled = false;
    const done = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      window.clearInterval(pollCancel);
      resolve();
    };
    const timer = window.setTimeout(() => {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
      done();
    }, maxWaitMs);
    const pollCancel = window.setInterval(() => {
      if (isCancelled?.()) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // ignore
        }
        done();
      }
    }, 100);

    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(clauseText);
      utter.lang = lang;
      utter.rate = Math.max(0.7, Math.min(1.25, rate));
      utter.pitch = Math.max(0.7, Math.min(1.25, pitch));
      if (voice) utter.voice = voice;
      utter.onend = done;
      utter.onerror = done;
      window.speechSynthesis.speak(utter);
    } catch {
      done();
    }
  });
}

export function speakArabicOrIndo(text: string, lang: 'ar-SA' | 'id-ID' = 'id-ID'): boolean {
  const clean = lang === 'id-ID' ? normalizeIndonesianSpeechText(text) : text.trim();
  if (!clean || typeof window === 'undefined') return false;
  try {
    if (window.AndroidBridge?.speakTextStyled) {
      window.AndroidBridge.speakTextStyled(clean, lang, 'mc_tts', lang === 'ar-SA' ? 0.85 : 0.88, 1.0, true);
      return true;
    }
    if (window.AndroidBridge?.speakText) {
      window.AndroidBridge.speakText(clean, lang);
      return true;
    }
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(clean);
      utter.lang = lang;
      utter.rate = lang === 'ar-SA' ? 0.85 : 0.88;
      const voices = window.speechSynthesis.getVoices();
      const picked = pickBrowserVoice(voices, lang, true);
      if (picked.voice) utter.voice = picked.voice;
      utter.pitch = picked.explicitMale ? 0.95 : 0.81;
      window.speechSynthesis.speak(utter);
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export async function speakTranslationAsync(
  text: string,
  lang: 'id-ID' | 'ar-SA' = 'id-ID',
  isCancelled?: () => boolean,
  rate = 0.87,
  preferMale = true
): Promise<void> {
  if (!text.trim() || typeof window === 'undefined' || isCancelled?.()) {
    return;
  }

  const clauses =
    lang === 'id-ID'
      ? splitIndonesianSpeechClauses(text)
      : [{ text: text.trim(), pauseAfterMs: 320, pitchOffset: 0, rateFactor: 1 }];
  if (clauses.length === 0) return;

  const baseRate = Math.max(0.75, Math.min(1.15, rate));
  const useNative = Boolean(window.AndroidBridge?.speakTextStyled || window.AndroidBridge?.speakTextWithId);
  let browserVoice: SpeechSynthesisVoice | undefined;
  let browserBasePitch = preferMale ? 0.81 : 1.0;

  if (!useNative && 'speechSynthesis' in window) {
    const voices = await ensureBrowserVoicesReady();
    if (isCancelled?.()) return;
    const picked = pickBrowserVoice(voices, lang, preferMale);
    browserVoice = picked.voice;
    browserBasePitch = preferMale ? (picked.explicitMale ? 0.95 : 0.81) : 1.0;
  } else if (!useNative) {
    return;
  }

  for (let i = 0; i < clauses.length; i++) {
    if (isCancelled?.()) return;
    const c = clauses[i];
    const isLast = i === clauses.length - 1;
    const clauseRate = Math.max(0.72, Math.min(1.2, baseRate * c.rateFactor));
    const finalPitchShift = isLast && c.pitchOffset === 0 ? -0.02 : c.pitchOffset;

    if (useNative) {
      await speakSingleClauseNative(
        c.text,
        lang,
        clauseRate,
        Math.max(0.75, Math.min(1.2, 1.0 + finalPitchShift)),
        preferMale,
        isCancelled
      );
    } else {
      await speakSingleClauseBrowser(
        c.text,
        lang,
        clauseRate,
        Math.max(0.7, Math.min(1.25, browserBasePitch + finalPitchShift)),
        browserVoice,
        isCancelled
      );
    }

    if (isCancelled?.()) return;
    const pauseMs = isLast ? Math.min(320, c.pauseAfterMs) : c.pauseAfterMs;
    await waitCancelable(pauseMs, isCancelled);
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

export function hasNativeBackgroundLocationPermission(): boolean {
  try {
    if (typeof window !== 'undefined' && window.AndroidBridge?.hasBackgroundLocationPermission) {
      return Boolean(window.AndroidBridge.hasBackgroundLocationPermission());
    }
  } catch {
    // ignore
  }
  return false;
}

export interface BgLocationDiagnostics {
  hasFg: boolean;
  hasBg: boolean;
  deviceGpsOn: boolean;
  ignoringBattery: boolean;
  status: string;
  detail: string;
  source: string;
  lastSyncAt: number;
  storedLocation: string;
}

export function requestNativeBackgroundLocationPermission(): void {
  try {
    if (typeof window !== 'undefined' && window.AndroidBridge?.requestBackgroundLocationPermission) {
      window.AndroidBridge.requestBackgroundLocationPermission();
      return;
    }
    window.AndroidBridge?.openAppLocationSettings?.();
  } catch {
    // ignore
  }
}

export function getNativeBgLocationDiagnostics(): BgLocationDiagnostics | null {
  try {
    if (typeof window === 'undefined' || !window.AndroidBridge?.getBgLocationDiagnosticsJson) {
      return null;
    }
    const raw = window.AndroidBridge.getBgLocationDiagnosticsJson();
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<BgLocationDiagnostics>;
    return {
      hasFg: Boolean(parsed.hasFg),
      hasBg: Boolean(parsed.hasBg),
      deviceGpsOn: Boolean(parsed.deviceGpsOn),
      ignoringBattery: Boolean(parsed.ignoringBattery),
      status: typeof parsed.status === 'string' ? parsed.status : 'idle',
      detail: typeof parsed.detail === 'string' ? parsed.detail : '',
      source: typeof parsed.source === 'string' ? parsed.source : '',
      lastSyncAt: typeof parsed.lastSyncAt === 'number' ? parsed.lastSyncAt : 0,
      storedLocation: typeof parsed.storedLocation === 'string' ? parsed.storedLocation : '',
    };
  } catch {
    return null;
  }
}

export function triggerNativeBgLocationSyncNow(): boolean {
  try {
    return Boolean(window.AndroidBridge?.triggerBackgroundLocationSyncNow?.());
  } catch {
    return false;
  }
}

export function openNativeLocationSettings(): void {
  try {
    window.AndroidBridge?.openAppLocationSettings?.();
  } catch {
    // ignore
  }
}


