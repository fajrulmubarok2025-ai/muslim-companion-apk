import React, { useEffect, useRef, useState } from 'react';
import type Hls from 'hls.js';
import { ArrowLeftRight, ExternalLink, Headphones, Maximize2, RefreshCw, Timer, X } from 'lucide-react';
import type { ActiveStreamSource } from '../types/app';
import { openExternalUrlSafe } from '../utils/notifications';

interface PersistentVideoPlayerProps {
  stream: ActiveStreamSource | null;
  isMini: boolean;
  onExpandToKajian: () => void;
  onClose: () => void;
  onSwitchServer: () => void;
  onFallbackNextServer: (channelId: string, nextIdx: number) => void;
  onMarkDead: (channelId: string) => void;
  onClearDead: (channelId: string) => void;
}

export const PersistentVideoPlayer: React.FC<PersistentVideoPlayerProps> = React.memo(({
  stream,
  isMini,
  onExpandToKajian,
  onClose,
  onSwitchServer,
  onFallbackNextServer,
  onMarkDead,
  onClearDead,
}) => {
  const [miniLeft, setMiniLeft] = useState(false);
  const [audioOnly, setAudioOnly] = useState(false);
  const [sleepMinutesLeft, setSleepMinutesLeft] = useState<number | null>(null);
  const [errorBox, setErrorBox] = useState<{ title: string; msg: string; externalUrl?: string } | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const hlsRef = useRef<Hls | null>(null);

  useEffect(() => {
    if (!stream) {
      setAudioOnly(false);
      setSleepMinutesLeft(null);
    }
  }, [stream]);

  useEffect(() => {
    if (sleepMinutesLeft === null) return;
    if (sleepMinutesLeft <= 0) {
      setSleepMinutesLeft(null);
      onClose();
      return;
    }
    const id = window.setTimeout(() => {
      setSleepMinutesLeft((m) => (m !== null ? m - 1 : null));
    }, 60000);
    return () => window.clearTimeout(id);
  }, [sleepMinutesLeft, onClose]);

  useEffect(() => {
    if (hlsRef.current) {
      try {
        hlsRef.current.destroy();
      } catch {
        // ignore
      }
      hlsRef.current = null;
    }
    setErrorBox(null);

    if (!stream || stream.type !== 'hls' || !stream.url) return;

    const url = stream.url;
    const ch = stream.channelObj;
    const serverIdx = stream.serverIdx ?? 0;

    if (window.location.protocol === 'https:' && /^http:\/\//i.test(url)) {
      const total = ch ? ch.hls.length + (ch.ytId ? 1 : 0) : 1;
      if (ch && serverIdx + 1 < total) {
        onFallbackNextServer(ch.id, serverIdx + 1);
        return;
      }
      setErrorBox({
        title: `Siaran "${stream.title}" Butuh Koneksi HTTPS`,
        msg: 'Browser memblokir stream HTTP biasa di halaman HTTPS. Gunakan tombol Eksternal.',
        externalUrl: ch?.watchUrl || url,
      });
      return;
    }

    const vid = videoRef.current;
    if (!vid) return;

    let cancelled = false;
    let handledFail = false;

    const handleFail = () => {
      if (cancelled || handledFail) return;
      handledFail = true;
      if (ch) {
        const total = ch.hls.length + (ch.ytId ? 1 : 0);
        if (serverIdx + 1 < total) {
          onFallbackNextServer(ch.id, serverIdx + 1);
          return;
        }
        onMarkDead(ch.id);
      }
      setErrorBox({
        title: `Siaran "${stream.title}" Belum Tersambung`,
        msg: 'Stream sedang offline, lambat, atau diblokir CORS oleh jaringan saat ini.',
        externalUrl: ch?.watchUrl || url,
      });
    };

    const handleSuccess = () => {
      if (cancelled) return;
      if (ch) onClearDead(ch.id);
    };

    const timeout = setTimeout(handleFail, 12000);
    vid.addEventListener('playing', handleSuccess, { once: true });
    vid.addEventListener('canplay', handleSuccess, { once: true });
    vid.addEventListener('error', handleFail, { once: true });

    const isM3u8 = /\.m3u8(\?|$)/i.test(url);
    if (isM3u8) {
      void import('hls.js')
        .then(({ default: HlsLib }) => {
          if (cancelled || !videoRef.current) return;
          if (HlsLib.isSupported()) {
            const hls = new HlsLib({ enableWorker: true, lowLatencyMode: true });
            hlsRef.current = hls;
            hls.loadSource(url);
            hls.attachMedia(videoRef.current);
            hls.on(HlsLib.Events.MANIFEST_PARSED, () => {
              if (!cancelled) videoRef.current?.play().catch(() => {});
            });
            hls.on(HlsLib.Events.ERROR, (_e, data) => {
              if (data?.fatal) handleFail();
            });
          } else {
            videoRef.current.src = url;
            videoRef.current.play().catch(() => {});
          }
        })
        .catch(() => {
          if (cancelled) return;
          vid.src = url;
          vid.play().catch(() => {});
        });
    } else {
      vid.src = url;
      vid.play().catch(() => {});
    }

    return () => {
      cancelled = true;
      clearTimeout(timeout);
      if (hlsRef.current) {
        try {
          hlsRef.current.destroy();
        } catch {
          // ignore
        }
        hlsRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stream]);

  if (!stream) return null;

  const ch = stream.channelObj;
  const totalServers = ch ? ch.hls.length + (ch.ytId ? 1 : 0) : 0;
  const externalUrl =
    ch?.watchUrl ||
    (stream.listId
      ? `https://www.youtube.com/playlist?list=${encodeURIComponent(stream.listId)}`
      : stream.ytId
        ? `https://www.youtube.com/watch?v=${encodeURIComponent(stream.ytId)}`
        : stream.url);

  let ytEmbedSrc = '';
  if (stream.type === 'yt') {
    const params = ['autoplay=1', 'playsinline=1', 'rel=0'];
    if (stream.listId && !stream.ytId) {
      ytEmbedSrc = `https://www.youtube-nocookie.com/embed/videoseries?list=${encodeURIComponent(stream.listId)}&${params.join('&')}`;
    } else {
      if (stream.listId) params.push(`list=${encodeURIComponent(stream.listId)}`);
      ytEmbedSrc = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(stream.ytId || '')}?${params.join('&')}`;
    }
  }

  return (
    <div
      className={
        isMini
          ? `fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))] lg:bottom-4 ${miniLeft ? 'left-3 lg:left-64' : 'right-3 lg:right-4'} w-60 z-40 rounded-xl overflow-hidden bg-slate-900 border border-emerald-500 shadow-2xl`
          : 'rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 space-y-3'
      }
    >
      {isMini ? (
        <div className="flex items-center justify-between gap-1.5 px-2.5 py-1.5 bg-slate-950 text-white text-xs">
          <span className="font-semibold truncate">{stream.title}</span>
          <div className="flex items-center gap-0.5 shrink-0">
            <button
              type="button"
              onClick={() => setMiniLeft((v) => !v)}
              title="Geser posisi"
              aria-label="Geser posisi pemutar mini"
              className="min-h-[32px] min-w-[32px] flex items-center justify-center rounded-lg hover:bg-slate-800 transition-colors"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onExpandToKajian}
              title="Buka tab Kajian"
              aria-label="Perbesar pemutar ke tab Kajian"
              className="min-h-[32px] min-w-[32px] flex items-center justify-center rounded-lg hover:bg-slate-800 transition-colors"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onClose}
              title="Tutup video"
              aria-label="Tutup pemutar video"
              className="min-h-[32px] min-w-[32px] flex items-center justify-center rounded-lg text-rose-400 hover:bg-slate-800 transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            {stream.liveBadge && (
              <span className="text-[11px] font-bold text-rose-600 dark:text-rose-400 shrink-0">LIVE</span>
            )}
            <span className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
              {stream.title}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setAudioOnly((v) => !v)}
              aria-pressed={audioOnly}
              className={`min-h-[38px] px-3 py-1 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                audioOnly
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200'
              }`}
            >
              <Headphones className="w-3.5 h-3.5" />
              <span>Audio Saja</span>
            </button>
            <div className="inline-flex items-center gap-1 rounded-xl bg-slate-100 dark:bg-slate-800 px-2 min-h-[38px]">
              <Timer className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
              <select
                aria-label="Timer tidur kajian"
                value={sleepMinutesLeft === null ? '0' : String(sleepMinutesLeft)}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setSleepMinutesLeft(v > 0 ? v : null);
                }}
                className="bg-transparent text-xs font-semibold text-slate-800 dark:text-slate-200 focus:outline-none"
              >
                <option value="0">Timer: Off</option>
                <option value="15">15 mnt</option>
                <option value="30">30 mnt</option>
                <option value="60">60 mnt</option>
              </select>
            </div>
            {totalServers > 1 && (
              <button
                type="button"
                onClick={onSwitchServer}
                className="min-h-[38px] px-3 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Server</span>
              </button>
            )}
            {externalUrl && /^https?:\/\//i.test(externalUrl) && (
              <button
                type="button"
                onClick={() => openExternalUrlSafe(externalUrl)}
                className="min-h-[38px] px-3 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Eksternal</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="min-h-[38px] px-3 py-1 rounded-xl bg-rose-50 dark:bg-rose-950/60 hover:bg-rose-100 dark:hover:bg-rose-900/50 text-rose-600 dark:text-rose-400 text-xs font-semibold transition-colors"
            >
              Tutup
            </button>
          </div>
        </div>
      )}

      {!isMini && audioOnly && !errorBox && (
        <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
              <Headphones className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-emerald-700 dark:text-emerald-300">
                Mode Audio Saja Aktif
                {sleepMinutesLeft !== null ? ` · Tutup otomatis dalam ${sleepMinutesLeft} mnt` : ''}
              </div>
              <div className="text-xs text-slate-600 dark:text-slate-300 truncate">{stream.title}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setAudioOnly(false)}
            className="min-h-[34px] px-3 rounded-lg bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-800 text-xs font-semibold text-emerald-700 dark:text-emerald-300 shrink-0"
          >
            Tampilkan Video
          </button>
        </div>
      )}

      <div
        className={
          !isMini && audioOnly && !errorBox
            ? 'h-0 overflow-hidden opacity-0 pointer-events-none'
            : 'w-full aspect-video bg-slate-950 rounded-xl overflow-hidden flex items-center justify-center'
        }
      >
        {errorBox ? (
          <div className="p-4 text-center space-y-2.5">
            <div className="text-sm font-bold text-amber-400">{errorBox.title}</div>
            <p className="text-xs text-slate-300 max-w-sm mx-auto">{errorBox.msg}</p>
            <div className="flex flex-wrap justify-center gap-2 pt-1">
              {totalServers > 1 && (
                <button
                  type="button"
                  onClick={onSwitchServer}
                  className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors"
                >
                  Coba Server Lain
                </button>
              )}
              {errorBox.externalUrl && (
                <button
                  type="button"
                  onClick={() => openExternalUrlSafe(errorBox.externalUrl!)}
                  className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Buka Eksternal</span>
                </button>
              )}
            </div>
          </div>
        ) : stream.type === 'yt' ? (
          <iframe
            src={ytEmbedSrc}
            title={stream.title}
            className="w-full h-full border-0"
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
          />
        ) : (
          <video ref={videoRef} controls autoPlay playsInline preload="auto" className="w-full h-full bg-black" />
        )}
      </div>
    </div>
  );
});
