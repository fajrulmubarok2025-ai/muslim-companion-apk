import React from 'react';
import { Bell, BellRing, Check, CheckCircle2, Settings, ShieldAlert, Trash2, X } from 'lucide-react';
import type { PushNotificationEntry } from '../types/app';
import {
  getAndroidAlarmDiagnostics,
  openAndroidBatterySettings,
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
  onRequestPermission: () => void;
  onToggleAlarms: (val: boolean) => void;
  onChangePreAdzan: (mins: number) => void;
  onTriggerInstantPush: (preset: 'adzan' | 'fasting' | 'kajian') => void;
  onMarkAllRead: () => void;
  onClearHistory: () => void;
}

export const PushNotificationDrawer: React.FC<PushNotificationDrawerProps> = React.memo(({
  open,
  onClose,
  permissionState,
  alarmsEnabled,
  preAdzanMinutes,
  history,
  onRequestPermission,
  onToggleAlarms,
  onChangePreAdzan,
  onTriggerInstantPush,
  onMarkAllRead,
  onClearHistory,
}) => {
  if (!open) return null;

  const diag = getAndroidAlarmDiagnostics();

  const categoryLabel = (c: PushNotificationEntry['category']) => {
    if (c === 'adzan') return 'Waktu Sholat';
    if (c === 'pre-adzan') return 'Pra-Adzan';
    if (c === 'puasa') return 'Puasa Sunnah';
    if (c === 'kajian') return 'Kajian Live';
    return 'Pembaruan';
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Pusat Notifikasi Push Instan"
    >
      <div className="w-full sm:max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-t-3xl sm:rounded-2xl max-h-[88vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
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
              </div>
            </div>
          )}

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
              <div className="py-8 text-center text-xs text-slate-500 dark:text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
                <Bell className="w-6 h-6 mx-auto mb-2 opacity-40" />
                Belum ada notifikasi push yang tercatat.
              </div>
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
      </div>
    </div>
  );
});
