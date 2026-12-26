import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Timer,
  X,
  ArrowRight,
  Check,
} from 'lucide-react';
import type { WajibPrayerKey } from '../types/app';

interface DzikirStep {
  id: string;
  title: string;
  target: number;
  arabic: string;
  latin: string;
  translation: string;
}

const POST_PRAYER_DZIKIR: DzikirStep[] = [
  {
    id: 'istighfar',
    title: 'Istighfar',
    target: 3,
    arabic: 'أَسْتَغْفِرُ اللهَ الْعَظِيمَ',
    latin: "Astaghfirullahal 'azhiim",
    translation: 'Aku memohon ampun kepada Allah Yang Maha Agung.',
  },
  {
    id: 'salam',
    title: "Allahumma Antas-Salam",
    target: 1,
    arabic:
      'اللَّهُمَّ أَنْتَ السَّلَامُ وَمِنْكَ السَّلَامُ تَبَارَكْتَ يَا ذَا الْجَلَالِ وَالْإِكْرَامِ',
    latin:
      "Allahumma antas-salam wa minkas-salam, tabaarakta yaa dzal-jalaali wal-ikraam.",
    translation:
      'Ya Allah, Engkau Maha Sejahtera dan dari-Mu kesejahteraan. Maha Berkah Engkau wahai Pemilik keagungan dan kemuliaan.',
  },
  {
    id: 'tasbih',
    title: 'Tasbih',
    target: 33,
    arabic: 'سُبْحَانَ اللهِ',
    latin: 'Subhanallah',
    translation: 'Maha Suci Allah.',
  },
  {
    id: 'tahmid',
    title: 'Tahmid',
    target: 33,
    arabic: 'الْحَمْدُ لِلَّهِ',
    latin: 'Alhamdulillah',
    translation: 'Segala puji bagi Allah.',
  },
  {
    id: 'takbir',
    title: 'Takbir',
    target: 33,
    arabic: 'اللهُ أَكْبَرُ',
    latin: 'Allahu Akbar',
    translation: 'Allah Maha Besar.',
  },
  {
    id: 'ayat-kursi',
    title: 'Ayat Kursi',
    target: 1,
    arabic:
      'اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ',
    latin: "Allahu laa ilaaha illaa huwal-hayyul-qayyuum... (QS. Al-Baqarah: 255)",
    translation:
      'Bacalah Ayat Kursi secara utuh selepas sholat fardhu (keutamaan masuk surga menurut hadits shahih).',
  },
  {
    id: 'doa-penutup',
    title: 'Doa Penutup Sholat',
    target: 1,
    arabic:
      'اللَّهُمَّ أَعِنِّي عَلَى ذِكْرِكَ وَشُكْرِكَ وَحُسْنِ عِبَادَتِكَ',
    latin: "Allahumma a'innii 'alaa dzikrika wa syukrika wa husni 'ibaadatik.",
    translation:
      'Ya Allah, bantulah aku untuk selalu berdzikir, bersyukur, dan memperbaiki ibadah kepada-Mu.',
  },
];

const DURATION_OPTIONS = [5, 8, 10, 15] as const;

const PRAYER_LABELS: Record<WajibPrayerKey, string> = {
  Fajr: 'Subuh',
  Dhuhr: 'Dzuhur',
  Asr: 'Ashar',
  Maghrib: 'Maghrib',
  Isha: 'Isya',
};

interface PrayerFocusModalProps {
  open: boolean;
  onClose: () => void;
  prayerKey?: WajibPrayerKey | null;
  prayerLabel?: string;
  onMarkPrayerDone?: (key: WajibPrayerKey) => void;
  onCompleteDzikir?: () => void;
}

