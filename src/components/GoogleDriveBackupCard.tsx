import React, { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { Cloud, CloudDownload, CloudUpload, LogOut, RefreshCw, Trash2 } from 'lucide-react';
import {
  type CloudBackupMeta,
  DriveAuthError,
  deleteCloudBackup,
  downloadCloudBackup,
  findCloudBackup,
  initDriveAuth,
  signInWithGoogleDrive,
  signOutGoogleDrive,
  uploadCloudBackup,
} from '../utils/googleDriveBackup';
import { buildAppBackupJson, markBackupExported } from '../utils/storage';

interface GoogleDriveBackupCardProps {
  onRestoreBackupText: (rawText: string) => void;
  onBackupUpdated?: () => void;
  onToast: (msg: string) => void;
}

type ConfirmAction = null | 'overwrite' | 'delete' | 'restore';

export const GoogleDriveBackupCard: React.FC<GoogleDriveBackupCardProps> = ({
  onRestoreBackupText,
  onBackupUpdated,
  onToast,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [checking, setChecking] = useState(true);
  const [signingIn, setSigningIn] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [meta, setMeta] = useState<CloudBackupMeta | null>(null);
  const [confirmAction, setConfirmAction] = useState<ConfirmAction>(null);

  const refreshMeta = async (activeToken: string) => {
    setBusy(true);
    setNotice(null);
    try {
      const found = await findCloudBackup(activeToken);
      setMeta(found);
    } catch (err) {
      if (err instanceof DriveAuthError) {
        setToken(null);
        setUser(null);
        setNotice(err.message);
      } else {
        setNotice(err instanceof Error ? err.message : 'Gagal memeriksa Google Drive.');
      }
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    const unsub = initDriveAuth(
      (signedUser, accessToken) => {
        setUser(signedUser);
        setToken(accessToken);
        setChecking(false);
        void refreshMeta(accessToken);
      },
      () => {
        setUser(null);
        setToken(null);
        setMeta(null);
        setChecking(false);
      }
    );
    return unsub;
  }, []);

  const handleSignIn = async () => {
    setSigningIn(true);
    setNotice(null);
    try {
      const res = await signInWithGoogleDrive();
      setUser(res.user);
      setToken(res.accessToken);
      await refreshMeta(res.accessToken);
      onToast('Google Drive terhubung untuk cadangan pribadi.');
    } catch (err) {
      const msg =
        err instanceof Error && err.message.includes('popup')
          ? 'Jendela masuk Google ditutup atau diblokir. Izinkan pop-up lalu coba lagi.'
          : 'Masuk Google dibatalkan atau gagal. Silakan coba lagi.';
      setNotice(msg);
    } finally {
      setSigningIn(false);
    }
  };

  const handleSaveToDrive = async (forceOverwrite: boolean) => {
    if (!token) return;
    if (meta && !forceOverwrite) {
      setConfirmAction('overwrite');
      return;
    }
    setConfirmAction(null);
    setBusy(true);
    setNotice(null);
    try {
      const json = buildAppBackupJson();
      const updated = await uploadCloudBackup(token, json, meta?.id);
      setMeta(updated);
      markBackupExported();
      onBackupUpdated?.();
      onToast('Cadangan berhasil disimpan ke Google Drive.');
    } catch (err) {
      if (err instanceof DriveAuthError) {
        setToken(null);
        setUser(null);
        setNotice(err.message);
      } else {
        setNotice(err instanceof Error ? err.message : 'Gagal menyimpan cadangan.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleRestoreFromDrive = async () => {
    if (!token || !meta) return;
    setConfirmAction(null);
    setBusy(true);
    setNotice(null);
    try {
      const raw = await downloadCloudBackup(token, meta.id);
      onRestoreBackupText(raw);
    } catch (err) {
      if (err instanceof DriveAuthError) {
        setToken(null);
        setUser(null);
        setNotice(err.message);
      } else {
        setNotice(err instanceof Error ? err.message : 'Gagal memulihkan cadangan.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteFromDrive = async () => {
    if (!token || !meta) return;
    setConfirmAction(null);
    setBusy(true);
    setNotice(null);
    try {
      await deleteCloudBackup(token, meta.id);
      setMeta(null);
      onToast('Cadangan di Google Drive berhasil dihapus.');
    } catch (err) {
      if (err instanceof DriveAuthError) {
        setToken(null);
        setUser(null);
        setNotice(err.message);
      } else {
        setNotice(err instanceof Error ? err.message : 'Gagal menghapus cadangan.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleSignOut = async () => {
    await signOutGoogleDrive();
    setUser(null);
    setToken(null);
    setMeta(null);
    setConfirmAction(null);
    onToast('Koneksi Google Drive diputuskan.');
  };

  const formatDate = (iso: string) => {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    return `${(bytes / 1024).toFixed(1)} KB`;
  };

  return (
    <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex items-start gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-sky-50 dark:bg-sky-950/50 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
            <Cloud className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
              Cadangan Awan Google Drive (Opsional)
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
              Menyimpan riwayat ibadah, catatan tadabbur, hafalan &amp; pengaturan di folder khusus aplikasi pribadi Anda.
            </p>
          </div>
        </div>
        {user && token && (
          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="min-h-[32px] px-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-[11px] font-semibold text-slate-600 dark:text-slate-300 inline-flex items-center gap-1 shrink-0"
          >
            <LogOut className="w-3 h-3" />
            <span>Putuskan</span>
          </button>
        )}
      </div>

      {notice && (
        <div className="px-3 py-2 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-[11px] text-amber-800 dark:text-amber-200">
          {notice}
        </div>
      )}

      {checking ? (
        <div className="skeleton-shimmer h-10 rounded-xl" />
      ) : !user || !token ? (
        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            Belum terhubung ke Google Drive.
          </span>
          <button
            type="button"
            onClick={() => void handleSignIn()}
            disabled={signingIn}
            className="min-h-[40px] px-4 py-1.5 rounded-lg bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-600 text-slate-800 dark:text-slate-100 text-xs font-semibold inline-flex items-center gap-2.5 shadow-xs disabled:opacity-60 transition-colors"
          >
            <svg viewBox="0 0 48 48" className="w-4 h-4 shrink-0" aria-hidden="true">
              <path
                fill="#EA4335"
                d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
              />
              <path
                fill="#4285F4"
                d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
              />
              <path
                fill="#FBBC05"
                d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
              />
              <path
                fill="#34A853"
                d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
              />
            </svg>
            <span>{signingIn ? 'Menghubungkan...' : 'Sign in with Google'}</span>
          </button>
        </div>
      ) : (
        <div className="space-y-2.5">
          <div className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-[11px] flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="font-semibold text-slate-800 dark:text-slate-100 truncate">
                {user.displayName || user.email || 'Akun Google'}
              </div>
              <div className="text-slate-500 dark:text-slate-400 tabular-nums">
                {meta
                  ? `Cadangan terakhir: ${formatDate(meta.modifiedTime)} (${formatSize(meta.sizeBytes)})`
                  : busy
                    ? 'Memeriksa folder aplikasi...'
                    : 'Belum ada cadangan tersimpan di Google Drive.'}
              </div>
            </div>
            <button
              type="button"
              onClick={() => void refreshMeta(token)}
              disabled={busy}
              aria-label="Segarkan status Google Drive"
              className="min-h-[30px] min-w-[30px] rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center justify-center text-slate-500"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${busy ? 'animate-spin' : ''}`} />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleSaveToDrive(false)}
              className="min-h-[36px] px-3 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60"
            >
              <CloudUpload className="w-3.5 h-3.5" />
              <span>{meta ? 'Perbarui Cadangan' : 'Simpan ke Drive'}</span>
            </button>
            {meta && (
              <>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setConfirmAction('restore')}
                  className="min-h-[36px] px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60"
                >
                  <CloudDownload className="w-3.5 h-3.5" />
                  <span>Pulihkan</span>
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setConfirmAction('delete')}
                  className="min-h-[36px] px-3 rounded-lg bg-rose-50 dark:bg-rose-950/50 hover:bg-rose-100 dark:hover:bg-rose-900/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Hapus</span>
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Explicit confirmation dialog before overwriting, restoring, or deleting cloud backup */}
      {confirmAction && meta && (
        <div
          role="dialog"
          aria-modal="true"
          className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-700 space-y-2.5"
        >
          <p className="text-xs font-medium text-amber-950 dark:text-amber-100 leading-relaxed">
            {confirmAction === 'overwrite'
              ? `Timpa cadangan lama di Google Drive (${formatDate(meta.modifiedTime)}) dengan data terbaru dari perangkat ini?`
              : confirmAction === 'restore'
                ? `Pulihkan data dari Google Drive (${formatDate(meta.modifiedTime)})? Data lokal saat ini akan digantikan oleh isi cadangan tersebut.`
                : `Hapus permanen file cadangan (${formatDate(meta.modifiedTime)}) dari folder aplikasi Google Drive Anda? Tindakan ini tidak dapat dibatalkan.`}
          </p>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setConfirmAction(null)}
              className="min-h-[34px] px-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                if (confirmAction === 'overwrite') void handleSaveToDrive(true);
                else if (confirmAction === 'restore') void handleRestoreFromDrive();
                else void handleDeleteFromDrive();
              }}
              className={`min-h-[34px] px-3 rounded-lg text-white text-xs font-semibold ${
                confirmAction === 'delete'
                  ? 'bg-rose-600 hover:bg-rose-700'
                  : 'bg-emerald-600 hover:bg-emerald-700'
              }`}
            >
              {confirmAction === 'overwrite'
                ? 'Ya, Timpa Cadangan'
                : confirmAction === 'restore'
                  ? 'Ya, Pulihkan Data'
                  : 'Ya, Hapus Permanen'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
