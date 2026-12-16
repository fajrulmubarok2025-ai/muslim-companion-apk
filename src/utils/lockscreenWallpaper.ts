import type { DailyWisdomEntry } from '../data/dailyWisdom';
import type {
  LockscreenWallpaperConfig,
  LockscreenWallpaperScene,
  PrayerTimings,
  WajibPrayerKey,
} from '../types/app';
import { calculateSunnahWindows } from './prayerClock';

export interface RenderLockscreenWallpaperOptions {
  width?: number;
  height?: number;
  config: LockscreenWallpaperConfig;
  timings: PrayerTimings | null;
  nextPrayerKey?: WajibPrayerKey | null;
  wisdom: DailyWisdomEntry;
  hijriLabel: string;
  gregorianLabel: string;
  clockStr: string;
  customPhotoDataUrl?: string;
  includeSimulatedClock?: boolean;
}

export function resolveEffectiveScene(
  scene: LockscreenWallpaperScene,
  now: Date = new Date()
): Exclude<LockscreenWallpaperScene, 'auto'> {
  if (scene !== 'auto') return scene;
  const h = now.getHours();
  if (h >= 4 && h < 7) return 'dawn';
  if (h >= 7 && h < 16) return 'emerald';
  if (h >= 16 && h < 19) return 'sunset';
  return 'night';
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const cand = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(cand).width <= maxWidth) {
      cur = cand;
    } else {
      if (cur) lines.push(cur);
      cur = w;
      if (lines.length >= maxLines) break;
    }
  }
  if (cur && lines.length < maxLines) lines.push(cur);
  if (lines.length === maxLines && words.join(' ').length > lines.join(' ').length) {
    lines[maxLines - 1] = `${lines[maxLines - 1].replace(/[.,;:\s]+$/, '')}...`;
  }
  return lines;
}

function drawMosqueSilhouette(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  effectiveScene: Exclude<LockscreenWallpaperScene, 'auto'>
): void {
  const baseColor =
    effectiveScene === 'night'
      ? '#050b16'
      : effectiveScene === 'emerald'
        ? '#03201b'
        : effectiveScene === 'dawn'
          ? '#0c162a'
          : '#0e131f';

  const horizonY = h * 0.62;
  ctx.save();
  ctx.fillStyle = baseColor;

  // Distant buildings / rooftops left & right
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, horizonY + h * 0.045);
  ctx.lineTo(w * 0.09, horizonY + h * 0.032);
  ctx.lineTo(w * 0.16, horizonY + h * 0.052);
  ctx.lineTo(w * 0.24, horizonY + h * 0.025);
  ctx.lineTo(w * 0.34, horizonY + h * 0.015);
  ctx.lineTo(w * 0.66, horizonY + h * 0.015);
  ctx.lineTo(w * 0.78, horizonY + h * 0.03);
  ctx.lineTo(w * 0.89, horizonY + h * 0.042);
  ctx.lineTo(w, horizonY + h * 0.036);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  // Main Central Mosque Dome
  const cx = w * 0.44;
  const domeR = w * 0.165;
  ctx.beginPath();
  ctx.arc(cx, horizonY + h * 0.015, domeR, Math.PI, 0, false);
  ctx.quadraticCurveTo(cx + domeR * 0.65, horizonY - domeR * 0.9, cx, horizonY - domeR * 1.15);
  ctx.quadraticCurveTo(cx - domeR * 0.65, horizonY - domeR * 0.9, cx - domeR, horizonY + h * 0.015);
  ctx.closePath();
  ctx.fill();

  // Secondary Small Dome Left
  const lx = w * 0.25;
  const lR = w * 0.075;
  ctx.beginPath();
  ctx.arc(lx, horizonY + h * 0.02, lR, Math.PI, 0, false);
  ctx.closePath();
  ctx.fill();

  // Primary Tall Minaret (Right of Dome)
  const mx = w * 0.635;
  const mw = w * 0.034;
  const mTop = horizonY - h * 0.22;
  ctx.beginPath();
  ctx.moveTo(mx - mw * 0.75, horizonY + h * 0.02);
  ctx.lineTo(mx - mw * 0.5, mTop + h * 0.045);
  ctx.lineTo(mx, mTop);
  ctx.lineTo(mx + mw * 0.5, mTop + h * 0.045);
  ctx.lineTo(mx + mw * 0.75, horizonY + h * 0.02);
  ctx.closePath();
  ctx.fill();

  // Minaret Balcony + Crescent Finial
  ctx.fillRect(mx - mw * 0.85, mTop + h * 0.068, mw * 1.7, h * 0.008);
  ctx.fillRect(mx - 2, mTop - h * 0.018, 4, h * 0.02);

  // Subtle dome crescent
  ctx.beginPath();
  ctx.arc(cx, horizonY - domeR * 1.24, w * 0.012, 0, Math.PI * 2);
  ctx.fill();

  // Birds in twilight sky
  ctx.strokeStyle = baseColor;
  ctx.lineWidth = Math.max(2, w * 0.003);
  ctx.lineCap = 'round';
  const birds = [
    { x: w * 0.16, y: h * 0.44, s: w * 0.014 },
    { x: w * 0.22, y: h * 0.40, s: w * 0.012 },
    { x: w * 0.28, y: h * 0.43, s: w * 0.011 },
    { x: w * 0.51, y: h * 0.37, s: w * 0.013 },
    { x: w * 0.74, y: h * 0.42, s: w * 0.011 },
  ];
  for (const b of birds) {
    ctx.beginPath();
    ctx.moveTo(b.x - b.s, b.y + b.s * 0.25);
    ctx.quadraticCurveTo(b.x - b.s * 0.45, b.y - b.s * 0.35, b.x, b.y);
    ctx.quadraticCurveTo(b.x + b.s * 0.45, b.y - b.s * 0.35, b.x + b.s, b.y + b.s * 0.25);
    ctx.stroke();
  }
  ctx.restore();
}

