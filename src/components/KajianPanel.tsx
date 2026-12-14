import React, { useEffect, useState } from 'react';
import { Eye, EyeOff, Play, RefreshCw, Trash2 } from 'lucide-react';
import { ISLAMIC_TV_CHANNELS, parseM3uPlaylist, parseYouTubeOrStreamUrl } from '../data/tvChannels';
import type { SavedKajianVideo, TvChannel } from '../types/app';

interface KajianPanelProps {
  activeTvId: string | null;
  deadTvIds: Set<string>;
  onPlayChannel: (ch: TvChannel, serverIdx: number) => void;
  onPlayCustomUrl: (title: string, url: string, idx: number) => void;
  onChannelsLoaded: (channels: TvChannel[]) => void;
  onToast: (msg: string) => void;
}

export const KajianPanel: React.FC<KajianPanelProps> = React.memo(({
  activeTvId,
  deadTvIds,
  onPlayChannel,
  onPlayCustomUrl,
  onChannelsLoaded,
  onToast,
}) => {
  const [subTab, setSubTab] = useState<'tv' | 'yt'>('tv');
  const [channels, setChannels] = useState<TvChannel[]>(() => {
    try {
      const cached = localStorage.getItem('iptvExtraChannelsCache');
      if (cached) {
        const parsed = JSON.parse(cached) as { ts: number; items: TvChannel[] };
        if (Date.now() - parsed.ts < 6 * 3600 * 1000 && Array.isArray(parsed.items)) {
          return [...ISLAMIC_TV_CHANNELS, ...parsed.items];
        }
      }
    } catch {
      // ignore
    }
    return ISLAMIC_TV_CHANNELS;
  });
  const [filterCat, setFilterCat] = useState<'all' | 'haramain' | 'indonesia' | 'global'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [hideDead, setHideDead] = useState(() => localStorage.getItem('hideDeadTv') === 'true');
  const [syncing, setSyncing] = useState(false);

  const [savedVideos, setSavedVideos] = useState<SavedKajianVideo[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('savedKajianVideos') || '[]') as SavedKajianVideo[];
    } catch {
      return [];
    }
  });
  const [ytTitle, setYtTitle] = useState('');
  const [ytUrl, setYtUrl] = useState('');
  const [activeSavedIdx, setActiveSavedIdx] = useState<number | null>(null);

  useEffect(() => {
    onChannelsLoaded(channels);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [channels]);

  const syncIptv = async (silent = false) => {
    if (!silent) setSyncing(true);
    const urls = [
      'https://iptv-org.github.io/iptv/countries/id.m3u',
      'https://iptv-org.github.io/iptv/countries/sa.m3u',
      'https://iptv-org.github.io/iptv/categories/religious.m3u',
    ];
    const existingUrls = new Set(ISLAMIC_TV_CHANNELS.flatMap((c) => c.hls));
    const extras: TvChannel[] = [];

    for (const u of urls) {
      const ctrl = new AbortController();
      const timer = window.setTimeout(() => ctrl.abort(), 6000);
      try {
        const res = await fetch(u, { cache: 'no-store', signal: ctrl.signal });
        if (!res.ok) continue;
        const txt = await res.text();
        for (const item of parseM3uPlaylist(txt)) {
          if (!existingUrls.has(item.hls[0])) {
            existingUrls.add(item.hls[0]);
            extras.push(item);
            if (extras.length >= 10) break;
          }
        }
        if (extras.length >= 10) break;
      } catch {
        // ignore network errors or timeout
      } finally {
        window.clearTimeout(timer);
      }
    }

    if (extras.length > 0) {
      try {
        localStorage.setItem('iptvExtraChannelsCache', JSON.stringify({ ts: Date.now(), items: extras }));
      } catch {
        // ignore
      }
      setChannels([...ISLAMIC_TV_CHANNELS, ...extras]);
    }
    if (!silent) {
      setSyncing(false);
      onToast(extras.length > 0 ? `${extras.length} saluran IPTV tambahan dimuat` : 'Daftar saluran sudah mutakhir');
    }
  };

  const handleAddCustomVideo = () => {
    const raw = ytUrl.trim();
    const parsed = parseYouTubeOrStreamUrl(raw);
    if (!parsed) {
      onToast('Masukkan tautan YouTube atau URL streaming (.m3u8 / .mp4) yang valid.');
      return;
    }
    const title = ytTitle.trim() || (parsed.kind === 'yt' ? 'Kajian YouTube' : 'Stream Kajian');
    const next = [{ title, url: raw }, ...savedVideos];
    setSavedVideos(next);
    localStorage.setItem('savedKajianVideos', JSON.stringify(next));
    setYtTitle('');
    setYtUrl('');
    setActiveSavedIdx(0);
    onPlayCustomUrl(title, raw, 0);
  };

  const q = searchQuery.trim().toLowerCase();
  const filteredChannels = channels.filter((ch) => {
    if (hideDead && deadTvIds.has(ch.id) && ch.id !== activeTvId) return false;
    const catOk = filterCat === 'all' || ch.cat === filterCat;
    const qOk = !q || ch.name.toLowerCase().includes(q) || ch.sub.toLowerCase().includes(q);
    return catOk && qOk;
  });

  return (
    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4 shadow-xs">
      <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 gap-1 max-w-md">
        <button
          type="button"
          onClick={() => setSubTab('tv')}
          className={`min-h-[40px] rounded-lg text-xs font-bold transition-colors ${
            subTab === 'tv'
              ? 'bg-emerald-600 text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          TV Islami Live
        </button>
        <button
          type="button"
          onClick={() => setSubTab('yt')}
          className={`min-h-[40px] rounded-lg text-xs font-bold transition-colors ${
            subTab === 'yt'
              ? 'bg-emerald-600 text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          Kajian &amp; Link Saya
        </button>
      </div>

      {subTab === 'tv' ? (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Mekah, Madinah, Dakwah Indonesia &amp; Dunia
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const next = !hideDead;
                  setHideDead(next);
                  localStorage.setItem('hideDeadTv', String(next));
                }}
                className="min-h-[36px] px-3 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center gap-1.5"
              >
                {hideDead ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                <span>{hideDead ? `Sembunyikan Off (${deadTvIds.size})` : 'Semua'}</span>
              </button>
              <button
                type="button"
                disabled={syncing}
                onClick={() => syncIptv(false)}
                className="min-h-[36px] px-3 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center gap-1.5"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
                <span>{syncing ? 'Sinkron...' : 'Sinkron IPTV'}</span>
              </button>
            </div>
          </div>

          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari channel (misal: Makkah, Madinah, Rodja, Surau)..."
            className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
          />

          <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
            {(
              [
                { id: 'all', label: 'Semua' },
                { id: 'haramain', label: 'Mekah & Madinah' },
                { id: 'indonesia', label: 'Indonesia' },
                { id: 'global', label: 'Islami Dunia' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilterCat(f.id)}
                className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-semibold shrink-0 whitespace-nowrap ${
                  filterCat === f.id
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {filteredChannels.length === 0 ? (
              <div className="col-span-full text-xs text-slate-500 py-4">Saluran tidak ditemukan.</div>
            ) : (
              filteredChannels.map((ch) => {
                const isAct = ch.id === activeTvId;
                const isDead = deadTvIds.has(ch.id) && !isAct;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => {
                      setActiveSavedIdx(null);
                      onPlayChannel(ch, 0);
                    }}
                    className={`p-3.5 rounded-xl border text-left space-y-1.5 transition-colors ${
                      isAct
                        ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500'
                        : isDead
                          ? 'bg-slate-50/40 dark:bg-slate-800/20 border-dashed border-slate-300 dark:border-slate-700 opacity-60'
                          : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-800 hover:border-emerald-500/40'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-slate-500 dark:text-slate-400">{ch.badge}</span>
                      <span
                        className={`font-bold ${
                          isAct
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : isDead
                              ? 'text-rose-500'
                              : 'text-slate-500'
                        }`}
                      >
                        {isAct ? 'Sedang Diputar' : isDead ? 'Offline' : 'LIVE'}
                      </span>
                    </div>
                    <div className="text-sm font-bold text-slate-900 dark:text-slate-100">{ch.name}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">{ch.sub}</div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Tempel tautan YouTube, Playlist YouTube, atau URL Streaming (.m3u8 / .mp4) untuk diputar &amp; disimpan.
          </p>
          <div className="space-y-2">
            <input
              type="text"
              value={ytTitle}
              onChange={(e) => setYtTitle(e.target.value)}
              placeholder="Judul catatan (opsional, misal: Kajian Subuh)"
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
            />
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={ytUrl}
                onChange={(e) => setYtUrl(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAddCustomVideo()}
                placeholder="Link YouTube / .m3u8 / .mp4"
                className="flex-1 min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
              />
              <button
                type="button"
                onClick={handleAddCustomVideo}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shrink-0"
              >
                Putar &amp; Simpan
              </button>
            </div>
          </div>

          <div className="space-y-2 pt-2">
            {savedVideos.length === 0 ? (
              <div className="text-xs text-slate-500">Belum ada tautan kajian tersimpan.</div>
            ) : (
              savedVideos.map((v, idx) => (
                <div
                  key={`${v.url}-${idx}`}
                  className={`flex items-center justify-between gap-2 p-3 rounded-xl border ${
                    activeSavedIdx === idx
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500'
                      : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setActiveSavedIdx(idx);
                      onPlayCustomUrl(v.title, v.url, idx);
                    }}
                    className="flex items-center gap-2 text-left flex-1 min-w-0 text-sm font-semibold text-slate-900 dark:text-slate-100"
                  >
                    <Play className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span className="truncate">{v.title || 'Video Kajian'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const next = savedVideos.filter((_, i) => i !== idx);
                      setSavedVideos(next);
                      localStorage.setItem('savedKajianVideos', JSON.stringify(next));
                      if (activeSavedIdx === idx) setActiveSavedIdx(null);
                    }}
                    className="p-2 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                    aria-label="Hapus video"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
});
