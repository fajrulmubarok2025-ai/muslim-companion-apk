import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Clock } from 'lucide-react';
import type { PrayerTimings } from '../types/app';
import { computeNextPrayer } from '../utils/prayerClock';
import { useLiveClock } from '../utils/useLiveClock';

interface HeaderAdzanCountdownProps {
  timings: PrayerTimings | null;
  activeTab: string;
  onJumpToSholat: () => void;
}

const ALERT_THRESHOLD_SEC = 15 * 60;

export const HeaderAdzanCountdown: React.FC<HeaderAdzanCountdownProps> = React.memo(
  ({ timings, activeTab, onJumpToSholat }) => {
    const now = useLiveClock(Boolean(timings));
    const [scrolled, setScrolled] = useState(false);

    useEffect(() => {
      const handleScroll = () => {
        setScrolled(window.scrollY > 140);
      };
      handleScroll();
      window.addEventListener('scroll', handleScroll, { passive: true });
      return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    const alertInfo = useMemo(() => {
      const next = computeNextPrayer(timings, now);
      if (!next || next.remainingSeconds <= 0 || next.remainingSeconds > ALERT_THRESHOLD_SEC) {
        return null;
      }
      const mins = Math.floor(next.remainingSeconds / 60);
      const secs = next.remainingSeconds % 60;
      return {
        label: next.label,
        timeStr: `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`,
        isUrgent: next.remainingSeconds <= 5 * 60,
      };
    }, [timings, now]);

    const show = Boolean(alertInfo && (activeTab !== 'sholat' || scrolled));

    return (
      <AnimatePresence initial={false}>
        {show && alertInfo && (
          <motion.button
            key="header-adzan-countdown"
            type="button"
            initial={{ opacity: 0, y: -4, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.96 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            whileTap={{ scale: 0.95 }}
            onClick={onJumpToSholat}
            aria-label={`Menuju ${alertInfo.label} dalam ${alertInfo.timeStr}`}
            className={`min-h-[38px] px-2.5 rounded-xl border inline-flex items-center gap-1.5 text-[11px] font-bold tabular-nums whitespace-nowrap shrink-0 transition-colors ${
              alertInfo.isUrgent
                ? 'bg-amber-50 dark:bg-amber-950/60 border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-300'
                : 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
            }`}
          >
            <Clock className="w-3.5 h-3.5 shrink-0" />
            <span>
              {alertInfo.label} {alertInfo.timeStr}
            </span>
          </motion.button>
        )}
      </AnimatePresence>
    );
  }
);

HeaderAdzanCountdown.displayName = 'HeaderAdzanCountdown';
