import type { TvChannel } from '../types/app';

export const ISLAMIC_TV_CHANNELS: TvChannel[] = [
  {
    id: 'makkah',
    name: 'Makkah Live TV',
    cat: 'haramain',
    badge: 'Mekah',
    sub: 'Siaran langsung Masjidil Haram (Saudi Quran TV)',
    hls: [
      'https://cdn-globecast.akamaized.net/live/eds/saudi_quran/hls_roku/index.m3u8',
      'https://cdnamd-hls-globecast.akamaized.net/live/ramdisk/saudi_quran/hls1/saudi_quran.m3u8',
      'https://media2.streambrothers.com:1936/8122/8122/playlist.m3u8',
    ],
    watchUrl: 'https://www.youtube.com/@SaudiQuranTv/live',
  },
  {
    id: 'madinah',
    name: 'Madinah Live TV',
    cat: 'haramain',
    badge: 'Madinah',
    sub: 'Siaran langsung Masjid Nabawi (Saudi Sunnah TV)',
    hls: [
      'https://cdn-globecast.akamaized.net/live/eds/saudi_sunnah/hls_roku/index.m3u8',
      'https://cdnamd-hls-globecast.akamaized.net/live/ramdisk/saudi_sunnah/hls_roku/index.m3u8',
    ],
    watchUrl: 'https://www.youtube.com/@SaudiSunnahTv/live',
  },
  {
    id: 'rodja-tv',
    name: 'Rodja TV Live',
    cat: 'indonesia',
    badge: 'Indonesia',
    sub: 'Kajian Islam Ilmiah • Cileungsi',
    hls: [
      'https://rodjatv.com/rodjatv/live.m3u8',
      'https://cdn-telkomsel-01.akamaized.net/Content/HLS/Live/channel(6f7158e4-f151-45dd-874f-e02c15c7cd4b)/index.m3u8',
    ],
    watchUrl: 'https://www.rodja.tv/',
  },
  {
    id: 'surau-tv',
    name: 'Surau TV Live',
    cat: 'indonesia',
    badge: 'Indonesia',
    sub: 'Dakwah & Kajian Islam Nusantara',
    hls: [
      'https://surau-tv-rtmp-surautv.ltjafv.easypanel.host/hls/surautv.m3u8',
      'https://h1.intechmedia.net/intech/ch3.m3u8',
    ],
    watchUrl: 'https://surautv.id/',
  },
  {
    id: 'insan-tv',
    name: 'Insan TV Live',
    cat: 'indonesia',
    badge: 'Indonesia',
    sub: 'Saluran Keluarga & Dakwah Indonesia',
    hls: ['https://h1.intechmedia.net/intech/ch1.m3u8'],
    watchUrl: 'https://insantv.com/',
  },
  {
    id: 'ashiil-tv',
    name: 'Ashiil TV Live',
    cat: 'indonesia',
    badge: 'Indonesia',
    sub: 'Kajian & Edukasi Islam Indonesia',
    hls: ['https://h1.intechmedia.net/intech/ch2.m3u8'],
    watchUrl: 'https://famelack.com/tv/id',
  },
  {
    id: 'alwafa-tv',
    name: 'Al Wafa Tarim',
    cat: 'indonesia',
    badge: 'Nusantara',
    sub: 'Majelis Ilmu & Dakwah Tarim',
    hls: ['https://ammedia.siar.us/ammedia/live/playlist.m3u8'],
    watchUrl: 'https://famelack.com/tv/id',
  },
  {
    id: 'iqraa-ar',
    name: 'Iqraa TV (Arab)',
    cat: 'global',
    badge: 'Arab',
    sub: 'Kajian & Program Islam Internasional',
    hls: ['https://playlist.fasttvcdn.com/pl/dlkqw1ftuvuuzkcb4pxdcg/Iqraafasttv1/playlist.m3u8'],
    watchUrl: 'https://famelack.com/tv/sa',
  },
  {
    id: 'huda-tv',
    name: 'Huda TV',
    cat: 'global',
    badge: 'Global',
    sub: 'Siaran Edukasi Islam Internasional',
    hls: ['https://cdn.bestream.io:19360/elfaro1/elfaro1.m3u8'],
    watchUrl: 'https://famelack.com/tv/sa',
  },
  {
    id: 'peace-tv',
    name: 'Peace TV',
    cat: 'global',
    badge: 'Global',
    sub: 'Ceramah & Dakwah Global',
    hls: ['https://dzkyvlfyge.erbvr.com/PeaceTvUrdu/index.m3u8'],
    watchUrl: 'https://famelack.com/tv/sa',
  },
  {
    id: 'madani-tv',
    name: 'Madani Channel',
    cat: 'global',
    badge: 'Global',
    sub: 'Program Dakwah & Tilawah 24 Jam',
    hls: ['https://vodzong.mjunoon.tv:8087/streamtest/Madni-121/playlist.m3u8'],
    watchUrl: 'https://famelack.com/tv/sa',
  },
];