export const PrayerFocusModal: React.FC<PrayerFocusModalProps> = ({
  open,
  onClose,
  prayerKey,
  prayerLabel,
  onMarkPrayerDone,
  onCompleteDzikir,
}) => {
  const [phase, setPhase] = useState<'sholat' | 'dzikir'>('sholat');
  const [durationMin, setDurationMin] = useState<number>(8);
  const [remainingSec, setRemainingSec] = useState<number>(8 * 60);
  const [running, setRunning] = useState<boolean>(false);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [markedDone, setMarkedDone] = useState<boolean>(false);
  const wakeLockRef = useRef<{ release?: () => Promise<void> } | null>(null);

  const resolvedLabel = prayerLabel || (prayerKey ? PRAYER_LABELS[prayerKey] : 'Sholat Wajib');

  // Manage WakeLock & Escape key while open
  useEffect(() => {
    if (!open) return;
    let active = true;
    const reqWake = async () => {
      try {
        const nav = navigator as unknown as {
          wakeLock?: { request: (type: 'screen') => Promise<{ release?: () => Promise<void> }> };
        };
        if (nav.wakeLock) {
          const sentinel = await nav.wakeLock.request('screen');
          if (active) wakeLockRef.current = sentinel;
          else await sentinel.release?.();
        }
      } catch {
        // ignore unsupported wakelock
      }
    };
    reqWake();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      active = false;
      window.removeEventListener('keydown', onKey);
      wakeLockRef.current?.release?.().catch(() => undefined);
      wakeLockRef.current = null;
    };
  }, [open, onClose]);

  // Countdown tick
  useEffect(() => {
    if (!open || phase !== 'sholat' || !running) return;
    const timer = window.setInterval(() => {
      setRemainingSec((prev) => {
        if (prev <= 1) {
          setRunning(false);
          setPhase('dzikir');
          try {
            navigator.vibrate?.([140, 80, 140]);
          } catch {
            // ignore
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [open, phase, running]);

  const totalSec = durationMin * 60;
  const progress = Math.max(0, Math.min(1, (totalSec - remainingSec) / Math.max(1, totalSec)));
  const radius = 84;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);

  const mm = String(Math.floor(remainingSec / 60)).padStart(2, '0');
  const ss = String(remainingSec % 60).padStart(2, '0');

  const dzikirStats = useMemo(() => {
    const completedSteps = POST_PRAYER_DZIKIR.filter((s) => (counts[s.id] ?? 0) >= s.target).length;
    const totalTaps = POST_PRAYER_DZIKIR.reduce((acc, s) => acc + Math.min(s.target, counts[s.id] ?? 0), 0);
    const maxTaps = POST_PRAYER_DZIKIR.reduce((acc, s) => acc + s.target, 0);
    return { completedSteps, totalTaps, maxTaps, pct: Math.round((totalTaps / maxTaps) * 100) };
  }, [counts]);

  if (!open) return null;

  const handleSelectDuration = (m: number) => {
    setDurationMin(m);
    setRemainingSec(m * 60);
    setRunning(false);
  };

  const handleReset = () => {
    setRemainingSec(durationMin * 60);
    setRunning(false);
  };

  const handleTapStep = (step: DzikirStep) => {
    setCounts((prev) => {
      const cur = prev[step.id] ?? 0;
      const next = Math.min(step.target, cur + 1);
      if (next === step.target && cur < step.target) {
        try {
          navigator.vibrate?.(45);
        } catch {
          // ignore
        }
      }
      return { ...prev, [step.id]: next };
    });
  };

  const handleFinishAll = () => {
    if (prayerKey && onMarkPrayerDone && !markedDone) {
      onMarkPrayerDone(prayerKey);
      setMarkedDone(true);
    }
    onCompleteDzikir?.();
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[120] flex flex-col bg-slate-950 text-white"
      role="dialog"
      aria-modal="true"
      aria-label="Fokus Sholat dan Dzikir"
    >
      {/* Top Bar */}
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300">
            {phase === 'sholat' ? <Timer className="h-4.5 w-4.5" /> : <Sparkles className="h-4.5 w-4.5" />}
          </div>
          <div className="min-w-0">
            <h2 className="truncate text-sm font-bold tracking-tight text-white sm:text-base">
              {phase === 'sholat' ? `Fokus ${resolvedLabel}` : "Dzikir Ba'da Sholat"}
            </h2>
            <p className="truncate text-[11px] text-emerald-200/80">
              {phase === 'sholat'
                ? 'Layar tetap menyala selama sesi berlangsung'
                : `${dzikirStats.completedSteps}/${POST_PRAYER_DZIKIR.length} rangkaian selesai`}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/5 text-slate-200 transition hover:bg-white/15"
          aria-label="Tutup"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Phase Tabs */}
      <div className="mx-auto mt-3 flex w-full max-w-md items-center gap-2 px-4">
        <button
          type="button"
          onClick={() => setPhase('sholat')}
          className={`flex-1 rounded-xl px-3 py-2 text-xs font-semibold whitespace-nowrap transition ${
            phase === 'sholat'
              ? 'bg-emerald-500 text-slate-950 shadow-sm'
              : 'bg-white/5 text-slate-300 hover:bg-white/10'
          }`}
        >
          1. Timer Sholat
        </button>
        <button
          type="button"
          onClick={() => {
            setRunning(false);
            setPhase('dzikir');
          }}
          className={`flex-1 rounded-xl px-3 py-2 text-xs font-semibold whitespace-nowrap transition ${
            phase === 'dzikir'
              ? 'bg-amber-400 text-slate-950 shadow-sm'
              : 'bg-white/5 text-slate-300 hover:bg-white/10'
          }`}
        >
          2. Dzikir Ba&apos;da Sholat
        </button>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto px-4 py-5 sm:px-6">
        {phase === 'sholat' ? (
          <div className="mx-auto flex max-w-md flex-col items-center justify-center gap-6 py-4">
            <div className="flex items-center gap-2">
              {DURATION_OPTIONS.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => handleSelectDuration(m)}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold tabular-nums whitespace-nowrap shrink-0 transition ${
                    durationMin === m
                      ? 'bg-emerald-500/25 text-emerald-200 ring-1 ring-emerald-400/60'
                      : 'bg-white/5 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {m} mnt
                </button>
              ))}
            </div>

            <div className="relative flex h-56 w-56 items-center justify-center">
              <svg className="h-full w-full -rotate-90" viewBox="0 0 200 200" aria-hidden="true">
                <circle
                  cx="100"
                  cy="100"
                  r={radius}
                  fill="none"
                  stroke="rgba(255,255,255,0.08)"
                  strokeWidth="12"
                />
                <circle
                  cx="100"
                  cy="100"
                  r={radius}
                  fill="none"
                  stroke="#34d399"
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                  className="motion-safe:transition-[stroke-dashoffset] motion-safe:duration-700"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-emerald-300/90">
                  {running ? 'Khusyuk' : remainingSec === 0 ? 'Selesai' : 'Siap'}
                </span>
                <span className="mt-1 text-5xl font-bold tracking-tight text-white tabular-nums">
                  {mm}:{ss}
                </span>
                <span className="mt-1 text-xs text-slate-400">
                  Target {durationMin} menit
                </span>
              </div>
            </div>

            <div className="flex w-full items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white/15 bg-white/5 text-slate-200 transition hover:bg-white/10"
                aria-label="Ulangi timer"
              >
                <RotateCcw className="h-4.5 w-4.5" />
              </button>
              <button
                type="button"
                onClick={() => setRunning((r) => !r)}
                className="inline-flex h-12 flex-1 max-w-[200px] items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-6 text-sm font-bold text-slate-950 shadow-lg shadow-emerald-950/50 transition hover:bg-emerald-400 whitespace-nowrap"
              >
                {running ? (
                  <>
                    <Pause className="h-4 w-4" />
                    Jeda
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4" />
                    {remainingSec < totalSec && remainingSec > 0 ? 'Lanjutkan' : 'Mulai Sholat'}
                  </>
                )}
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setRunning(false);
                setPhase('dzikir');
              }}
              className="inline-flex items-center gap-2 rounded-xl border border-amber-300/30 bg-amber-400/10 px-4 py-2.5 text-xs font-semibold text-amber-200 transition hover:bg-amber-400/20 whitespace-nowrap"
            >
              Selesai Sholat, Lanjut Dzikir
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : (
          <div className="mx-auto max-w-xl space-y-3 pb-6">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-3.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-emerald-200">Progres Dzikir</span>
                <span className="font-bold tabular-nums text-white">{dzikirStats.pct}%</span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-amber-300 motion-safe:transition-all motion-safe:duration-300"
                  style={{ width: `${dzikirStats.pct}%` }}
                />
              </div>
            </div>

            {POST_PRAYER_DZIKIR.map((step) => {
              const cur = counts[step.id] ?? 0;
              const done = cur >= step.target;
              return (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => handleTapStep(step)}
                  className={`w-full rounded-2xl border p-4 text-left transition ${
                    done
                      ? 'border-emerald-400/50 bg-emerald-500/15'
                      : 'border-white/10 bg-white/5 hover:border-white/25 hover:bg-white/10'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                      {step.title}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold tabular-nums whitespace-nowrap shrink-0 ${
                        done ? 'bg-emerald-400 text-slate-950' : 'bg-white/10 text-amber-200'
                      }`}
                    >
                      {done && <Check className="h-3 w-3" />}
                      {cur}/{step.target}x
                    </span>
                  </div>
                  <p
                    className="mt-2 text-right font-arabic text-xl leading-loose text-white"
                    dir="rtl"
                  >
                    {step.arabic}
                  </p>
                  <p className="mt-1 text-xs font-medium italic text-amber-100/90">{step.latin}</p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-300">{step.translation}</p>
                </button>
              );
            })}

            <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setCounts({})}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-xs font-semibold text-slate-200 transition hover:bg-white/10 whitespace-nowrap"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Hitungan
              </button>
              <button
                type="button"
                onClick={handleFinishAll}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-xs font-bold text-slate-950 transition hover:bg-emerald-400 whitespace-nowrap"
              >
                <CheckCircle2 className="h-4 w-4" />
                {prayerKey && onMarkPrayerDone && !markedDone
                  ? `Tandai ${resolvedLabel} Selesai & Tutup`
                  : 'Selesai Dzikir'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
