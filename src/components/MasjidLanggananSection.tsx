import React, { useEffect, useMemo, useState } from 'react';
import { Building2, Clock, Plus, Star, Trash2 } from 'lucide-react';
import { OBLIGATORY_PRAYER_META } from '../data/extendedIslamicGuides';
import type { FavoriteMosqueEntry, PrayerTimings, WajibPrayerKey } from '../types/app';
import { loadFavoriteMosques, saveFavoriteMosques } from '../utils/storage';

interface MasjidLanggananSectionProps {
  timings: PrayerTimings | null;
  onToast: (msg: string) => void;
}

const FACILITY_OPTIONS = [
  'Parkir Luas',
  'Shaf Akhwat',
  'Wudhu Nyaman',
  'Ber-AC',
  'Kajian Rutin',
  'Ramah Lansia',
];

const DEFAULT_IQOMAH: Record<WajibPrayerKey, number> = {
  Fajr: 15,
  Dhuhr: 10,
  Asr: 10,
  Maghrib: 7,
  Isha: 10,
};

const PRAYER_NAMES_ID: Record<WajibPrayerKey, string> = {
  Fajr: 'Subuh',
  Dhuhr: 'Dzuhur',
  Asr: 'Ashar',
  Maghrib: 'Maghrib',
  Isha: 'Isya',
};

