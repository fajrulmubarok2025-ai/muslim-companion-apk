export type HapticPattern = 'tap' | 'tab' | 'toggle' | 'success' | 'milestone';

const HAPTIC_PATTERNS: Record<HapticPattern, number | number[]> = {
  tab: 8,
  tap: 10,
  toggle: 14,
  success: [16, 26, 22],
  milestone: [34, 42, 34],
};

export function isAppHapticsEnabled(): boolean {
  try {
    return localStorage.getItem('appHapticsEnabled') !== 'false';
  } catch {
    return true;
  }
}

export function triggerHaptic(pattern: HapticPattern = 'tap', enabled?: boolean): void {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return;
  if (typeof navigator.vibrate !== 'function') return;
  const active = enabled ?? isAppHapticsEnabled();
  if (!active) return;

  try {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    navigator.vibrate(HAPTIC_PATTERNS[pattern]);
  } catch {
    // Ignore vibration permission or browser restrictions
  }
}
