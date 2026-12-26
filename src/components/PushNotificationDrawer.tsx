import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Activity,
  AlertTriangle,
  Bell,
  BellRing,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  Download,
  Lock,
  RefreshCw,
  RotateCcw,
  Save,
  Settings,
  ShieldAlert,
  Trash2,
  Wallpaper,
  Watch,
  X,
} from 'lucide-react';
import { EmptyStateIslamic } from './UiPrimitives';
import type { DailyWisdomEntry } from '../data/dailyWisdom';
import type {
  AutoBackupConfig,
  AutoBackupSnapshot,
  ExtraReminderSettings,
  IqamahOffsets,
  LockscreenWallpaperConfig,
  LockscreenWisdomConfig,
  PushNotificationEntry,
  WajibPrayerKey,
  WisdomFilterMode,
  WisdomIntervalHours,
  WisdomThemeMode,
} from '../types/app';
import {
  getAndroidAlarmDiagnostics,
  openAndroidBatterySettings,
  openAndroidDndPolicySettings,
  openAndroidExactAlarmSettings,
  openAndroidNotificationSettings,
} from '../utils/notifications';

interface PushNotificationDrawerProps {
  open: boolean;
  onClose: () => void;
  permissionState: NotificationPermission | 'unsupported';
  alarmsEnabled: boolean;
  preAdzanMinutes: number;
  history: PushNotificationEntry[];
  wisdomConfig: LockscreenWisdomConfig;
  currentWisdom: DailyWisdomEntry;
  onUpdateWisdomConfig: (patch: Partial<LockscreenWisdomConfig>) => void;
  onCycleWisdom: () => void;
  onCopyWisdom: () => void;
  onOpenWisdomSurah: (surahNum: number, ayatNum?: number) => void;
  lockscreenWallpaper: LockscreenWallpaperConfig;
  onUpdateLockscreenWallpaper: (patch: Partial<LockscreenWallpaperConfig>) => void;
  onOpenWallpaperStudio: () => void;
  onRequestPermission: () => void;
  onToggleAlarms: (val: boolean) => void;
  onChangePreAdzan: (mins: number) => void;
  extraReminders: ExtraReminderSettings;
  onChangeExtraReminders: (patch: Partial<ExtraReminderSettings>) => void;
  onTriggerInstantPush: (preset: 'adzan' | 'fasting' | 'kajian') => void;
  onMarkAllRead: () => void;
  onClearHistory: () => void;
  iqamahOffsets?: IqamahOffsets;
  onChangeIqamahOffsets?: (patch: Partial<IqamahOffsets>) => void;
  autoBackupConfig?: AutoBackupConfig;
  onChangeAutoBackupConfig?: (patch: Partial<AutoBackupConfig>) => void;
  autoBackupSnapshots?: AutoBackupSnapshot[];
  onRestoreAutoBackupSnapshot?: (snapshot: AutoBackupSnapshot) => void;
  onRunAutoBackupNow?: () => void;
  daysSinceLastBackup?: number | null;
  diagnosticsSummaryText?: string;
}

const WISDOM_THEME_STYLES: Record<
  WisdomThemeMode,
  {
    label: string;
    card: string;
    header: string;
    interval: string;
    arabic: string;
    translation: string;
    divider: string;
    footer: string;
    btnMuted: string;
    btnPrimary: string;
  }
> = {
  emerald: {
    label: 'Emerald',
    card: 'bg-gradient-to-br from-emerald-800 via-teal-900 to-emerald-950 border-emerald-500/40 text-white',
    header: 'text-emerald-200',
    interval: 'text-amber-200',
    arabic: 'text-white',
    translation: 'text-emerald-50/95',
    divider: 'border-white/15',
    footer: 'text-emerald-200/85',
    btnMuted: 'bg-white/12 hover:bg-white/20 text-white border-white/15',
    btnPrimary: 'bg-emerald-500 hover:bg-emerald-400 text-slate-950',
  },
  dark: {
    label: 'Gelap',
    card: 'bg-gradient-to-br from-slate-900 via-slate-900 to-slate-950 border-slate-700/80 text-white',
    header: 'text-emerald-300',
    interval: 'text-amber-300',
    arabic: 'text-slate-50',
    translation: 'text-slate-200',
    divider: 'border-slate-700/80',
    footer: 'text-slate-400',
    btnMuted: 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700',
    btnPrimary: 'bg-emerald-600 hover:bg-emerald-500 text-white',
  },
  light: {
    label: 'Terang',
    card: 'bg-gradient-to-br from-white via-emerald-50/40 to-emerald-50 border-emerald-200 text-slate-900 shadow-sm',
    header: 'text-emerald-700',
    interval: 'text-amber-700',
    arabic: 'text-slate-900',
    translation: 'text-slate-700',
    divider: 'border-emerald-200/80',
    footer: 'text-emerald-700/80',
    btnMuted: 'bg-white hover:bg-slate-100 text-slate-700 border-slate-200',
    btnPrimary: 'bg-emerald-600 hover:bg-emerald-700 text-white',
  },
};

