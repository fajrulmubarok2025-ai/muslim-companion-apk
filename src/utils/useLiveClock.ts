import { useEffect, useState } from 'react';

type Listener = () => void;

const listeners = new Set<Listener>();
let sharedTimerId: number | null = null;
let sharedNow = new Date();
let visibilityHooked = false;

function notifyAll() {
  sharedNow = new Date();
  listeners.forEach((fn) => fn());
}

function handleVisibility() {
  if (typeof document === 'undefined') return;
  if (document.visibilityState === 'hidden') {
    if (sharedTimerId !== null) {
      window.clearInterval(sharedTimerId);
      sharedTimerId = null;
    }
  } else if (listeners.size > 0) {
    notifyAll();
    if (sharedTimerId === null) {
      sharedTimerId = window.setInterval(notifyAll, 1000);
    }
  }
}

function subscribeClock(fn: Listener): () => void {
  listeners.add(fn);
  if (typeof document !== 'undefined' && !visibilityHooked) {
    visibilityHooked = true;
    document.addEventListener('visibilitychange', handleVisibility);
  }
  if (
    sharedTimerId === null &&
    (typeof document === 'undefined' || document.visibilityState !== 'hidden')
  ) {
    sharedNow = new Date();
    sharedTimerId = window.setInterval(notifyAll, 1000);
  }
  return () => {
    listeners.delete(fn);
    if (listeners.size === 0 && sharedTimerId !== null) {
      window.clearInterval(sharedTimerId);
      sharedTimerId = null;
    }
  };
}

/**
 * Shared 1Hz clock subscription across HeroClockBanner, RealtimeWidgetHub, and SholatPanel.
 * Automatically pauses when the page/WebView is hidden in background.
 */
export function useLiveClock(active = true): Date {
  const [tickNow, setTickNow] = useState<Date>(() => new Date());

  useEffect(() => {
    if (!active) return;
    setTickNow(new Date());
    return subscribeClock(() => setTickNow(sharedNow));
  }, [active]);

  return tickNow;
}