export function parseM3uPlaylist(text: string): TvChannel[] {
  const lines = text.split(/\r?\n/);
  const items: TvChannel[] = [];
  const requireHttps = window.location.protocol === 'https:';
  let pendingTitle = '';
  let pendingGroup = '';

  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    if (line.startsWith('#EXTINF:')) {
      const gm = line.match(/group-title="([^"]*)"/i);
      pendingGroup = gm ? gm[1].toLowerCase() : '';
      const cm = line.match(/,(.*)$/);
      pendingTitle = cm ? cm[1].trim() : '';
    } else if (!line.startsWith('#') && /^https?:\/\//i.test(line)) {
      if (!requireHttps || /^https:\/\//i.test(line)) {
        const hay = `${pendingTitle} ${pendingGroup} ${line}`.toLowerCase();
        if (
          /quran|makkah|mecca|madinah|haram|sunnah|rodja|surau|insan|ashiil|wafa|islam|tauhid|huda|iqraa|majd|muslim|dakwah|murottal|madani/.test(
            hay
          )
        ) {
          let cat: TvChannel['cat'] = 'global';
          let badge = 'IPTV';
          if (/makkah|mecca|madinah|haram|sunnah/.test(hay)) {
            cat = 'haramain';
            badge = 'Haramain';
          } else if (/\.id|indonesia|rodja|surau|insan|ashiil|tauhid|muslim/.test(hay)) {
            cat = 'indonesia';
            badge = 'Indonesia';
          }
          items.push({
            id: `iptv-${items.length}-${line.slice(-8).replace(/[^a-z0-9]/gi, '')}`,
            name: pendingTitle || `Saluran Islami ${items.length + 1}`,
            cat,
            badge,
            sub: pendingGroup || 'IPTV Public Stream',
            hls: [line],
            watchUrl: 'https://famelack.com/tv/sa',
          });
        }
      }
      pendingTitle = '';
      pendingGroup = '';
    }
  }
  return items.slice(0, 12);
}

export function parseYouTubeOrStreamUrl(
  raw: string
): { kind: 'yt'; vid: string; listId: string; watchUrl: string } | { kind: 'stream'; url: string; watchUrl: string } | null {
  const s = raw.trim();
  if (!s) return null;
  try {
    const u = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`);
    const host = u.hostname.replace(/^www\./, '');
    let vid = '';
    const listId = u.searchParams.get('list') || '';
    if (host === 'youtu.be') {
      vid = u.pathname.replace(/^\/+/, '').split('/')[0] || '';
    } else if (host.includes('youtube.com') || host.includes('youtube-nocookie.com')) {
      if (u.pathname.startsWith('/embed/')) vid = u.pathname.split('/embed/')[1]?.split('/')[0] || '';
      else if (u.pathname.startsWith('/shorts/')) vid = u.pathname.split('/shorts/')[1]?.split('/')[0] || '';
      else if (u.pathname.startsWith('/live/')) vid = u.pathname.split('/live/')[1]?.split('/')[0] || '';
      else vid = u.searchParams.get('v') || '';
    }
    if (vid || listId) return { kind: 'yt', vid, listId, watchUrl: u.href };
  } catch {
    // ignore URL parse error
  }
  const m = s.match(/(?:v=|\/embed\/|\/shorts\/|\/live\/|youtu\.be\/)([A-Za-z0-9_-]{11})/);
  if (m) return { kind: 'yt', vid: m[1], listId: '', watchUrl: `https://www.youtube.com/watch?v=${m[1]}` };
  if (/^https?:\/\/.+/i.test(s)) return { kind: 'stream', url: s, watchUrl: s };
  return null;
}