export const MasjidLanggananSection: React.FC<MasjidLanggananSectionProps> = React.memo(
  ({ timings, onToast }) => {
    const [mosques, setMosques] = useState<FavoriteMosqueEntry[]>(() => loadFavoriteMosques());
    const [primaryId, setPrimaryId] = useState<string>(
      () => localStorage.getItem('primaryFavoriteMosqueId') || ''
    );
    const [formOpen, setFormOpen] = useState(false);
    const [name, setName] = useState('');
    const [address, setAddress] = useState('');
    const [kajianNote, setKajianNote] = useState('');
    const [facilities, setFacilities] = useState<string[]>(['Wudhu Nyaman', 'Shaf Akhwat']);
    const [iqomahDraft, setIqomahDraft] = useState<Record<WajibPrayerKey, number>>({
      ...DEFAULT_IQOMAH,
    });
    const [nowSec, setNowSec] = useState(() => Math.floor(Date.now() / 1000));

    useEffect(() => {
      const id = window.setInterval(() => {
        setNowSec(Math.floor(Date.now() / 1000));
      }, 1000);
      return () => window.clearInterval(id);
    }, []);

    const activeMosque = useMemo(
      () => mosques.find((m) => m.id === primaryId) || mosques[0] || null,
      [mosques, primaryId]
    );

    const activeIqomahCountdown = useMemo(() => {
      if (!activeMosque || !timings) return null;
      const now = new Date(nowSec * 1000);
      const nowTotalSec = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();

      for (const item of OBLIGATORY_PRAYER_META) {
        const hhmm = timings[item.key];
        if (!hhmm) continue;
        const [h, m] = hhmm.split(':').map(Number);
        if (!Number.isFinite(h) || !Number.isFinite(m)) continue;
        const startSec = h * 3600 + m * 60;
        const jedaMin = Math.max(1, Math.min(45, activeMosque.iqomahMinutes[item.key] || 10));
        const endSec = startSec + jedaMin * 60;
        if (nowTotalSec >= startSec && nowTotalSec < endSec) {
          const rem = endSec - nowTotalSec;
          const mm = String(Math.floor(rem / 60)).padStart(2, '0');
          const ss = String(rem % 60).padStart(2, '0');
          return {
            prayerLabel: PRAYER_NAMES_ID[item.key],
            countdown: `${mm}:${ss}`,
            jedaMin,
          };
        }
      }
      return null;
    }, [activeMosque, nowSec, timings]);

    const handleSaveMosque = () => {
      if (!name.trim()) {
        onToast('Masukkan nama masjid terlebih dahulu.');
        return;
      }
      const nextItem: FavoriteMosqueEntry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: name.trim(),
        address: address.trim(),
        iqomahMinutes: { ...iqomahDraft },
        facilities: [...facilities],
        kajianNote: kajianNote.trim(),
      };
      const nextList = [nextItem, ...mosques].slice(0, 20);
      setMosques(nextList);
      saveFavoriteMosques(nextList);
      if (!primaryId || mosques.length === 0) {
        setPrimaryId(nextItem.id);
        localStorage.setItem('primaryFavoriteMosqueId', nextItem.id);
      }
      setName('');
      setAddress('');
      setKajianNote('');
      setIqomahDraft({ ...DEFAULT_IQOMAH });
      setFormOpen(false);
      onToast(`${nextItem.name} disimpan ke daftar masjid`);
    };

    const handleSelectPrimary = (id: string) => {
      setPrimaryId(id);
      localStorage.setItem('primaryFavoriteMosqueId', id);
      onToast('Masjid utama diperbarui');
    };

    const handleDeleteMosque = (id: string) => {
      const nextList = mosques.filter((m) => m.id !== id);
      setMosques(nextList);
      saveFavoriteMosques(nextList);
      if (primaryId === id) {
        const fallbackId = nextList[0]?.id || '';
        setPrimaryId(fallbackId);
        localStorage.setItem('primaryFavoriteMosqueId', fallbackId);
      }
      onToast('Catatan masjid dihapus');
    };

    return (
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/75 dark:bg-slate-800/40 p-3.5 sm:p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
              <Building2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>Masjid Langganan &amp; Jeda Iqomah</span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Catat durasi jeda iqomah masjid terdekat, fasilitas, dan jadwal kajian rutin.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setFormOpen((v) => !v)}
            className="min-h-[38px] px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{formOpen ? 'Tutup Form' : 'Tambah Masjid'}</span>
          </button>
        </div>

        {activeIqomahCountdown && activeMosque && (
          <div className="p-3 rounded-xl bg-emerald-600 text-white flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold">
              <Clock className="w-4 h-4 shrink-0" />
              <span>
                {activeMosque.name} · Iqomah {activeIqomahCountdown.prayerLabel} (jeda{' '}
                {activeIqomahCountdown.jedaMin} mnt)
              </span>
            </div>
            <div className="font-mono text-base font-extrabold tabular-nums">
              Iqomah dalam {activeIqomahCountdown.countdown}
            </div>
          </div>
        )}

        {formOpen && (
          <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Nama Masjid / Musholla
                </span>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Misal: Masjid Agung At-Taqwa"
                  className="w-full min-h-[40px] px-3 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Alamat / Catatan Lokasi
                </span>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Misal: Jl. Pemuda No. 12 (±400m)"
                  className="w-full min-h-[40px] px-3 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
                />
              </label>
            </div>

            <div className="space-y-1.5">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
                Jeda Adzan ke Iqomah (Menit)
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                {OBLIGATORY_PRAYER_META.map((p) => (
                  <label key={p.key} className="space-y-0.5 text-[11px]">
                    <span className="block font-semibold text-slate-600 dark:text-slate-400">
                      {p.label}
                    </span>
                    <input
                      type="number"
                      min={1}
                      max={45}
                      value={iqomahDraft[p.key]}
                      onChange={(e) => {
                        const val = Math.max(1, Math.min(45, Number(e.target.value || 10)));
                        setIqomahDraft((prev) => ({ ...prev, [p.key]: val }));
                      }}
                      className="w-full min-h-[36px] px-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold tabular-nums text-slate-900 dark:text-slate-100"
                    />
                  </label>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
                Fasilitas Tersedia
              </span>
              <div className="flex flex-wrap gap-1.5">
                {FACILITY_OPTIONS.map((fac) => {
                  const active = facilities.includes(fac);
                  return (
                    <button
                      key={fac}
                      type="button"
                      onClick={() =>
                        setFacilities((prev) =>
                          prev.includes(fac) ? prev.filter((x) => x !== fac) : [...prev, fac]
                        )
                      }
                      className={`min-h-[34px] px-2.5 rounded-lg text-[11px] font-semibold border ${
                        active
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {fac}
                    </button>
                  );
                })}
              </div>
            </div>

            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Catatan Kajian Rutin (Opsional)
              </span>
              <input
                type="text"
                value={kajianNote}
                onChange={(e) => setKajianNote(e.target.value)}
                placeholder="Misal: Ba'da Maghrib Kamis (Fikih), Subuh Ahad"
                className="w-full min-h-[40px] px-3 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
              />
            </label>

            <button
              type="button"
              onClick={handleSaveMosque}
              className="w-full min-h-[42px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
            >
              Simpan Masjid Langganan
            </button>
          </div>
        )}

        {mosques.length === 0 ? (
          <div className="p-3 rounded-xl bg-white/80 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
            Belum ada masjid langganan tersimpan. Tambahkan masjid terdekat untuk memantau jeda iqomah langsung saat masuk waktu sholat.
          </div>
        ) : (
          <div className="space-y-2">
            {mosques.map((m) => {
              const isPrimary = activeMosque?.id === m.id;
              return (
                <div
                  key={m.id}
                  className={`p-3 rounded-xl border space-y-2 ${
                    isPrimary
                      ? 'bg-emerald-50/70 dark:bg-emerald-950/35 border-emerald-400 dark:border-emerald-700'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                        <span>{m.name}</span>
                        {isPrimary && (
                          <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400">
                            · Utama
                          </span>
                        )}
                      </div>
                      {m.address && (
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">{m.address}</div>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {!isPrimary && (
                        <button
                          type="button"
                          onClick={() => handleSelectPrimary(m.id)}
                          className="min-h-[32px] px-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px] font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1"
                        >
                          <Star className="w-3 h-3 text-amber-500" />
                          <span>Jadikan Utama</span>
                        </button>
                      )}
                      <button
                        type="button"
                        aria-label={`Hapus ${m.name}`}
                        onClick={() => handleDeleteMosque(m.id)}
                        className="min-h-[32px] min-w-[32px] flex items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-600 dark:text-slate-300 tabular-nums">
                    {OBLIGATORY_PRAYER_META.map((p) => (
                      <span key={p.key}>
                        <strong>{p.label}:</strong> {m.iqomahMinutes[p.key] || 10}m
                      </span>
                    ))}
                  </div>

                  {(m.facilities.length > 0 || m.kajianNote) && (
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {m.facilities.length > 0 && <span>Fasilitas: {m.facilities.join(' · ')}</span>}
                      {m.facilities.length > 0 && m.kajianNote && <span> · </span>}
                      {m.kajianNote && <span className="text-emerald-700 dark:text-emerald-400">{m.kajianNote}</span>}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }
);