export const PushNotificationDrawer: React.FC<PushNotificationDrawerProps> = React.memo(({
  open,
  onClose,
  permissionState,
  alarmsEnabled,
  preAdzanMinutes,
  history,
  wisdomConfig,
  currentWisdom,
  onUpdateWisdomConfig,
  onCycleWisdom,
  onCopyWisdom,
  onOpenWisdomSurah,
  lockscreenWallpaper,
  onUpdateLockscreenWallpaper,
  onOpenWallpaperStudio,
  onRequestPermission,
  onToggleAlarms,
  onChangePreAdzan,
  extraReminders,
  onChangeExtraReminders,
  onTriggerInstantPush,
  onMarkAllRead,
  onClearHistory,
  iqamahOffsets,
  onChangeIqamahOffsets,
  autoBackupConfig,
  onChangeAutoBackupConfig,
  autoBackupSnapshots = [],
  onRestoreAutoBackupSnapshot,
  onRunAutoBackupNow,
  daysSinceLastBackup = null,
  diagnosticsSummaryText = '',
}) => {
  const activePreviewTheme = WISDOM_THEME_STYLES[wisdomConfig.theme] || WISDOM_THEME_STYLES.emerald;
  const [oemGuideOpen, setOemGuideOpen] = React.useState(false);
  const [diagExportFeedback, setDiagExportFeedback] = React.useState<string | null>(null);

  const diag = getAndroidAlarmDiagnostics();

  const handleExportDiagnostics = async () => {
    const reportLines = [
      '=== LAPORAN DIAGNOSA MUSLIM COMPANION ===',
      `Waktu Ekspor: ${new Date().toLocaleString('id-ID')}`,
      `Platform: ${diag.supported ? 'Android APK' : 'Web Browser'}`,
      `Izin Notifikasi: ${permissionState}`,
      `Izin Alarm Eksak: ${diag.exactAlarm ? 'Ya' : 'Tidak'}`,
      `Abaikan Optimasi Baterai: ${diag.batteryUnrestricted ? 'Ya' : 'Tidak'}`,
      `Izin Mode Hening (DND): ${diag.dndPolicyGranted ? 'Ya' : 'Tidak'}`,
      `Alarm Sholat Aktif: ${alarmsEnabled ? 'Ya' : 'Tidak'}`,
      `Cadangan Terakhir: ${daysSinceLastBackup === null ? 'Belum pernah' : `${daysSinceLastBackup} hari lalu`}`,
      `Wallpaper Layar Kunci: ${lockscreenWallpaper.enabled ? `Aktif (${lockscreenWallpaper.scene})` : 'Nonaktif'}`,
      `User Agent: ${typeof navigator !== 'undefined' ? navigator.userAgent : '-'}`,
    ];
    if (diagnosticsSummaryText.trim()) {
      reportLines.push('', diagnosticsSummaryText.trim());
    }
    const text = reportLines.join('\n');
    try {
      await navigator.clipboard?.writeText(text);
    } catch {
      // ignore clipboard refusal
    }
    try {
      const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `diagnosa-muslim-companion-${new Date().toISOString().slice(0, 10)}.txt`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {
      // ignore download error
    }
    setDiagExportFeedback('Laporan diagnosa disalin & diunduh.');
    window.setTimeout(() => setDiagExportFeedback(null), 3500);
  };

  const handleDownloadSnapshot = (snap: AutoBackupSnapshot) => {
    try {
      const blob = new Blob([snap.json], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `backup-muslim-companion-${new Date(snap.createdAt).toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {
      // ignore
    }
  };

  const categoryLabel = (c: PushNotificationEntry['category']) => {
    if (c === 'adzan') return 'Waktu Sholat';
    if (c === 'pre-adzan') return 'Pra-Adzan';
    if (c === 'puasa') return 'Puasa Sunnah';
    if (c === 'kajian') return 'Kajian Live';
    return 'Pembaruan';
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="notif-drawer-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18, ease: 'easeOut' }}
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Pusat Notifikasi Push Instan"
          onClick={onClose}
        >
          <motion.div
            key="notif-drawer-card"
            initial={{ opacity: 0, y: 28, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 22, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 420, damping: 34, mass: 0.85 }}
            className="w-full sm:max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-t-3xl sm:rounded-2xl max-h-[88vh] flex flex-col overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
        <div className="pt-2 sm:hidden flex justify-center">
          <span className="w-10 h-1.5 rounded-full bg-slate-300 dark:bg-slate-700" aria-hidden="true" />
        </div>
        <div className="flex items-center justify-between px-5 py-3.5 sm:py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <BellRing className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Notifikasi Push &amp; Pembaruan Instan
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Status izin:{' '}
                {permissionState === 'granted'
                  ? 'Aktif (Diizinkan)'
                  : permissionState === 'denied'
                    ? 'Diblokir oleh browser'
                    : permissionState === 'unsupported'
                      ? 'Notifikasi in-app aktif'
                      : 'Belum diaktifkan'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panel notifikasi"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-5">
          {/* Android APK Exact Alarm & Battery Health Diagnostics */}
          {diag.supported && (
            <div className="rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 p-4 space-y-2.5">
              <div className="text-xs font-bold text-emerald-900 dark:text-emerald-200 flex items-center gap-1.5">
                <Settings className="w-4 h-4" />
                <span>Kesehatan Alarm &amp; Latar Belakang Android</span>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
                    {diag.notifications ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    ) : (
                      <ShieldAlert className="w-4 h-4 text-amber-500 shrink-0" />
                    )}
                    Izin Notifikasi Android
                  </span>
                  {!diag.notifications ? (
                    <button
                      type="button"
                      onClick={openAndroidNotificationSettings}
                      className="px-2.5 py-1 rounded-lg bg-amber-600 text-white font-semibold"
                    >
                      Izinkan
                    </button>
                  ) : (
                    <span className="font-semibold text-emerald-700 dark:text-emerald-400">Siap</span>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
                    {diag.exactAlarm ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    ) : (
                      <ShieldAlert className="w-4 h-4 text-amber-500 shrink-0" />
                    )}
                    Alarm Tepat Waktu (Exact Alarm)
                  </span>
                  {!diag.exactAlarm ? (
                    <button
                      type="button"
                      onClick={openAndroidExactAlarmSettings}
                      className="px-2.5 py-1 rounded-lg bg-amber-600 text-white font-semibold"
                    >
                      Aktifkan
                    </button>
                  ) : (
                    <span className="font-semibold text-emerald-700 dark:text-emerald-400">Aktif</span>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
                    {diag.batteryUnrestricted ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    ) : (
                      <ShieldAlert className="w-4 h-4 text-amber-500 shrink-0" />
                    )}
                    Bebas Penghemat Baterai HP
                  </span>
                  {!diag.batteryUnrestricted ? (
                    <button
                      type="button"
                      onClick={openAndroidBatterySettings}
                      className="px-2.5 py-1 rounded-lg bg-slate-800 dark:bg-slate-700 text-white font-semibold"
                    >
                      Atur Baterai
                    </button>
                  ) : (
                    <span className="font-semibold text-emerald-700 dark:text-emerald-400">Optimal</span>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
                    {diag.dndPolicyGranted ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    ) : (
                      <ShieldAlert className="w-4 h-4 text-amber-500 shrink-0" />
                    )}
                    Izin Mode Hening Otomatis (DND)
                  </span>
                  {!diag.dndPolicyGranted ? (
                    <button
                      type="button"
                      onClick={openAndroidDndPolicySettings}
                      className="px-2.5 py-1 rounded-lg bg-amber-600 text-white font-semibold"
                    >
                      Izinkan DND
                    </button>
                  ) : (
                    <span className="font-semibold text-emerald-700 dark:text-emerald-400">Siap</span>
                  )}
                </div>
              </div>

              <div className="pt-2 border-t border-emerald-200/70 dark:border-emerald-800/50">
                <button
                  type="button"
                  onClick={() => setOemGuideOpen((v) => !v)}
                  className="w-full flex items-center justify-between gap-2 text-[11px] font-bold text-emerald-800 dark:text-emerald-300"
                >
                  <span>Panduan Izin Merek HP (Samsung · Xiaomi · OPPO · Vivo)</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform ${oemGuideOpen ? 'rotate-180' : ''}`}
                  />
                </button>
                {oemGuideOpen && (
                  <ul className="mt-2 space-y-1.5 text-[11px] text-slate-700 dark:text-slate-300 leading-relaxed list-disc list-inside">
                    <li>
                      <strong>Samsung (One UI):</strong> Setelan → Aplikasi → Muslim Companion → Baterai → pilih <em>Tidak dibatasi</em>.
                    </li>
                    <li>
                      <strong>Xiaomi (HyperOS / MIUI):</strong> Aktifkan <em>Mulai Otomatis</em>, lalu Penghemat Baterai → <em>Tidak ada pembatasan</em>.
                    </li>
                    <li>
                      <strong>OPPO (ColorOS):</strong> Info Aplikasi → Penggunaan Baterai → izinkan aktivitas latar depan &amp; belakang.
                    </li>
                    <li>
                      <strong>Vivo (Funtouch OS):</strong> Pengaturan → Baterai → Konsumsi daya latar belakang tinggi → izinkan Muslim Companion.
                    </li>
                  </ul>
                )}
              </div>
            </div>
          )}

          {/* Lock Screen Auto-Rotating Ayat & Hadith Section */}
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/70 p-4 space-y-3.5">
            <label className="flex items-center justify-between gap-3 cursor-pointer min-h-[44px]">
              <div className="flex items-start gap-2.5 min-w-0">
                <Lock className="w-4 h-4 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" />
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Ayat &amp; Hadits di Layar Terkunci
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Tampil senyap di Lock Screen APK &amp; berganti otomatis
                  </div>
                </div>
              </div>
              <input
                type="checkbox"
                checked={wisdomConfig.enabled}
                onChange={(e) => onUpdateWisdomConfig({ enabled: e.target.checked })}
                className="w-5 h-5 accent-emerald-600 shrink-0"
              />
            </label>

            {/* Realistic Lock Screen Card Preview */}
            <div className={`relative overflow-hidden rounded-xl p-3.5 space-y-2.5 border transition-colors ${activePreviewTheme.card}`}>
              <svg
                aria-hidden="true"
                viewBox="0 0 160 160"
                className="pointer-events-none absolute -right-5 -bottom-6 w-28 h-28 opacity-[0.07]"
                fill="none"
              >
                <g stroke="currentColor" strokeWidth="1.2">
                  <rect x="35" y="35" width="90" height="90" rx="2" />
                  <rect x="35" y="35" width="90" height="90" rx="2" transform="rotate(45 80 80)" />
                  <circle cx="80" cy="80" r="32" />
                </g>
              </svg>

              <div className="relative flex items-center justify-between gap-2 text-[11px]">
                <span className={`inline-flex items-center gap-1.5 font-bold min-w-0 truncate ${activePreviewTheme.header}`}>
                  <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 shrink-0 fill-current" aria-hidden="true">
                    <path d="M13.8 3.2A8.8 8.8 0 1 0 20.2 17.9 7.2 7.2 0 0 1 13.8 3.2Z" />
                    <path d="M17.5 5.2l.7 1.9 1.9.7-1.9.7-.7 1.9-.7-1.9-1.9-.7 1.9-.7Z" />
                  </svg>
                  <span className="truncate">
                    {currentWisdom.kind === 'ayat' ? 'Ayat Pilihan' : 'Hadits Pilihan'} · {currentWisdom.source}
                  </span>
                </span>
                <span className={`tabular-nums font-bold shrink-0 ${activePreviewTheme.interval}`}>
                  Tiap {wisdomConfig.intervalHours >= 24 ? '24 jam' : `${wisdomConfig.intervalHours} jam`}
                </span>
              </div>

              <p
                dir="rtl"
                lang="ar"
                className={`relative arab-font text-lg sm:text-xl leading-[2.05] text-right font-semibold ${activePreviewTheme.arabic}`}
              >
                {currentWisdom.arabic}
              </p>

              <p className={`relative text-xs leading-relaxed ${activePreviewTheme.translation}`}>
                &ldquo;{currentWisdom.translation}&rdquo;
              </p>

              <div className={`relative pt-2 border-t flex flex-wrap items-center justify-between gap-2 text-[11px] ${activePreviewTheme.divider}`}>
                <span className={`tabular-nums ${activePreviewTheme.footer}`}>
                  {wisdomConfig.enabled
                    ? 'Muslim Companion · Lock Screen'
                    : 'Tampilan layar terkunci nonaktif'}
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={onCycleWisdom}
                    className={`min-h-[34px] px-2.5 py-1 rounded-lg border text-xs font-semibold inline-flex items-center gap-1 transition-colors whitespace-nowrap ${activePreviewTheme.btnMuted}`}
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>Ganti</span>
                  </button>
                  <button
                    type="button"
                    onClick={onCopyWisdom}
                    className={`min-h-[34px] px-2.5 py-1 rounded-lg border text-xs font-semibold inline-flex items-center gap-1 transition-colors whitespace-nowrap ${activePreviewTheme.btnMuted}`}
                  >
                    <Copy className="w-3 h-3" />
                    <span>Salin</span>
                  </button>
                  {currentWisdom.surahNum ? (
                    <button
                      type="button"
                      onClick={() => onOpenWisdomSurah(currentWisdom.surahNum!, currentWisdom.ayatNum)}
                      className={`min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-semibold inline-flex items-center gap-1 transition-colors whitespace-nowrap ${activePreviewTheme.btnPrimary}`}
                    >
                      <BookOpen className="w-3 h-3" />
                      <span>Buka Surah</span>
                    </button>
                  ) : null}
                </div>
              </div>
            </div>

            {/* Lock Screen Theme Picker */}
            <div className="space-y-1">
              <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                Tema Kartu Layar Terkunci
              </span>
              <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                {(['emerald', 'dark', 'light'] as WisdomThemeMode[]).map((themeId) => (
                  <button
                    key={themeId}
                    type="button"
                    onClick={() => onUpdateWisdomConfig({ theme: themeId })}
                    className={`min-h-[36px] rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                      wisdomConfig.theme === themeId
                        ? 'bg-emerald-600 text-white'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {WISDOM_THEME_STYLES[themeId].label}
                  </button>
                ))}
              </div>
            </div>

            {/* Filter & Interval Controls */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                  Jenis Kutipan
                </span>
                <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                  {(
                    [
                      { id: 'all', label: 'Semua' },
                      { id: 'ayat', label: 'Ayat' },
                      { id: 'hadits', label: 'Hadits' },
                    ] as Array<{ id: WisdomFilterMode; label: string }>
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onUpdateWisdomConfig({ filter: opt.id })}
                      className={`min-h-[36px] rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                        wisdomConfig.filter === opt.id
                          ? 'bg-emerald-600 text-white'
                          : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                  Ganti Otomatis Tiap
                </span>
                <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                  {(
                    [
                      { hours: 1, label: '1j' },
                      { hours: 3, label: '3j' },
                      { hours: 6, label: '6j' },
                      { hours: 24, label: '1h' },
                    ] as Array<{ hours: WisdomIntervalHours; label: string }>
                  ).map((opt) => (
                    <button
                      key={opt.hours}
                      type="button"
                      onClick={() => onUpdateWisdomConfig({ intervalHours: opt.hours })}
                      className={`min-h-[36px] rounded-lg text-xs font-semibold tabular-nums transition-colors whitespace-nowrap ${
                        wisdomConfig.intervalHours === opt.hours
                          ? 'bg-emerald-600 text-white'
                          : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
              {diag.supported
                ? 'Pastikan opsi "Tampilkan konten notifikasi di layar terkunci" di Setelan HP Android tidak disembunyikan agar ayat/hadits terbaca jelas.'
                : 'Mode Lock Screen penuh aktif otomatis saat terpasang sebagai APK Android; di browser web tetap berganti otomatis di dasbor Sholat.'}
            </p>

            {/* Lockscreen Wallpaper Auto-Sync Card */}
            <div className="pt-3 border-t border-slate-200 dark:border-slate-700/80 space-y-2.5">
              <label className="flex items-center justify-between gap-3 cursor-pointer">
                <div className="flex items-start gap-2.5 min-w-0">
                  <Wallpaper className="w-4 h-4 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                      Wallpaper Layar Kunci Otomatis (Foto + Jadwal + Ayat)
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      Pasang latar masjid/foto sendiri lengkap dengan 6 jadwal sholat &amp; Ishraq · Istiwa · Isfirar
                    </div>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={lockscreenWallpaper.enabled}
                  onChange={(e) => onUpdateLockscreenWallpaper({ enabled: e.target.checked })}
                  className="w-4 h-4 accent-emerald-600 shrink-0"
                />
              </label>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenWallpaperStudio();
                }}
                className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-emerald-700 dark:text-emerald-300 flex items-center justify-center gap-2 transition-colors"
              >
                <Wallpaper className="w-3.5 h-3.5" />
                <span>Pratinjau &amp; Atur Wallpaper Layar Kunci</span>
              </button>
            </div>
          </div>

          {/* Permission & Settings */}
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/70 p-4 space-y-3">
            {permissionState !== 'granted' && permissionState !== 'unsupported' && (
              <button
                type="button"
                onClick={onRequestPermission}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors"
              >
                Aktifkan Izin Notifikasi Push
              </button>
            )}

            {(permissionState === 'denied' || permissionState === 'unsupported') && (
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-xs text-amber-800 dark:text-amber-300 leading-relaxed">
                {permissionState === 'denied'
                  ? 'Izin notifikasi sistem diblokir oleh browser. Suara pengingat tetap berjalan saat halaman terbuka, atau pasang APK Android untuk notifikasi latar belakang otomatis.'
                  : 'Pengingat suara & riwayat notifikasi tetap berjalan otomatis saat aplikasi terbuka.'}
              </div>
            )}

            <label className="flex items-center justify-between gap-3 cursor-pointer min-h-[44px]">
              <div>
                <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Pengingat Sholat Otomatis
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Bunyi adzan &amp; pesan masuk otomatis tepat pada waktu sholat
                </div>
              </div>
              <input
                type="checkbox"
                checked={alarmsEnabled}
                onChange={(e) => onToggleAlarms(e.target.checked)}
                className="w-5 h-5 accent-emerald-600"
              />
            </label>

            <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-200 dark:border-slate-700">
              <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                Pengingat Pra-Adzan
              </span>
              <select
                value={preAdzanMinutes}
                onChange={(e) => onChangePreAdzan(Number(e.target.value))}
                className="min-h-[40px] px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
              >
                <option value={0}>Nonaktif</option>
                <option value={5}>5 menit sebelum</option>
                <option value={10}>10 menit sebelum</option>
                <option value={15}>15 menit sebelum</option>
              </select>
            </div>

            {iqamahOffsets && onChangeIqamahOffsets && (
              <div className="pt-3 border-t border-slate-200 dark:border-slate-700 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Jeda Waktu Iqamah (Menit)
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    0 = nonaktif
                  </span>
                </div>
                <div className="grid grid-cols-5 gap-1.5">
                  {(
                    [
                      { key: 'Fajr', label: 'Subuh' },
                      { key: 'Dhuhr', label: 'Dzuhur' },
                      { key: 'Asr', label: 'Ashar' },
                      { key: 'Maghrib', label: 'Maghrib' },
                      { key: 'Isha', label: 'Isya' },
                    ] as Array<{ key: WajibPrayerKey; label: string }>
                  ).map((item) => (
                    <label key={item.key} className="flex flex-col items-center gap-1">
                      <span className="text-[10px] font-semibold text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        {item.label}
                      </span>
                      <input
                        type="number"
                        min={0}
                        max={30}
                        value={iqamahOffsets[item.key] ?? 0}
                        onChange={(e) => {
                          const v = Math.max(0, Math.min(30, Number(e.target.value) || 0));
                          onChangeIqamahOffsets({ [item.key]: v });
                        }}
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-1 py-1.5 text-center text-xs font-bold tabular-nums text-slate-900 dark:text-slate-100"
                      />
                    </label>
                  ))}
                </div>
              </div>
            )}

            <div className="pt-3 border-t border-slate-200 dark:border-slate-700 space-y-1.5">
              <div className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Pengingat Sunnah &amp; Ibadah Tambahan
              </div>
              {(
                [
                  {
                    key: 'sunriseWarning',
                    label: 'Akhir Subuh (10 mnt sebelum Terbit)',
                    desc: 'Pengingat lembut sebelum waktu Subuh berakhir',
                  },
                  {
                    key: 'dhuhaReminder',
                    label: 'Waktu Sholat Dhuha',
                    desc: 'Notifikasi saat masuk awal waktu Dhuha',
                  },
                  {
                    key: 'tahajudReminder',
                    label: 'Sepertiga Malam (Tahajud)',
                    desc: 'Otomatis dihitung dari jeda Maghrib ke Subuh',
                  },
                  {
                    key: 'dzikirPagiPetang',
                    label: 'Dzikir Pagi & Petang',
                    desc: '15 menit setelah Subuh & setelah Ashar',
                  },
                  {
                    key: 'fastingH1Reminder',
                    label: 'Puasa Sunnah Besok (H-1 jam 20:00)',
                    desc: 'Pengingat malam sebelum Senin/Kamis, Ayyamul Bidh, dll.',
                  },
                  {
                    key: 'mustajabReminder',
                    label: "Waktu Mustajab Doa (Ba'da Ashar Jumat)",
                    desc: 'Pengingat 1 jam sebelum Maghrib setiap hari Jumat',
                  },
                  {
                    key: 'quranDailyReminder',
                    label: 'Pengingat Target Mengaji Harian (20:30)',
                    desc: 'Notifikasi menjaga tilawah Al-Qur’an setiap malam pukul 20:30',
                  },
                  {
                    key: 'weeklyReviewReminder',
                    label: 'Evaluasi Ibadah Mingguan (Ahad 19:30)',
                    desc: 'Ringkasan capaian sholat wajib & streak setiap Ahad malam',
                  },
                ] as const
              ).map((item) => (
                <label
                  key={item.key}
                  className="flex items-center justify-between gap-3 cursor-pointer py-1.5"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                      {item.label}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {item.desc}
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={Boolean(extraReminders[item.key])}
                    onChange={(e) => onChangeExtraReminders({ [item.key]: e.target.checked })}
                    className="w-4 h-4 accent-emerald-600 shrink-0"
                  />
                </label>
              ))}
            </div>

            <div className="pt-3 border-t border-slate-200 dark:border-slate-700 space-y-2.5">
              <div className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Alarm &amp; Pengingat Cerdas
              </div>

              <label className="flex items-center justify-between gap-3 cursor-pointer">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    Volume Adzan Naik Perlahan (Fade-In 10 Detik)
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    Suara adzan dimulai lembut agar tidak mengejutkan saat Subuh atau tidur
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={extraReminders.adzanFadeIn !== false}
                  onChange={(e) => onChangeExtraReminders({ adzanFadeIn: e.target.checked })}
                  className="w-4 h-4 accent-emerald-600 shrink-0"
                />
              </label>

              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    Peringatan Akhir Waktu Sholat
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    Ingatkan sebelum waktu Subuh, Dzuhur, Ashar, atau Maghrib berakhir
                  </div>
                </div>
                <select
                  value={extraReminders.endingWarningMinutes ?? 0}
                  onChange={(e) =>
                    onChangeExtraReminders({
                      endingWarningMinutes: Number(e.target.value) as 0 | 15 | 20,
                    })
                  }
                  className="min-h-[34px] px-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100 shrink-0"
                >
                  <option value={0}>Nonaktif</option>
                  <option value={15}>15 mnt</option>
                  <option value={20}>20 mnt</option>
                </select>
              </div>

              <label className="flex items-center justify-between gap-3 cursor-pointer">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    Pengingat Spesial Jumat (09:00)
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    Pengingat Surah Al-Kahfi, shalawat, dan persiapan sholat Jumat
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={extraReminders.fridaySpecialReminder !== false}
                  onChange={(e) =>
                    onChangeExtraReminders({ fridaySpecialReminder: e.target.checked })
                  }
                  className="w-4 h-4 accent-emerald-600 shrink-0"
                />
              </label>

              <label className="flex items-center justify-between gap-3 cursor-pointer pt-1.5 border-t border-slate-200/70 dark:border-slate-700/60">
                <div className="flex items-start gap-2 min-w-0">
                  <Watch className="w-4 h-4 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                      Notifikasi Ringkas Smartwatch (Wear OS)
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      Tambahkan aksi cepat &ldquo;Sudah Sholat&rdquo; &amp; &ldquo;+1 Tasbih&rdquo; untuk jam pintar
                    </div>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={Boolean(wisdomConfig.smartwatchCompact)}
                  onChange={(e) =>
                    onUpdateWisdomConfig({ smartwatchCompact: e.target.checked })
                  }
                  className="w-4 h-4 accent-emerald-600 shrink-0"
                />
              </label>
            </div>

            <div className="pt-3 border-t border-slate-200 dark:border-slate-700 space-y-2">
              <label className="flex items-center justify-between gap-3 cursor-pointer">
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                    Mode Hening Otomatis Saat Jam Sholat (APK Android)
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    Setelah adzan selesai, ubah HP ke mode getar agar khusyuk berjamaah lalu pulihkan otomatis.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={Boolean(extraReminders.autoSilentPrayer)}
                  onChange={(e) => onChangeExtraReminders({ autoSilentPrayer: e.target.checked })}
                  className="w-4 h-4 accent-emerald-600 shrink-0"
                />
              </label>

              {extraReminders.autoSilentPrayer && (
                <div className="flex items-center justify-between gap-2 pl-1">
                  <span className="text-xs text-slate-600 dark:text-slate-300">
                    Durasi Mode Getar:
                  </span>
                  <div className="flex items-center gap-1.5">
                    {([15, 20] as const).map((mins) => (
                      <button
                        key={mins}
                        type="button"
                        onClick={() => onChangeExtraReminders({ autoSilentMinutes: mins })}
                        className={`min-h-[34px] px-3 rounded-lg text-xs font-bold border ${
                          (extraReminders.autoSilentMinutes || 15) === mins
                            ? 'bg-emerald-600 border-emerald-600 text-white'
                            : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        {mins} Menit
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Cadangan Otomatis & Diagnosa HP */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/80 dark:bg-slate-800/40 p-3.5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Save className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                    Cadangan Otomatis &amp; Diagnosa HP
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    Simpan hingga 3 snapshot lokal terjadwal &amp; ekspor laporan diagnosa
                  </div>
                </div>
              </div>
              {autoBackupConfig && onChangeAutoBackupConfig && (
                <input
                  type="checkbox"
                  checked={autoBackupConfig.enabled}
                  onChange={(e) => onChangeAutoBackupConfig({ enabled: e.target.checked })}
                  className="w-4 h-4 accent-emerald-600 shrink-0"
                  aria-label="Aktifkan cadangan otomatis"
                />
              )}
            </div>

            {daysSinceLastBackup !== null && daysSinceLastBackup >= 7 && (
              <div className="flex items-center gap-2 rounded-xl border border-amber-300/70 bg-amber-50 dark:bg-amber-950/40 px-3 py-2 text-[11px] text-amber-800 dark:text-amber-200">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span>
                  Cadangan terakhir sudah <strong>{daysSinceLastBackup} hari</strong> lalu. Disarankan membuat snapshot baru.
                </span>
              </div>
            )}

            {autoBackupConfig && onChangeAutoBackupConfig && (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
                    Interval:
                  </span>
                  {([1, 7, 30] as const).map((days) => (
                    <button
                      key={days}
                      type="button"
                      onClick={() => onChangeAutoBackupConfig({ intervalDays: days })}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap transition ${
                        autoBackupConfig.intervalDays === days
                          ? 'bg-emerald-600 text-white'
                          : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {days === 1 ? 'Harian' : days === 7 ? 'Mingguan' : 'Bulanan'}
                    </button>
                  ))}
                </div>
                {onRunAutoBackupNow && (
                  <button
                    type="button"
                    onClick={onRunAutoBackupNow}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-500 whitespace-nowrap"
                  >
                    <Save className="w-3 h-3" />
                    Cadangkan Sekarang
                  </button>
                )}
              </div>
            )}

            {autoBackupSnapshots.length > 0 && (
              <div className="space-y-1.5 pt-1 border-t border-slate-200/80 dark:border-slate-700/70">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Snapshot Tersimpan ({autoBackupSnapshots.length}/3)
                </div>
                {autoBackupSnapshots.map((snap) => (
                  <div
                    key={snap.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-2"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-[11px] font-semibold text-slate-800 dark:text-slate-200">
                        {new Date(snap.createdAt).toLocaleString('id-ID', {
                          day: '2-digit',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400 tabular-nums">
                        {Math.max(1, Math.round(snap.sizeBytes / 1024))} KB
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {onRestoreAutoBackupSnapshot && (
                        <button
                          type="button"
                          onClick={() => onRestoreAutoBackupSnapshot(snap)}
                          className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 px-2 py-1 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300 whitespace-nowrap"
                        >
                          <RotateCcw className="w-3 h-3" />
                          Pulihkan
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDownloadSnapshot(snap)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1 text-[10px] font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap"
                      >
                        <Download className="w-3 h-3" />
                        Unduh
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/80 dark:border-slate-700/70">
              <button
                type="button"
                onClick={handleExportDiagnostics}
                className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/50 px-3 py-2 text-xs font-semibold text-sky-700 dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-900/60 whitespace-nowrap"
              >
                <Activity className="w-3.5 h-3.5" />
                Ekspor Diagnosa HP
              </button>
              {diagExportFeedback && (
                <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                  {diagExportFeedback}
                </span>
              )}
            </div>
          </div>

          {/* Instant Push Triggers */}
          <div className="space-y-2">
            <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Kirim Pembaruan Instan Sekarang
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => onTriggerInstantPush('adzan')}
                className="min-h-[44px] px-3 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold hover:bg-emerald-100 dark:hover:bg-emerald-900/60"
              >
                Tes Push Adzan
              </button>
              <button
                type="button"
                onClick={() => onTriggerInstantPush('fasting')}
                className="min-h-[44px] px-3 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 text-xs font-semibold hover:bg-amber-100 dark:hover:bg-amber-900/60"
              >
                Info Puasa Sunnah
              </button>
              <button
                type="button"
                onClick={() => onTriggerInstantPush('kajian')}
                className="min-h-[44px] px-3 py-2 rounded-xl bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800 text-xs font-semibold hover:bg-sky-100 dark:hover:bg-sky-900/60"
              >
                Siaran Kajian Live
              </button>
            </div>
          </div>

          {/* History Feed */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Riwayat Notifikasi ({history.length})
              </h3>
              <div className="flex items-center gap-2">
                {history.length > 0 && (
                  <>
                    <button
                      type="button"
                      onClick={onMarkAllRead}
                      className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-emerald-50 dark:hover:bg-emerald-950"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Tandai dibaca
                    </button>
                    <button
                      type="button"
                      onClick={onClearHistory}
                      className="text-xs font-semibold text-rose-600 dark:text-rose-400 flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Hapus
                    </button>
                  </>
                )}
              </div>
            </div>

            {history.length === 0 ? (
              <EmptyStateIslamic
                compact
                title="Belum ada notifikasi push"
                description="Riwayat pengingat adzan, puasa sunnah, dan waktu ibadah akan tercatat otomatis di sini."
              />
            ) : (
              <div className="space-y-2">
                {history.map((item) => (
                  <div
                    key={item.id}
                    className={`p-3 rounded-xl border text-left ${
                      item.read
                        ? 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800'
                        : 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                      <span>{categoryLabel(item.category)}</span>
                      <span className="tabular-nums">
                        {new Date(item.timestamp).toLocaleTimeString('id-ID', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                    <div className="text-sm font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                      {item.title}
                    </div>
                    <div className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 leading-relaxed">
                      {item.body}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </motion.div>
    </motion.div>
      )}
    </AnimatePresence>
  );
});
