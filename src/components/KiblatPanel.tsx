import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Camera, Compass, ExternalLink, Loader2, LocateFixed, MapPin, ShieldAlert, ShieldCheck, Sun, VideoOff } from 'lucide-react';
import {
  isNativeAndroidApk,
  openExternalUrlSafe,
  startNativeCompassSensor,
  stopNativeCompassSensor,
} from '../utils/notifications';
import { getNextRashdulQiblah } from '../utils/offlinePrayerTimes';
import { calculateSolarPosition } from '../utils/solarQibla';

interface KiblatPanelProps {
  locationName: string;
  lat: number;
  lon: number;
  isApprox: boolean;
  qiblaBearing: number;
  qiblaDistanceKm: number;
  gpsLoading?: boolean;
  onUseGps?: () => void;
  onToast: (msg: string) => void;
}

function getDirName(d: number): string {
  const dirs = ['Utara', 'Timur Laut', 'Timur', 'Tenggara', 'Selatan', 'Barat Daya', 'Barat', 'Barat Laut'];
  return dirs[Math.round(d / 45) % 8];
}

export const KiblatPanel: React.FC<KiblatPanelProps> = React.memo(({
  locationName,
  lat,
  lon,
  isApprox,
  qiblaBearing,
  qiblaDistanceKm,
  gpsLoading = false,
  onUseGps,
  onToast,
}) => {
  const [compassActive, setCompassActive] = useState(false);
  const [heading, setHeading] = useState(0);
  const [accuracyLevel, setAccuracyLevel] = useState<number | null>(null);
  const [usingNativeSensor, setUsingNativeSensor] = useState(false);
  const [statusText, setStatusText] = useState('Sensor belum aktif (mode statis)');
  const [minuteNow, setMinuteNow] = useState(() => Math.floor(Date.now() / 60000));
  const [arOpen, setArOpen] = useState(false);
  const [arError, setArError] = useState('');
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const smoothedHeadingRef = useRef<number | null>(null);
  const hasAbsoluteRef = useRef(false);
  const wasAlignedRef = useRef(false);

  const stopArCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setArOpen(false);
  };

  useEffect(() => {
    const id = window.setInterval(() => setMinuteNow(Math.floor(Date.now() / 60000)), 60000);
    return () => {
      window.clearInterval(id);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!arOpen) return;
    let cancelled = false;
    setArError('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setArError('Perangkat ini belum mendukung akses kamera AR di browser.');
      return;
    }
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false })
      .then((stream) => {
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play().catch(() => {});
        }
      })
      .catch(() => {
        if (!cancelled) {
          setArError('Izin kamera ditolak atau kamera tidak tersedia.');
        }
      });
    return () => {
      cancelled = true;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };
  }, [arOpen]);

  const solar = useMemo(
    () => calculateSolarPosition(new Date(minuteNow * 60000), lat, lon),
    [minuteNow, lat, lon]
  );
  const diffFromSun = ((qiblaBearing - solar.azimuthDeg + 540) % 360) - 180;

  const smoothHeading = (raw: number): number => {
    const normalized = ((raw % 360) + 360) % 360;
    if (smoothedHeadingRef.current === null) {
      smoothedHeadingRef.current = normalized;
      return normalized;
    }
    const prev = smoothedHeadingRef.current;
    const delta = ((normalized - prev + 540) % 360) - 180;
    const next = (prev + delta * 0.24 + 360) % 360;
    smoothedHeadingRef.current = next;
    return next;
  };

  useEffect(() => {
    if (!compassActive) return;

    let nativeRunning = false;
    let listenersAttached = false;

    const onNativeHeading = (e: CustomEvent<{ heading?: number; accuracy?: number }>) => {
      const deg = e.detail?.heading;
      if (typeof deg === 'number' && !Number.isNaN(deg)) {
        setHeading(smoothHeading(deg));
      }
      if (typeof e.detail?.accuracy === 'number') {
        setAccuracyLevel(e.detail.accuracy);
      }
    };

    const handler = (e: DeviceOrientationEvent) => {
      if (e.type === 'deviceorientation' && hasAbsoluteRef.current) return;
      const webkitHeading = (e as unknown as { webkitCompassHeading?: number; webkitCompassAccuracy?: number }).webkitCompassHeading;
      const webkitAcc = (e as unknown as { webkitCompassAccuracy?: number }).webkitCompassAccuracy;
      let h: number | null = null;
      if (typeof webkitHeading === 'number' && !Number.isNaN(webkitHeading)) {
        h = webkitHeading;
        if (typeof webkitAcc === 'number') {
          setAccuracyLevel(webkitAcc <= 15 ? 3 : webkitAcc <= 35 ? 2 : 1);
        }
      } else if (e.alpha !== null && !Number.isNaN(e.alpha)) {
        const screenAngle = window.screen.orientation?.angle || 0;
        h = 360 - e.alpha + screenAngle;
        if (e.type === 'deviceorientationabsolute' || e.absolute === true) {
          hasAbsoluteRef.current = true;
        }
      }
      if (h !== null && !Number.isNaN(h)) {
        setHeading(smoothHeading(h));
      }
    };

    const attachSensors = () => {
      if (listenersAttached) return;
      listenersAttached = true;
      nativeRunning = isNativeAndroidApk() && startNativeCompassSensor();
      setUsingNativeSensor(nativeRunning);
      window.addEventListener('androidCompassHeading', onNativeHeading as EventListener);
      window.addEventListener('deviceorientationabsolute', handler as EventListener, true);
      window.addEventListener('deviceorientation', handler, true);
    };

    const detachSensors = () => {
      if (!listenersAttached) return;
      listenersAttached = false;
      if (nativeRunning) {
        stopNativeCompassSensor();
        nativeRunning = false;
      }
      setUsingNativeSensor(false);
      window.removeEventListener('androidCompassHeading', onNativeHeading as EventListener);
      window.removeEventListener('deviceorientationabsolute', handler as EventListener, true);
      window.removeEventListener('deviceorientation', handler, true);
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        detachSensors();
      } else if (document.visibilityState === 'visible') {
        attachSensors();
      }
    };

    if (document.visibilityState !== 'hidden') {
      attachSensors();
    }
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      detachSensors();
    };
  }, [compassActive]);

  const startCompass = async () => {
    if (isNativeAndroidApk()) {
      setCompassActive(true);
      setStatusText('Menggunakan sensor magnetik Android...');
      return;
    }
    if (typeof DeviceOrientationEvent === 'undefined') {
      onToast('Perangkat atau browser ini tidak mendukung sensor kompas.');
      return;
    }
    const isIOS =
      /iPad|iPhone|iPod/.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const reqPerm = (DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> })
      .requestPermission;
    if (isIOS && typeof reqPerm === 'function') {
      try {
        const res = await reqPerm();
        if (res !== 'granted') {
          onToast('Izin sensor kompas ditolak.');
          return;
        }
      } catch {
        onToast('Sensor kompas memerlukan koneksi HTTPS di perangkat iOS.');
        return;
      }
    }
    setCompassActive(true);
    setStatusText('Menunggu bacaan sensor magnetik...');
  };

  const stopCompass = () => {
    setCompassActive(false);
    smoothedHeadingRef.current = null;
    hasAbsoluteRef.current = false;
    wasAlignedRef.current = false;
    setAccuracyLevel(null);
    setHeading(0);
    setStatusText('Sensor dimatikan (mode statis)');
  };

  const diff = ((qiblaBearing - heading + 540) % 360) - 180;
  const aligned = compassActive && Math.abs(diff) <= 4.5;
  const computedStatus = !compassActive
    ? statusText
    : aligned
      ? 'Perangkat tepat menghadap ke arah Kiblat'
      : `Putar ${Math.abs(Math.round(diff))}° ${diff > 0 ? 'ke kanan' : 'ke kiri'}`;

  useEffect(() => {
    if (aligned && !wasAlignedRef.current) {
      if ('vibrate' in navigator) navigator.vibrate([40, 30, 40]);
    }
    wasAlignedRef.current = aligned;
  }, [aligned]);

  const ticks = useMemo(() => {
    const arr: Array<{ angle: number; major: boolean }> = [];
    for (let a = 0; a < 360; a += 15) {
      arr.push({ angle: a, major: a % 45 === 0 });
    }
    return arr;
  }, []);

  const accuracyBadge = useMemo(() => {
    if (!compassActive || accuracyLevel === null) return null;
    if (accuracyLevel >= 3) {
      return {
        ok: true,
        label: usingNativeSensor ? 'Sensor Android · Akurasi Tinggi' : 'Sensor Magnetik · Akurasi Tinggi',
      };
    }
    if (accuracyLevel === 2) {
      return { ok: true, label: 'Akurasi Sedang · Jauhkan dari benda logam' };
    }
    return { ok: false, label: 'Perlu kalibrasi: gerakkan HP membentuk angka 8' };
  }, [accuracyLevel, compassActive, usingNativeSensor]);

  const mapsUrl = `https://www.google.com/maps/dir/?api=1&origin=${lat},${lon}&destination=21.422487,39.826206`;
  const nearestMosqueUrl = `https://www.google.com/maps/search/masjid+terdekat/@${lat},${lon},15z`;

  return (
    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-6 space-y-5 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">Arah Kiblat</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Kompas magnetik presisi menghadap Masjidil Haram, Makkah
          </p>
        </div>
        <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
          Ka&apos;bah · 21.42° LU, 39.83° BT
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        {/* Compass Stage */}
        <div className="lg:col-span-6 flex flex-col items-center text-center gap-3.5">
          {arOpen ? (
            <div className="relative w-full max-w-sm aspect-[3/4] rounded-2xl overflow-hidden bg-slate-950 border border-slate-800 shadow-lg">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover"
              />
              {arError ? (
                <div className="absolute inset-0 flex flex-col items-center justify-center p-5 text-center bg-slate-950/90 text-slate-200 gap-3">
                  <VideoOff className="w-8 h-8 text-rose-400" />
                  <p className="text-xs leading-relaxed">{arError}</p>
                  <button
                    type="button"
                    onClick={stopArCamera}
                    className="min-h-[38px] px-4 py-1.5 rounded-xl bg-slate-800 text-xs font-semibold text-white"
                  >
                    Kembali ke Kompas Biasa
                  </button>
                </div>
              ) : (
                <>
                  {/* AR Top Bearing Bar */}
                  <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-950/75 backdrop-blur-xs text-white text-xs">
                    <span className="font-mono font-bold tabular-nums">
                      Kiblat {qiblaBearing.toFixed(1)}°
                    </span>
                    <span
                      className={`font-semibold ${
                        aligned ? 'text-emerald-400' : 'text-amber-300'
                      }`}
                    >
                      {compassActive
                        ? aligned
                          ? 'Lurus ke Ka’bah'
                          : `${Math.abs(Math.round(diff))}° ke ${diff > 0 ? 'Kanan ➔' : 'Kiri ⬅'}`
                        : 'Aktifkan kompas untuk arah gerak'}
                    </span>
                  </div>

                  {/* Center Target Crosshair */}
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <div
                      className={`w-36 h-36 rounded-2xl border-2 flex flex-col items-center justify-center transition-colors ${
                        aligned
                          ? 'border-emerald-400 bg-emerald-500/20 shadow-lg shadow-emerald-500/20'
                          : 'border-amber-300/80 bg-slate-950/25'
                      }`}
                    >
                      <div className="w-8 h-8 rounded bg-slate-950/90 border-2 border-amber-400 flex items-center justify-center text-[10px] font-bold text-amber-300">
                        🕋
                      </div>
                      <span className="mt-2 text-[11px] font-bold text-white drop-shadow">
                        {aligned ? 'TEPAT KIBLAT' : `${qiblaBearing.toFixed(0)}° ${getDirName(qiblaBearing)}`}
                      </span>
                    </div>
                  </div>

                  <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2">
                    <span className="px-2.5 py-1 rounded-lg bg-slate-950/75 text-[11px] text-slate-200 font-mono tabular-nums">
                      HP: {Math.round(heading)}° · {Math.round(qiblaDistanceKm).toLocaleString('id-ID')} km
                    </span>
                    <button
                      type="button"
                      onClick={stopArCamera}
                      className="min-h-[36px] px-3 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold flex items-center gap-1"
                    >
                      <VideoOff className="w-3.5 h-3.5" />
                      <span>Tutup AR</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          ) : (
            <div
              className={`relative w-64 h-64 sm:w-72 sm:h-72 rounded-full transition-shadow duration-500 ${
                aligned
                  ? 'qibla-aligned-glow ring-4 ring-emerald-500/45'
                  : 'shadow-md'
              }`}
            >
            <div
              aria-hidden="true"
              className={`absolute -top-2.5 left-1/2 -translate-x-1/2 w-0 h-0 border-l-[10px] border-l-transparent border-r-[10px] border-r-transparent border-t-[13px] z-10 ${
                aligned ? 'border-t-emerald-400' : 'border-t-emerald-500'
              }`}
            />
            <svg
              viewBox="0 0 200 200"
              className="w-full h-full transition-transform duration-300 ease-out will-change-transform"
              style={{ transform: `rotate(${compassActive ? -heading : 0}deg)` }}
            >
              <circle
                cx="100"
                cy="100"
                r="94"
                fill="#0f172a"
                stroke={aligned ? '#10b981' : '#334155'}
                strokeWidth={aligned ? '4.5' : '3.5'}
              />
              <circle cx="100" cy="100" r="70" fill="none" stroke="#1e293b" strokeWidth="1" strokeDasharray="3 4" />
              {ticks.map((t) => (
                <line
                  key={t.angle}
                  x1="100"
                  y1={t.major ? '9' : '11'}
                  x2="100"
                  y2={t.major ? '16' : '15'}
                  stroke={t.major ? '#64748b' : '#334155'}
                  strokeWidth={t.major ? '1.8' : '1'}
                  transform={`rotate(${t.angle} 100 100)`}
                />
              ))}
              <text x="100" y="30" textAnchor="middle" fill="#ef4444" fontSize="13" fontWeight="bold">
                U
              </text>
              <text x="174" y="104" textAnchor="middle" fill="#94a3b8" fontSize="11" fontWeight="bold">
                T
              </text>
              <text x="100" y="180" textAnchor="middle" fill="#94a3b8" fontSize="11" fontWeight="bold">
                S
              </text>
              <text x="26" y="104" textAnchor="middle" fill="#94a3b8" fontSize="11" fontWeight="bold">
                B
              </text>
              <g transform={`rotate(${qiblaBearing} 100 100)`}>
                <line
                  x1="100"
                  y1="100"
                  x2="100"
                  y2="34"
                  stroke={aligned ? '#34d399' : '#f59e0b'}
                  strokeWidth="4"
                  strokeLinecap="round"
                />
                <polygon points="100,20 92,38 108,38" fill={aligned ? '#34d399' : '#f59e0b'} />
                <rect
                  x="93"
                  y="42"
                  width="14"
                  height="14"
                  rx="2"
                  fill="#111827"
                  stroke={aligned ? '#34d399' : '#f59e0b'}
                  strokeWidth="2"
                />
              </g>
              {solar.isDaylight && (
                <g transform={`rotate(${solar.azimuthDeg} 100 100)`}>
                  <line
                    x1="100"
                    y1="100"
                    x2="100"
                    y2="34"
                    stroke="#fbbf24"
                    strokeWidth="1.5"
                    strokeDasharray="3 3"
                    opacity="0.7"
                  />
                  <circle cx="100" cy="24" r="6" fill="#f59e0b" stroke="#fef3c7" strokeWidth="1.5" />
                </g>
              )}
              <circle cx="100" cy="100" r="6" fill="#f8fafc" />
            </svg>
          </div>
          )}

          {compassActive && (
            <div className="font-mono text-xs font-bold tabular-nums text-slate-600 dark:text-slate-300">
              Azimuth Perangkat: {Math.round(heading)}° ({getDirName(heading)})
            </div>
          )}

          {accuracyBadge && (
            <div
              className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                accuracyBadge.ok
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-amber-700 dark:text-amber-400'
              }`}
            >
              {accuracyBadge.ok ? (
                <ShieldCheck className="w-4 h-4 shrink-0" />
              ) : (
                <ShieldAlert className="w-4 h-4 shrink-0" />
              )}
              <span>{accuracyBadge.label}</span>
            </div>
          )}

          <div
            className={`px-4 py-2 rounded-xl text-xs font-semibold ${
              aligned
                ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-400'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
            }`}
          >
            {computedStatus}
          </div>
        </div>

        {/* Telemetry & Actions Column */}
        <div className="lg:col-span-6 space-y-4">
          <div className="rounded-xl bg-slate-50/90 dark:bg-slate-800/45 border border-slate-200/80 dark:border-slate-800 p-4 space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Sudut Kiblat</div>
                <div className="font-mono text-lg sm:text-xl font-extrabold text-amber-600 dark:text-amber-400 tabular-nums mt-0.5">
                  {qiblaBearing.toFixed(1)}°
                </div>
                <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {getDirName(qiblaBearing)}
                </div>
              </div>
              <div>
                <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Jarak ke Ka&apos;bah</div>
                <div className="font-mono text-lg sm:text-xl font-extrabold text-emerald-700 dark:text-emerald-400 tabular-nums mt-0.5">
                  ~{Math.round(qiblaDistanceKm).toLocaleString('id-ID')} km
                </div>
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Garis Geodesik</div>
              </div>
            </div>

            <div className="pt-2.5 border-t border-slate-200/80 dark:border-slate-700/70 space-y-1 text-xs sm:text-sm">
              <div className="text-slate-600 dark:text-slate-300">
                Lokasi: <strong className="text-slate-900 dark:text-white">{locationName}</strong>
              </div>
              <div className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                Koordinat: {lat.toFixed(4)}, {lon.toFixed(4)}
                {isApprox ? ' (perkiraan)' : ''}
              </div>
            </div>
          </div>

          <div className="rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/60 p-3.5 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                <Sun className="w-3.5 h-3.5" />
                <span>Panduan Matahari (Tanpa Kompas)</span>
              </span>
              <span className="font-mono text-[11px] font-semibold text-amber-700 dark:text-amber-400 tabular-nums">
                Matahari {solar.azimuthDeg.toFixed(0)}° ({getDirName(solar.azimuthDeg)})
              </span>
            </div>
            <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
              {solar.isDaylight
                ? `Matahari sedang berada di ketinggian ${solar.elevationDeg.toFixed(0)}°. Menghadap ke matahari, arah Kiblat berada ${Math.abs(Math.round(diffFromSun))}° ke ${diffFromSun >= 0 ? 'kanan' : 'kiri'} Anda.`
                : 'Saat ini matahari telah terbenam (malam). Gunakan sensor kompas di atas atau arah barat-barat laut sesuai lokasi Anda.'}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {!compassActive ? (
              <button
                type="button"
                onClick={startCompass}
                className="min-h-[44px] px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                <Compass className="w-4 h-4" />
                <span>Aktifkan Kompas</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={stopCompass}
                className="min-h-[44px] px-4 py-2.5 rounded-xl bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                <Compass className="w-4 h-4" />
                <span>Matikan Sensor</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                if (arOpen) {
                  stopArCamera();
                } else {
                  setArOpen(true);
                  if (!compassActive) void startCompass();
                }
              }}
              className={`min-h-[44px] px-4 py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-colors ${
                arOpen
                  ? 'bg-amber-600 hover:bg-amber-700 text-white'
                  : 'bg-sky-50 dark:bg-sky-950/50 hover:bg-sky-100 dark:hover:bg-sky-900/60 text-sky-800 dark:text-sky-300 border border-sky-200 dark:border-sky-800/70'
              }`}
            >
              {arOpen ? <VideoOff className="w-4 h-4" /> : <Camera className="w-4 h-4" />}
              <span>{arOpen ? 'Tutup Kamera AR' : 'Mode Kamera (AR)'}</span>
            </button>
            {onUseGps && (
              <button
                type="button"
                disabled={gpsLoading}
                onClick={onUseGps}
                className="min-h-[44px] px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-60 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700 text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                {gpsLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <LocateFixed className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                )}
                <span>{gpsLoading ? 'Mencari GPS...' : 'Perbarui GPS'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => openExternalUrlSafe(nearestMosqueUrl)}
              className="min-h-[44px] px-4 py-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/50 hover:bg-amber-100 dark:hover:bg-amber-900/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/70 text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              <MapPin className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <span>Masjid Terdekat</span>
            </button>
            <button
              type="button"
              onClick={() => openExternalUrlSafe(mapsUrl)}
              className="min-h-[44px] px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700 text-sm font-semibold flex items-center justify-center gap-2 transition-colors sm:col-span-2"
            >
              <ExternalLink className="w-4 h-4 text-sky-600 dark:text-sky-400" />
              <span>Buka Peta Arah Ka&apos;bah di Google Maps</span>
            </button>
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Di APK Android, kompas membaca langsung sensor magnetik perangkat dengan kompensasi rotasi layar. Gerakkan HP
            membentuk angka 8 bila arah terasa melenceng.
          </p>

          {(() => {
            const rq = getNextRashdulQiblah(new Date());
            return (
              <div className="rounded-xl surface-subtle border border-amber-200/80 dark:border-amber-800/60 p-3.5 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-amber-800 dark:text-amber-300">
                    <Sun className="w-4 h-4 shrink-0" />
                    <span>Rashdul Qiblah (Bayangan Ka&apos;bah)</span>
                  </div>
                  <span className="text-[11px] font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                    {rq.isToday ? 'Hari Ini!' : `${rq.daysUntil} hari lagi`}
                  </span>
                </div>
                <div className="text-xs text-slate-700 dark:text-slate-200">
                  Berikutnya: <strong>{rq.label}</strong> · {rq.timeWib} / {rq.timeWita} / {rq.timeWit}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                  Pada saat itu matahari berada tepat di atas Ka&apos;bah. Tancapkan tongkat tegak lurus di tempat terbuka — arah bayangannya menuju tepat ke kiblat (arah berlawanan matahari untuk Indonesia).
                </p>
              </div>
            );
          })()}
        </div>
      </div>
    </div>
  );
});
