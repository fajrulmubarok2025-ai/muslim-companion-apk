import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Download, Image as ImageIcon, Share2, Sparkles } from 'lucide-react';

interface IslamicCardGeneratorProps {
  onToast: (msg: string) => void;
}

type CardPresetId = 'hadits' | 'doa' | 'jumat' | 'ramadhan' | 'idul' | 'kustom';
type CardThemeId = 'emerald' | 'midnight' | 'gold' | 'minimal';
type CardAspectId = '4:5' | '9:16';

interface CardPreset {
  id: CardPresetId;
  label: string;
  headerTag: string;
  arabic: string;
  indo: string;
  source: string;
}

const CARD_PRESETS: CardPreset[] = [
  {
    id: 'hadits',
    label: 'Hadits Pilihan',
    headerTag: 'MUTIARA HADITS SHAHIH',
    arabic: 'خَيْرُ النَّاسِ أَنْفَعُهُمْ لِلنَّاسِ',
    indo: 'Sebaik-baik manusia adalah yang paling bermanfaat bagi manusia lainnya.',
    source: 'HR. Ahmad & Ath-Thabrani (Hasan)',
  },
  {
    id: 'doa',
    label: 'Doa Harian',
    headerTag: 'DOA PENENANG HATI',
    arabic: 'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ',
    indo: 'Ya Tuhan kami, berilah kami kebaikan di dunia dan kebaikan di akhirat, serta lindungilah kami dari azab neraka.',
    source: 'QS. Al-Baqarah: 201',
  },
  {
    id: 'jumat',
    label: 'Jumat Mubarak',
    headerTag: 'JUMAT MUBARAK · PERBANYAK SHALAWAT',
    arabic: 'اَللّٰهُمَّ صَلِّ عَلٰى مُحَمَّدٍ وَعَلٰى آلِ مُحَمَّدٍ',
    indo: 'Semoga Allah melimpahkan keberkahan di hari Jumat. Jangan lupa membaca Al-Kahfi dan memperbanyak doa sebelum Maghrib.',
    source: 'HR. Abu Dawud & An-Nasa’i',
  },
  {
    id: 'ramadhan',
    label: 'Ramadhan Kareem',
    headerTag: 'MARHABAN YA RAMADHAN',
    arabic: 'شَهْرُ رَمَضَانَ الَّذِيْ أُنْزِلَ فِيْهِ الْقُرْآنُ هُدًى لِّلنَّاسِ',
    indo: 'Bulan Ramadhan adalah bulan diturunkannya Al-Qur’an sebagai petunjuk bagi umat manusia. Semoga amal puasa kita diterima.',
    source: 'QS. Al-Baqarah: 185',
  },
  {
    id: 'idul',
    label: 'Idul Fitri / Adha',
    headerTag: 'TAQABBALALLAHU MINNA WA MINKUM',
    arabic: 'تَقَبَّلَ اللّٰهُ مِنَّا وَمِنْكُمْ صَالِحَ الْأَعْمَالِ',
    indo: 'Selamat Hari Raya. Semoga Allah menerima amal ibadah kita dan mempertemukan kembali dalam kebaikan dan keistiqamahan.',
    source: 'Ucapan Sunnah Sahabat Nabi',
  },
  {
    id: 'kustom',
    label: 'Kustom',
    headerTag: 'PESAN KEBAIKAN',
    arabic: 'بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ',
    indo: 'Tulis kutipan ayat, nasihat keluarga, atau ucapan Islami Anda sendiri di sini.',
    source: 'Muslim Companion',
  },
];

const CARD_THEMES: Record<
  CardThemeId,
  {
    label: string;
    bgTop: string;
    bgBottom: string;
    border: string;
    accent: string;
    title: string;
    body: string;
    muted: string;
    pattern: string;
  }
> = {
  emerald: {
    label: 'Emerald',
    bgTop: '#064e3b',
    bgBottom: '#022c22',
    border: '#34d399',
    accent: '#fde68a',
    title: '#ffffff',
    body: '#ecfdf5',
    muted: '#a7f3d0',
    pattern: 'rgba(255,255,255,0.06)',
  },
  midnight: {
    label: 'Midnight',
    bgTop: '#0f172a',
    bgBottom: '#020617',
    border: '#38bdf8',
    accent: '#fcd34d',
    title: '#f8fafc',
    body: '#e2e8f0',
    muted: '#94a3b8',
    pattern: 'rgba(56,189,248,0.06)',
  },
  gold: {
    label: 'Warm Gold',
    bgTop: '#451a03',
    bgBottom: '#1c0a00',
    border: '#f59e0b',
    accent: '#fef3c7',
    title: '#fffbeb',
    body: '#fde68a',
    muted: '#fbbf24',
    pattern: 'rgba(251,191,36,0.07)',
  },
  minimal: {
    label: 'Minimal Light',
    bgTop: '#fafaf9',
    bgBottom: '#f0fdf4',
    border: '#059669',
    accent: '#047857',
    title: '#0f172a',
    body: '#334155',
    muted: '#64748b',
    pattern: 'rgba(5,150,105,0.06)',
  },
};

function wrapCanvasLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let line = words[0];
  for (let i = 1; i < words.length; i++) {
    const test = `${line} ${words[i]}`;
    if (ctx.measureText(test).width <= maxWidth) {
      line = test;
    } else {
      lines.push(line);
      line = words[i];
    }
  }
  lines.push(line);
  return lines;
}

export const IslamicCardGenerator: React.FC<IslamicCardGeneratorProps> = React.memo(
  ({ onToast }) => {
    const [presetId, setPresetId] = useState<CardPresetId>('hadits');
    const [themeId, setThemeId] = useState<CardThemeId>('emerald');
    const [aspect, setAspect] = useState<CardAspectId>('4:5');
    const [headerTag, setHeaderTag] = useState(CARD_PRESETS[0].headerTag);
    const [arabicText, setArabicText] = useState(CARD_PRESETS[0].arabic);
    const [indoText, setIndoText] = useState(CARD_PRESETS[0].indo);
    const [sourceText, setSourceText] = useState(CARD_PRESETS[0].source);
    const [senderName, setSenderName] = useState(() => localStorage.getItem('userName') || '');
    const [sharing, setSharing] = useState(false);

    const canvasRef = useRef<HTMLCanvasElement | null>(null);

    const dimensions = useMemo(
      () =>
        aspect === '4:5'
          ? { width: 1080, height: 1350 }
          : { width: 1080, height: 1920 },
      [aspect]
    );

    const handlePickPreset = (p: CardPreset) => {
      setPresetId(p.id);
      setHeaderTag(p.headerTag);
      setArabicText(p.arabic);
      setIndoText(p.indo);
      setSourceText(p.source);
    };

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const { width, height } = dimensions;
      canvas.width = width;
      canvas.height = height;

      const theme = CARD_THEMES[themeId];
      const grad = ctx.createLinearGradient(0, 0, width * 0.4, height);
      grad.addColorStop(0, theme.bgTop);
      grad.addColorStop(1, theme.bgBottom);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // Subtle Islamic 8-point star geometric motif in corners
      ctx.save();
      ctx.strokeStyle = theme.pattern;
      ctx.lineWidth = 2.5;
      const drawStar = (cx: number, cy: number, size: number) => {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.strokeRect(-size / 2, -size / 2, size, size);
        ctx.rotate(Math.PI / 4);
        ctx.strokeRect(-size / 2, -size / 2, size, size);
        ctx.beginPath();
        ctx.arc(0, 0, size * 0.36, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      };
      drawStar(width - 130, 150, 220);
      drawStar(130, height - 150, 220);
      ctx.restore();

      // Inner ornamental frame
      ctx.strokeStyle = theme.border;
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = 4;
      ctx.strokeRect(48, 48, width - 96, height - 96);
      ctx.globalAlpha = 0.2;
      ctx.lineWidth = 2;
      ctx.strokeRect(66, 66, width - 132, height - 132);
      ctx.globalAlpha = 1;

      const centerX = width / 2;
      const maxTextWidth = width - 190;

      // Top badge label
      ctx.textAlign = 'center';
      ctx.fillStyle = theme.accent;
      ctx.font = '700 28px "Plus Jakarta Sans", system-ui, sans-serif';
      const topY = aspect === '9:16' ? 230 : 175;
      ctx.fillText(headerTag.toUpperCase(), centerX, topY);

      // Divider rule
      ctx.fillStyle = theme.border;
      ctx.fillRect(centerX - 70, topY + 28, 140, 4);

      // Arabic passage
      ctx.fillStyle = theme.title;
      ctx.font = '700 62px "Amiri", "Traditional Arabic", serif';
      const arabLines = arabicText.trim()
        ? wrapCanvasLines(ctx, arabicText, maxTextWidth)
        : [];
      let cursorY = arabLines.length > 0 ? topY + 145 : topY + 90;
      const arabLineHeight = 98;
      arabLines.slice(0, 5).forEach((line) => {
        ctx.fillText(line, centerX, cursorY);
        cursorY += arabLineHeight;
      });

      // Indonesian translation / message
      cursorY += arabLines.length > 0 ? 45 : 20;
      ctx.fillStyle = theme.body;
      ctx.font = '600 40px "Plus Jakarta Sans", system-ui, sans-serif';
      const indoLines = wrapCanvasLines(ctx, `“${indoText.trim()}”`, maxTextWidth);
      const indoLineHeight = 60;
      indoLines.slice(0, 9).forEach((line) => {
        ctx.fillText(line, centerX, cursorY);
        cursorY += indoLineHeight;
      });

      // Source reference
      if (sourceText.trim()) {
        cursorY += 34;
        ctx.fillStyle = theme.accent;
        ctx.font = '700 30px "Plus Jakarta Sans", system-ui, sans-serif';
        ctx.fillText(`— ${sourceText.trim()} —`, centerX, cursorY);
      }

      // Footer
      const footerY = height - 110;
      ctx.fillStyle = theme.muted;
      ctx.font = '600 26px "Plus Jakarta Sans", system-ui, sans-serif';
      const footerLabel = senderName.trim()
        ? `Dari ${senderName.trim()} · Muslim Companion`
        : 'Muslim Companion · Panduan Ibadah Harian';
      ctx.fillText(footerLabel, centerX, footerY);
    }, [aspect, arabicText, dimensions, headerTag, indoText, senderName, sourceText, themeId]);

    const exportPngBlob = (): Promise<Blob | null> => {
      const canvas = canvasRef.current;
      if (!canvas) return Promise.resolve(null);
      return new Promise((resolve) => {
        canvas.toBlob((blob) => resolve(blob), 'image/png', 1);
      });
    };

    const handleDownload = async () => {
      const blob = await exportPngBlob();
      if (!blob) {
        onToast('Gagal membuat gambar kartu.');
        return;
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `kartu-islami-${presetId}-${Date.now()}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      onToast('Kartu gambar PNG berhasil diunduh');
    };

    const handleShare = async () => {
      setSharing(true);
      try {
        const blob = await exportPngBlob();
        if (!blob) {
          onToast('Gagal menyiapkan gambar.');
          return;
        }
        const file = new File([blob], `kartu-islami-${presetId}.png`, { type: 'image/png' });
        if (navigator.share && navigator.canShare?.({ files: [file] })) {
          await navigator.share({
            files: [file],
            title: headerTag || 'Kartu Ucapan Islami',
            text: indoText,
          });
          onToast('Kartu berhasil dibagikan');
          return;
        }
        await handleDownload();
      } catch (err) {
        if ((err as Error)?.name !== 'AbortError') {
          await handleDownload();
        }
      } finally {
        setSharing(false);
      }
    };

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
              <ImageIcon className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>Generator Kartu Hadits, Doa &amp; Ucapan Islami</span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Buat poster siap bagikan (1080×1350 atau Story 9:16) secara instan bahkan saat offline.
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            {(['4:5', '9:16'] as const).map((ratio) => (
              <button
                key={ratio}
                type="button"
                onClick={() => setAspect(ratio)}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-bold border ${
                  aspect === ratio
                    ? 'bg-emerald-600 border-emerald-600 text-white'
                    : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                }`}
              >
                {ratio === '4:5' ? 'Feed 4:5' : 'Story 9:16'}
              </button>
            ))}
          </div>
        </div>

        {/* Presets */}
        <div className="flex flex-wrap gap-1.5">
          {CARD_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => handlePickPreset(p)}
              className={`min-h-[36px] px-3 rounded-lg text-xs font-bold border transition-colors ${
                presetId === p.id
                  ? 'bg-emerald-600 border-emerald-600 text-white'
                  : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
          {/* Form Editor */}
          <div className="space-y-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/45 border border-slate-200 dark:border-slate-800">
            <div className="space-y-1">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">Tema Latar Belakang</span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {(Object.keys(CARD_THEMES) as CardThemeId[]).map((id) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setThemeId(id)}
                    className={`min-h-[36px] px-2.5 rounded-lg text-xs font-bold border ${
                      themeId === id
                        ? 'bg-emerald-600 border-emerald-600 text-white'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {CARD_THEMES[id].label}
                  </button>
                ))}
              </div>
            </div>

            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">Judul Atas Kartu</span>
              <input
                type="text"
                value={headerTag}
                onChange={(e) => setHeaderTag(e.target.value)}
                className="w-full min-h-[40px] px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-slate-100"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">Teks Arab (Opsional)</span>
              <textarea
                rows={2}
                dir="rtl"
                value={arabicText}
                onChange={(e) => setArabicText(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 arab-font text-lg text-slate-900 dark:text-slate-100"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">Arti / Pesan Utama</span>
              <textarea
                rows={3}
                value={indoText}
                onChange={(e) => setIndoText(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
              />
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">Sumber / Dalil</span>
                <input
                  type="text"
                  value={sourceText}
                  onChange={(e) => setSourceText(e.target.value)}
                  className="w-full min-h-[40px] px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">Nama Pengirim (Opsional)</span>
                <input
                  type="text"
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  placeholder="Misal: Keluarga H. Ahmad"
                  className="w-full min-h-[40px] px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
                />
              </label>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() => void handleDownload()}
                className="flex-1 min-h-[44px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <Download className="w-4 h-4" />
                <span>Unduh PNG</span>
              </button>
              <button
                type="button"
                disabled={sharing}
                onClick={() => void handleShare()}
                className="flex-1 min-h-[44px] px-4 rounded-xl bg-slate-800 dark:bg-slate-700 hover:bg-slate-900 text-white text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <Share2 className="w-4 h-4" />
                <span>{sharing ? 'Menyiapkan...' : 'Bagikan Kartu'}</span>
              </button>
            </div>
          </div>

          {/* Live Preview */}
          <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 flex flex-col items-center gap-2">
            <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Pratinjau Langsung ({dimensions.width}×{dimensions.height} px)</span>
            </div>
            <canvas
              ref={canvasRef}
              className="w-full max-w-[320px] rounded-xl shadow-md border border-slate-300/60 dark:border-slate-700 h-auto"
            />
          </div>
        </div>
      </div>
    );
  }
);
