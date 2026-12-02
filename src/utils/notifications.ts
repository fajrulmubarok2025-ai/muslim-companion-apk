import type { PrayerTimings, PushNotificationEntry } from '../types/app';

interface AndroidBridgeApi {
  isAndroidApk?: () => boolean;
  hasNotificationPermission?: () => boolean;
  requestNotificationPermission?: () => void;
  showNotification?: (title: string, body: string, category: string, tag: string) => void;
  syncPrayerData?: (jsonStr: string) => void;
  refreshWidget?: () => void;
  setVolumeKeyIntercept?: (enabled: boolean) => void;
  copyToClipboard?: (text: string) => boolean;
  hasNativeCustomAdzan?: () => boolean;
  getNativeCustomAdzanName?: () => string;
  playNativeAdzan?: (label: string) => boolean;
  stopNativeAdzan?: () => void;
  clearNativeCustomAdzan?: () => void;
  saveCustomAdzanBase64?: (fileName: string, base64Data: string) => boolean;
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

export function playGentleChime(): void {
  try {
    const ctx = getAudioCtx();
    if (!ctx) return;
    [523.25, 659.25, 783.99].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.001, ctx.currentTime + idx * 0.16);
      gain.gain.exponentialRampToValueAtTime(0.16, ctx.currentTime + idx * 0.16 + 0.04);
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

export function playDzikirTick(milestone = false): void {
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
  weatherText?: string;
  alarmsEnabled: boolean;
  preAdzanMinutes: number;
  webSoundMode?: 'adzan_file' | 'chime' | 'silent';
  timings: PrayerTimings | null;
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

export function setNativeVolumeDzikir(enabled: boolean): void {
  if (typeof window !== 'undefined' && window.AndroidBridge?.setVolumeKeyIntercept) {
    try {
      window.AndroidBridge.setVolumeKeyIntercept(enabled);
    } catch {
      // ignore
    }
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

export function playNativeAdzanAudio(label: string): boolean {
  try {
    return Boolean(typeof window !== 'undefined' && window.AndroidBridge?.playNativeAdzan?.(label));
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