export async function renderLockscreenWallpaperCanvas(
  canvas: HTMLCanvasElement,
  opts: RenderLockscreenWallpaperOptions
): Promise<void> {
  const w = opts.width || 1080;
  const h = opts.height || 2340;
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const scene = resolveEffectiveScene(opts.config.scene);
  ctx.clearRect(0, 0, w, h);

  let drewCustomPhoto = false;
  if (opts.customPhotoDataUrl) {
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('Image load error'));
        el.src = opts.customPhotoDataUrl!;
      });
      const scale = Math.max(w / img.width, h / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
      drewCustomPhoto = true;
    } catch {
      drewCustomPhoto = false;
    }
  }

  if (!drewCustomPhoto) {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    if (scene === 'sunset') {
      grad.addColorStop(0, '#5a6fa8');
      grad.addColorStop(0.28, '#9b7b9e');
      grad.addColorStop(0.46, '#ef8d54');
      grad.addColorStop(0.62, '#f4b56a');
      grad.addColorStop(0.75, '#1e2432');
      grad.addColorStop(1, '#090d16');
    } else if (scene === 'dawn') {
      grad.addColorStop(0, '#0f1c3f');
      grad.addColorStop(0.32, '#2d4776');
      grad.addColorStop(0.55, '#c97b84');
      grad.addColorStop(0.68, '#f0b885');
      grad.addColorStop(1, '#0b1120');
    } else if (scene === 'emerald') {
      grad.addColorStop(0, '#0f4c43');
      grad.addColorStop(0.38, '#13796a');
      grad.addColorStop(0.60, '#2ea48f');
      grad.addColorStop(0.76, '#092e28');
      grad.addColorStop(1, '#041412');
    } else {
      grad.addColorStop(0, '#050b1a');
      grad.addColorStop(0.38, '#0d1b3a');
      grad.addColorStop(0.60, '#1c335e');
      grad.addColorStop(0.78, '#0b1428');
      grad.addColorStop(1, '#040812');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    if (scene === 'sunset' || scene === 'dawn') {
      const sunGrad = ctx.createRadialGradient(w * 0.56, h * 0.56, 0, w * 0.56, h * 0.56, w * 0.52);
      sunGrad.addColorStop(0, 'rgba(255, 226, 158, 0.55)');
      sunGrad.addColorStop(0.45, 'rgba(249, 148, 86, 0.25)');
      sunGrad.addColorStop(1, 'rgba(249, 148, 86, 0)');
      ctx.fillStyle = sunGrad;
      ctx.fillRect(0, h * 0.25, w, h * 0.5);
    } else if (scene === 'night') {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
      const starSeeds = [
        [0.12, 0.14], [0.28, 0.08], [0.46, 0.19], [0.71, 0.11], [0.85, 0.22],
        [0.19, 0.29], [0.64, 0.28], [0.79, 0.34], [0.35, 0.35], [0.91, 0.14],
      ];
      for (const [sx, sy] of starSeeds) {
        ctx.beginPath();
        ctx.arc(w * sx, h * sy, w * 0.0028, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(253, 230, 138, 0.9)';
      ctx.beginPath();
      ctx.arc(w * 0.78, h * 0.22, w * 0.032, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#09142b';
      ctx.beginPath();
      ctx.arc(w * 0.795, h * 0.212, w * 0.028, 0, Math.PI * 2);
      ctx.fill();
    }

    drawMosqueSilhouette(ctx, w, h, scene);
  }

  // Contrast scrim across lower half (matches screenshot readability)
  const scrimAlpha = Math.min(0.85, Math.max(0.25, opts.config.overlayDim + 0.25));
  const scrim = ctx.createLinearGradient(0, h * 0.48, 0, h);
  scrim.addColorStop(0, 'rgba(5, 9, 18, 0)');
  scrim.addColorStop(0.28, `rgba(5, 9, 18, ${(scrimAlpha * 0.55).toFixed(2)})`);
  scrim.addColorStop(0.65, `rgba(5, 9, 18, ${(scrimAlpha * 0.92).toFixed(2)})`);
  scrim.addColorStop(1, `rgba(4, 7, 15, ${Math.min(0.95, scrimAlpha + 0.18).toFixed(2)})`);
  ctx.fillStyle = scrim;
  ctx.fillRect(0, h * 0.48, w, h * 0.52);

  // Optional simulated lockscreen clock for preview clarity
  if (opts.includeSimulatedClock) {
    ctx.save();
    ctx.fillStyle = 'rgba(241, 245, 249, 0.92)';
    ctx.font = `600 ${Math.round(w * 0.036)}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.fillText(`☾ ${opts.hijriLabel}`, w * 0.08, h * 0.085);

    ctx.fillStyle = 'rgba(248, 250, 252, 0.95)';
    ctx.font = `700 ${Math.round(w * 0.21)}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.fillText(opts.clockStr, w * 0.075, h * 0.195);

    ctx.fillStyle = 'rgba(241, 245, 249, 0.9)';
    ctx.font = `500 ${Math.round(w * 0.038)}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.fillText(opts.gregorianLabel, w * 0.08, h * 0.235);
    ctx.restore();
  }

  // Bottom content zone (from ~67% to ~94%, leaving space above system bottom shortcuts)
  let cursorY = h * 0.695;

  if (opts.config.showWisdom) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(0,0,0,0.65)';
    ctx.shadowBlur = 14;

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 ${Math.round(w * 0.056)}px "Amiri", serif`;
    const arabLines = wrapTextLines(ctx, opts.wisdom.arabic, w * 0.84, 2);
    for (const line of arabLines) {
      ctx.fillText(line, w * 0.5, cursorY);
      cursorY += w * 0.072;
    }

    cursorY += w * 0.01;
    ctx.fillStyle = 'rgba(248, 250, 252, 0.95)';
    ctx.font = `500 ${Math.round(w * 0.034)}px "Plus Jakarta Sans", system-ui, sans-serif`;
    const transLines = wrapTextLines(ctx, opts.wisdom.translation, w * 0.84, 3);
    for (const line of transLines) {
      ctx.fillText(line, w * 0.5, cursorY);
      cursorY += w * 0.044;
    }

    cursorY += w * 0.008;
    ctx.fillStyle = 'rgba(203, 213, 225, 0.85)';
    ctx.font = `500 ${Math.round(w * 0.028)}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.fillText(opts.wisdom.source, w * 0.5, cursorY);
    cursorY += w * 0.052;
    ctx.restore();
  } else {
    cursorY = h * 0.81;
  }

  if (opts.config.showSchedule) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(0,0,0,0.75)';
    ctx.shadowBlur = 8;
    const t = opts.timings;
    const gridItems: Array<{ key: WajibPrayerKey | 'Sunrise'; label: string; time: string }> = [
      { key: 'Fajr', label: 'Subuh', time: t?.Fajr || '--:--' },
      { key: 'Sunrise', label: 'Terbit', time: t?.Sunrise || '--:--' },
      { key: 'Dhuhr', label: 'Dzuhur', time: t?.Dhuhr || '--:--' },
      { key: 'Asr', label: 'Ashar', time: t?.Asr || '--:--' },
      { key: 'Maghrib', label: 'Maghrib', time: t?.Maghrib || '--:--' },
      { key: 'Isha', label: 'Isya', time: t?.Isha || '--:--' },
    ];
    const cols = [w * 0.21, w * 0.5, w * 0.79];
    const rowsY = [cursorY, cursorY + w * 0.052];

    gridItems.forEach((item, idx) => {
      const colX = cols[idx % 3];
      const rowY = rowsY[Math.floor(idx / 3)];
      const isNext = item.key === opts.nextPrayerKey;
      ctx.fillStyle = isNext ? '#FFFFFF' : 'rgba(226, 232, 240, 0.8)';
      ctx.font = `${isNext ? '800' : '500'} ${Math.round(w * 0.032)}px "Plus Jakarta Sans", system-ui, sans-serif`;
      ctx.fillText(`${item.label} ${item.time}`, colX, rowY);
    });
    cursorY = rowsY[1] + w * 0.048;
    ctx.restore();
  }

  if (opts.config.showSunnahStrip) {
    const win = calculateSunnahWindows(opts.timings);
    if (win) {
      ctx.save();
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(203, 213, 225, 0.82)';
      ctx.font = `500 ${Math.round(w * 0.0255)}px "Plus Jakarta Sans", system-ui, sans-serif`;
      ctx.fillText(win.summaryText, w * 0.5, cursorY);
      ctx.restore();
    }
  }
}
