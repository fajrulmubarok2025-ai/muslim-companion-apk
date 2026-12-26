import React, { useEffect, useRef, useState } from 'react';
import { Download, Share2 } from 'lucide-react';
import type { QadhaPuasaTracker, QadhaSholatCounts } from '../types/app';

interface IbadahShareCardProps {
  monthLabel: string;
  locationName: string;
  totalWajibDone: number;
  totalWajibPossible: number;
  perfectDays: number;
  totalSunnah: number;
  totalDzikir: number;
  totalQuranRead: number;
  streakDays: number;
  qadhaPuasa?: QadhaPuasaTracker;
  qadhaSholat?: QadhaSholatCounts;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export const IbadahShareCard: React.FC<IbadahShareCardProps> = ({
  monthLabel,
  locationName,
  totalWajibDone,
  totalWajibPossible,
  perfectDays,
  totalSunnah,
  totalDzikir,
  totalQuranRead,
  streakDays,
  qadhaPuasa,
  qadhaSholat,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const qadhaPuasaLeft = qadhaPuasa ? Math.max(0, Number(qadhaPuasa.remaining) || 0) : 0;
  const qadhaSholatLeft = qadhaSholat
    ? Object.values(qadhaSholat).reduce((sum, n) => sum + Math.max(0, Number(n) || 0), 0)
    : 0;
  const completionPct =
    totalWajibPossible > 0 ? Math.round((totalWajibDone / totalWajibPossible) * 100) : 0;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 1080;
    const H = 1350;
    canvas.width = W;
    canvas.height = H;

    // Background gradient
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#022c22');
    bg.addColorStop(0.5, '#064e3b');
    bg.addColorStop(1, '#020617');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle geometric halo circles
    ctx.save();
    ctx.globalAlpha = 0.08;
    ctx.strokeStyle = '#6ee7b7';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(W - 120, 140, 260, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(140, H - 140, 320, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Inner frame
    ctx.strokeStyle = 'rgba(253, 230, 138, 0.28)';
    ctx.lineWidth = 3;
    drawRoundedRect(ctx, 48, 48, W - 96, H - 96, 44);
    ctx.stroke();

    // Header
    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText('MUSLIM COMPANION', 96, 128);

    ctx.fillStyle = '#a7f3d0';
    ctx.font = '600 24px sans-serif';
    ctx.fillText('KARTU RINGKASAN IBADAH BULANAN', 96, 170);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 62px sans-serif';
    ctx.fillText(monthLabel, 96, 262);

    ctx.fillStyle = 'rgba(226, 232, 240, 0.8)';
    ctx.font = '500 28px sans-serif';
    ctx.fillText(locationName.split(',')[0] || 'Indonesia', 96, 308);

    // Completion hero pill
    drawRoundedRect(ctx, 96, 368, W - 192, 168, 32);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(110, 231, 183, 0.28)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#a7f3d0';
    ctx.font = '600 24px sans-serif';
    ctx.fillText('CAPAIAN SHOLAT WAJIB 5 WAKTU', 140, 424);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 64px sans-serif';
    ctx.fillText(`${totalWajibDone}/${totalWajibPossible}`, 140, 500);

    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 58px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`${completionPct}%`, W - 140, 500);
    ctx.textAlign = 'left';

    // Metric grid (2x2)
    const cards = [
      { label: 'STREAK AKTIF', val: `${streakDays} Hari`, accent: '#fde68a' },
      { label: 'HARI PENUH (5/5)', val: `${perfectDays} Hari`, accent: '#6ee7b7' },
      { label: 'TOTAL DZIKIR', val: `${totalDzikir.toLocaleString('id-ID')}x`, accent: '#6ee7b7' },
      { label: 'TILAWAH & SUNNAH', val: `${totalQuranRead} · ${totalSunnah}x`, accent: '#fde68a' },
    ];

    cards.forEach((c, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const cw = (W - 192 - 28) / 2;
      const ch = 188;
      const cx = 96 + col * (cw + 28);
      const cy = 572 + row * (ch + 28);
      drawRoundedRect(ctx, cx, cy, cw, ch, 28);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = 'rgba(226, 232, 240, 0.72)';
      ctx.font = '600 22px sans-serif';
      ctx.fillText(c.label, cx + 34, cy + 68);

      ctx.fillStyle = c.accent;
      ctx.font = 'bold 48px sans-serif';
      ctx.fillText(c.val, cx + 34, cy + 138);
    });

    // Qadha Weekly Pacing Banner
    drawRoundedRect(ctx, 96, 1004, W - 192, 168, 28);
    ctx.fillStyle = 'rgba(253, 230, 138, 0.10)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(253, 230, 138, 0.30)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('PENGINGAT QADHA MINGGUAN', 136, 1058);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '500 26px sans-serif';
    if (qadhaPuasaLeft === 0 && qadhaSholatLeft === 0) {
      ctx.fillText('Alhamdulillah, tidak ada hutang qadha tercatat.', 136, 1114);
    } else {
      const msgParts: string[] = [];
      if (qadhaSholatLeft > 0) msgParts.push(`${qadhaSholatLeft} waktu sholat`);
      if (qadhaPuasaLeft > 0) msgParts.push(`${qadhaPuasaLeft} hari puasa`);
      ctx.fillText(`Sisa qadha: ${msgParts.join(' · ')}`, 136, 1106);
      ctx.fillStyle = '#a7f3d0';
      ctx.font = '500 22px sans-serif';
      const weeklyPuasa = qadhaPuasaLeft > 0 ? Math.max(1, Math.ceil(qadhaPuasaLeft / 4)) : 0;
      const weeklyHint =
        weeklyPuasa > 0
          ? `Saran pekan ini: cicil ±${weeklyPuasa} hari puasa / qadha sholat rutin.`
          : 'Saran pekan ini: cicil 1–2 waktu qadha setiap selesai sholat fardhu.';
      ctx.fillText(weeklyHint, 136, 1146);
    }

    // Footer quote
    ctx.fillStyle = 'rgba(226, 232, 240, 0.6)';
    ctx.font = 'italic 24px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('“Amalan yang paling dicintai Allah adalah yang istiqamah walaupun sedikit.”', W / 2, 1252);
    ctx.textAlign = 'left';
  }, [
    monthLabel,
    locationName,
    totalWajibDone,
    totalWajibPossible,
    perfectDays,
    totalSunnah,
    totalDzikir,
    totalQuranRead,
    streakDays,
    completionPct,
    qadhaPuasaLeft,
    qadhaSholatLeft,
  ]);

  const makeBlob = (): Promise<Blob | null> =>
    new Promise((resolve) => {
      const canvas = canvasRef.current;
      if (!canvas) return resolve(null);
      canvas.toBlob((blob) => resolve(blob), 'image/png');
    });

  const handleDownload = async () => {
    const blob = await makeBlob();
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kartu-ibadah-${monthLabel.toLowerCase().replace(/\s+/g, '-')}.png`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    setStatusMsg('Kartu PNG diunduh.');
    window.setTimeout(() => setStatusMsg(null), 2200);
  };

  const handleShare = async () => {
    const blob = await makeBlob();
    if (!blob) return;
    try {
      const file = new File([blob], `kartu-ibadah-${monthLabel.toLowerCase().replace(/\s+/g, '-')}.png`, {
        type: 'image/png',
      });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: `Ringkasan Ibadah ${monthLabel}`,
          text: `Alhamdulillah, capaian sholat wajib ${monthLabel}: ${totalWajibDone}/${totalWajibPossible} (${completionPct}%) · Streak ${streakDays} hari.`,
          files: [file],
        });
        setStatusMsg('Kartu dibagikan.');
        window.setTimeout(() => setStatusMsg(null), 2200);
        return;
      }
    } catch {
      // fallback to download
    }
    await handleDownload();
  };

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-800/40 p-3 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
            Kartu Berbagi Ibadah
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            {qadhaPuasaLeft > 0 || qadhaSholatLeft > 0
              ? `Pengingat Qadha: ${qadhaSholatLeft > 0 ? `${qadhaSholatLeft} sholat` : ''}${qadhaSholatLeft > 0 && qadhaPuasaLeft > 0 ? ' · ' : ''}${qadhaPuasaLeft > 0 ? `${qadhaPuasaLeft} puasa` : ''}`
              : 'Siap diunduh atau dibagikan sebagai gambar PNG'}
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleShare}
            className="min-h-[34px] px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>Bagikan</span>
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="min-h-[34px] px-2.5 rounded-lg bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>PNG</span>
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-950 flex justify-center">
        <canvas
          ref={canvasRef}
          className="w-full max-w-[240px] h-auto block"
          aria-label={`Pratinjau kartu ringkasan ibadah ${monthLabel}`}
        />
      </div>

      {statusMsg && (
        <div className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 text-center">
          {statusMsg}
        </div>
      )}
    </div>
  );
};
