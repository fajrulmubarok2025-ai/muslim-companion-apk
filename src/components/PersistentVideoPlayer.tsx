import React, { useEffect, useRef, useState } from 'react';
import Hls from 'hls.js';
import { ArrowLeftRight, ExternalLink, Maximize2, RefreshCw, X } from 'lucide-react';
import type { ActiveStreamSource } from '../types/app';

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
  const [errorBox, setErrorBox] = useState<{ title: string; msg: string; externalUrl?: string } | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const hlsRef = useRef<Hls | null>(null);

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
    if (isM3u8 && Hls.isSupported()) {
      const hls = new Hls({ enableWorker: true, lowLatencyMode: true });
      hlsRef.current = hls;
      hls.loadSource(url);
      hls.attachMedia(vid);
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        if (!cancelled) vid.play().catch(() => {});
      });
      hls.on(Hls.Events.ERROR, (_e, data) => {
        if (data?.fatal) handleFail();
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
          ? `fixed bottom-20 lg:bottom-4 ${miniLeft ? 'left-3 lg:left-64' : 'right-3 lg:right-4'} w-60 z-40 rounded-xl overflow-hidden bg-slate-900 border border-emerald-500 shadow-2xl`
          : 'rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 space-y-3'
      }
    >
      {isMini ? (
        <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 bg-slate-950 text-white text-xs">
          <span className="font-semibold truncate">{stream.title}</span>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setMiniLeft((v) => !v)}
              title="Geser posisi"
              className="p-1 rounded hover:bg-slate-800"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onExpandToKajian}
              title="Buka tab Kajian"
              className="p-1 rounded hover:bg-slate-800"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onClose}
              title="Tutup video"
              className="p-1 rounded text-rose-400 hover:bg-slate-800"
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
          <div className="flex items-center gap-1.5 shrink-0">
            {totalServers > 1 && (
              <button
                type="button"
                onClick={onSwitchServer}
                className="min-h-[36px] px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-semibold flex items-center gap-1"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Server</span>
              </button>
            )}
            {externalUrl && /^https?:\/\//i.test(externalUrl) && (
              <a
                href={externalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[36px] px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-semibold flex items-center gap-1"
              >
                <ExternalLink className="w-3 h-3" />
                <span>Eksternal</span>
              </a>
            )}
            <button
              type="button"
              onClick={onClose}
              className="min-h-[36px] px-2.5 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 text-xs font-semibold"
            >
              Tutup
            </button>
          </div>
        </div>
      )}

      <div className="w-full aspect-video bg-slate-950 rounded-xl overflow-hidden flex items-center justify-center">
        {errorBox ? (
          <div className="p-4 text-center space-y-2">
            <div className="text-sm font-bold text-amber-400">{errorBox.title}</div>
            <p className="text-xs text-slate-300 max-w-sm mx-auto">{errorBox.msg}</p>
            <div className="flex justify-center gap-2 pt-1">
              {totalServers > 1 && (
                <button
                  type="button"
                  onClick={onSwitchServer}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
                >
                  Coba Server Lain
                </button>
              )}
              {errorBox.externalUrl && (
                <a
                  href={errorBox.externalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-200 text-xs font-semibold"
                >
                  Buka Eksternal
                </a>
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
