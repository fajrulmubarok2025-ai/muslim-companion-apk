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
  locationName?: string;
  ramadhanBadgeText?: string;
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

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawCleanCrescent(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  color: string
): void {
  const size = Math.ceil(radius * 3);
  const off = document.createElement('canvas');
  off.width = size;
  off.height = size;
  const octx = off.getContext('2d');
  if (!octx) return;

  const mid = size / 2;
  octx.fillStyle = color;
  octx.beginPath();
  octx.arc(mid, mid, radius, 0, Math.PI * 2);
  octx.fill();

  octx.globalCompositeOperation = 'destination-out';
  octx.beginPath();
  octx.arc(mid + radius * 0.44, mid - radius * 0.24, radius * 0.86, 0, Math.PI * 2);
  octx.fill();

  ctx.drawImage(off, cx - mid, cy - mid);
}

function drawLanterns(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const specs = [
    { x: w * 0.14, len: h * 0.13, size: w * 0.022 },
    { x: w * 0.25, len: h * 0.08, size: w * 0.017 },
    { x: w * 0.83, len: h * 0.15, size: w * 0.024 },
  ];
  ctx.save();
  for (const s of specs) {
    // Cord
    ctx.strokeStyle = 'rgba(253, 230, 138, 0.52)';
    ctx.lineWidth = Math.max(1.5, w * 0.0022);
    ctx.beginPath();
    ctx.moveTo(s.x, 0);
    ctx.lineTo(s.x, s.len);
    ctx.stroke();

    // Soft halo
    const glow = ctx.createRadialGradient(
      s.x,
      s.len + s.size * 1.15,
      s.size * 0.2,
      s.x,
      s.len + s.size * 1.15,
      s.size * 4.2
    );
    glow.addColorStop(0, 'rgba(253, 224, 71, 0.36)');
    glow.addColorStop(0.5, 'rgba(245, 158, 11, 0.12)');
    glow.addColorStop(1, 'rgba(245, 158, 11, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(s.x, s.len + s.size * 1.15, s.size * 4.2, 0, Math.PI * 2);
    ctx.fill();

    // Lantern cap & body
    ctx.fillStyle = 'rgba(251, 191, 36, 0.92)';
    drawRoundedRectPath(ctx, s.x - s.size * 0.62, s.len, s.size * 1.24, s.size * 0.38, s.size * 0.15);
    ctx.fill();

    ctx.fillStyle = 'rgba(254, 240, 138, 0.88)';
    ctx.beginPath();
    ctx.moveTo(s.x - s.size * 0.72, s.len + s.size * 0.42);
    ctx.lineTo(s.x + s.size * 0.72, s.len + s.size * 0.42);
    ctx.lineTo(s.x + s.size * 0.5, s.len + s.size * 1.9);
    ctx.lineTo(s.x - s.size * 0.5, s.len + s.size * 1.9);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(180, 83, 9, 0.7)';
    ctx.fillRect(s.x - s.size * 0.58, s.len + s.size * 1.9, s.size * 1.16, s.size * 0.2);
  }
  ctx.restore();
}

function drawOledGeometry(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  ctx.save();
  ctx.strokeStyle = 'rgba(52, 211, 153, 0.12)';
  ctx.lineWidth = Math.max(1.5, w * 0.0025);

  // Subtle pointed Islamic arch frame
  const archW = w * 0.78;
  const left = (w - archW) / 2;
  const right = left + archW;
  const baseY = h * 0.94;
  const shoulderY = h * 0.42;
  const apexY = h * 0.30;

  ctx.beginPath();
  ctx.moveTo(left, baseY);
  ctx.lineTo(left, shoulderY);
  ctx.quadraticCurveTo(left, apexY + (shoulderY - apexY) * 0.2, w / 2, apexY);
  ctx.quadraticCurveTo(right, apexY + (shoulderY - apexY) * 0.2, right, shoulderY);
  ctx.lineTo(right, baseY);
  ctx.stroke();

  // Tiny centered eight-point geometric star near apex
  const sy = h * 0.36;
  const sr = w * 0.022;
  ctx.strokeStyle = 'rgba(253, 230, 138, 0.22)';
  ctx.save();
  ctx.translate(w / 2, sy);
  ctx.strokeRect(-sr, -sr, sr * 2, sr * 2);
  ctx.rotate(Math.PI / 4);
  ctx.strokeRect(-sr, -sr, sr * 2, sr * 2);
  ctx.restore();

  ctx.restore();
}

function drawMosqueSilhouette(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  effectiveScene: Exclude<LockscreenWallpaperScene, 'auto' | 'oled'>
): void {
  const baseColor =
    effectiveScene === 'night'
      ? '#050b16'
      : effectiveScene === 'ramadhan'
        ? '#0a081c'
        : effectiveScene === 'emerald'
          ? '#03201b'
          : effectiveScene === 'dawn'
            ? '#0c162a'
            : '#0e131f';

  const horizonY = h * 0.62;
  ctx.save();
  ctx.fillStyle = baseColor;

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

  const cx = w * 0.44;
  const domeR = w * 0.165;
  ctx.beginPath();
  ctx.arc(cx, horizonY + h * 0.015, domeR, Math.PI, 0, false);
  ctx.quadraticCurveTo(cx + domeR * 0.65, horizonY - domeR * 0.9, cx, horizonY - domeR * 1.15);
  ctx.quadraticCurveTo(cx - domeR * 0.65, horizonY - domeR * 0.9, cx - domeR, horizonY + h * 0.015);
  ctx.closePath();
  ctx.fill();

  const lx = w * 0.25;
  const lR = w * 0.075;
  ctx.beginPath();
  ctx.arc(lx, horizonY + h * 0.02, lR, Math.PI, 0, false);
  ctx.closePath();
  ctx.fill();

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

  ctx.fillRect(mx - mw * 0.85, mTop + h * 0.068, mw * 1.7, h * 0.008);
  ctx.fillRect(mx - 2, mTop - h * 0.018, 4, h * 0.02);

  ctx.beginPath();
  ctx.arc(cx, horizonY - domeR * 1.24, w * 0.012, 0, Math.PI * 2);
  ctx.fill();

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
  const layoutLeft = opts.config.layoutStyle === 'left';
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
    if (scene === 'oled') {
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, w, h);
      drawOledGeometry(ctx, w, h);
    } else {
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
      } else if (scene === 'ramadhan') {
        grad.addColorStop(0, '#0f0c29');
        grad.addColorStop(0.36, '#1e1b4b');
        grad.addColorStop(0.58, '#4c1d95');
        grad.addColorStop(0.72, '#1e1b3a');
        grad.addColorStop(1, '#070614');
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
      } else if (scene === 'night' || scene === 'ramadhan') {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
        const starSeeds = [
          [0.12, 0.14], [0.28, 0.08], [0.46, 0.19], [0.71, 0.11], [0.85, 0.22],
          [0.19, 0.29], [0.64, 0.28], [0.79, 0.34], [0.35, 0.35], [0.91, 0.14],
          [0.52, 0.12], [0.08, 0.24], [0.74, 0.24],
        ];
        for (const [sx, sy] of starSeeds) {
          ctx.beginPath();
          ctx.arc(w * sx, h * sy, w * 0.0028, 0, Math.PI * 2);
          ctx.fill();
        }
        if (scene === 'ramadhan') {
          drawLanterns(ctx, w, h);
          drawCleanCrescent(ctx, w * 0.72, h * 0.24, w * 0.044, 'rgba(253, 224, 71, 0.94)');
        } else {
          drawCleanCrescent(ctx, w * 0.78, h * 0.22, w * 0.036, 'rgba(253, 230, 138, 0.92)');
        }
      }

      drawMosqueSilhouette(ctx, w, h, scene);
    }
  }

  // Contrast scrim across lower half (lighter for pure OLED black)
  if (scene !== 'oled' || drewCustomPhoto) {
    const scrimAlpha = Math.min(0.85, Math.max(0.25, opts.config.overlayDim + 0.25));
    const scrim = ctx.createLinearGradient(0, h * 0.46, 0, h);
    scrim.addColorStop(0, 'rgba(5, 9, 18, 0)');
    scrim.addColorStop(0.28, `rgba(5, 9, 18, ${(scrimAlpha * 0.55).toFixed(2)})`);
    scrim.addColorStop(0.65, `rgba(5, 9, 18, ${(scrimAlpha * 0.92).toFixed(2)})`);
    scrim.addColorStop(1, `rgba(4, 7, 15, ${Math.min(0.95, scrimAlpha + 0.18).toFixed(2)})`);
    ctx.fillStyle = scrim;
    ctx.fillRect(0, h * 0.46, w, h * 0.54);
  }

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

  // Optional Ramadhan & Location/Hijri pills above content block
  let cursorY = h * (opts.config.showWisdom ? 0.655 : 0.77);
  const anchorX = layoutLeft ? w * 0.08 : w * 0.5;
  const textAlign: CanvasTextAlign = layoutLeft ? 'left' : 'center';

  if (opts.config.showRamadhanBadge && opts.ramadhanBadgeText) {
    ctx.save();
    ctx.font = `700 ${Math.round(w * 0.0245)}px "Plus Jakarta Sans", system-ui, sans-serif`;
    const badgeText = opts.ramadhanBadgeText;
    const tw = ctx.measureText(badgeText).width;
    const padX = w * 0.03;
    const pillW = tw + padX * 2;
    const pillH = w * 0.056;
    const pillX = layoutLeft ? anchorX : w * 0.5 - pillW / 2;
    const pillY = cursorY - pillH;
    ctx.fillStyle = scene === 'oled' ? 'rgba(245, 158, 11, 0.14)' : 'rgba(245, 158, 11, 0.24)';
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.5)';
    ctx.lineWidth = Math.max(1, w * 0.002);
    drawRoundedRectPath(ctx, pillX, pillY, pillW, pillH, pillH / 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FDE68A';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(badgeText, pillX + pillW / 2, pillY + pillH / 2 + 1);
    ctx.restore();
    cursorY += w * 0.025;
  }

  if (opts.config.showLocationBadge && (opts.locationName || opts.hijriLabel)) {
    const city = (opts.locationName || '').split(',')[0]?.trim();
    const label = city ? `${city} · ${opts.hijriLabel}` : opts.hijriLabel;
    ctx.save();
    ctx.font = `600 ${Math.round(w * 0.024)}px "Plus Jakarta Sans", system-ui, sans-serif`;
    const tw = ctx.measureText(label).width;
    const padX = w * 0.026;
    const pillW = Math.min(w * 0.84, tw + padX * 2);
    const pillH = w * 0.05;
    const pillX = layoutLeft ? anchorX : w * 0.5 - pillW / 2;
    const pillY = cursorY;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.58)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.lineWidth = Math.max(1, w * 0.0018);
    drawRoundedRectPath(ctx, pillX, pillY, pillW, pillH, pillH / 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(226, 232, 240, 0.94)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const clipped =
      tw > pillW - padX * 1.4
        ? `${label.slice(0, Math.max(12, Math.floor((label.length * (pillW - padX * 2)) / tw)))}…`
        : label;
    ctx.fillText(clipped, pillX + pillW / 2, pillY + pillH / 2 + 1);
    ctx.restore();
    cursorY += pillH + w * 0.048;
  } else {
    cursorY += w * 0.036;
  }

  if (opts.config.showWisdom) {
    ctx.save();
    ctx.textAlign = textAlign;
    ctx.shadowColor = 'rgba(0,0,0,0.65)';
    ctx.shadowBlur = 14;

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 ${Math.round(w * 0.054)}px "Amiri", serif`;
    const arabLines = wrapTextLines(ctx, opts.wisdom.arabic, w * 0.84, 2);
    for (const line of arabLines) {
      ctx.fillText(line, anchorX, cursorY);
      cursorY += w * 0.07;
    }

    cursorY += w * 0.008;
    ctx.fillStyle = 'rgba(248, 250, 252, 0.94)';
    ctx.font = `500 ${Math.round(w * 0.033)}px "Plus Jakarta Sans", system-ui, sans-serif`;
    const transLines = wrapTextLines(ctx, opts.wisdom.translation, w * 0.84, 3);
    for (const line of transLines) {
      ctx.fillText(line, anchorX, cursorY);
      cursorY += w * 0.043;
    }

    cursorY += w * 0.006;
    ctx.fillStyle = 'rgba(203, 213, 225, 0.85)';
    ctx.font = `500 ${Math.round(w * 0.0265)}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.fillText(opts.wisdom.source, anchorX, cursorY);
    cursorY += w * 0.052;
    ctx.restore();
  } else {
    cursorY = Math.max(cursorY, h * 0.81);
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
    const rowsY = [cursorY, cursorY + w * 0.056];

    gridItems.forEach((item, idx) => {
      const colX = cols[idx % 3];
      const rowY = rowsY[Math.floor(idx / 3)];
      const isNext = item.key === opts.nextPrayerKey;
      if (isNext) {
        ctx.save();
        ctx.shadowBlur = 0;
        const bw = w * 0.26;
        const bh = w * 0.044;
        ctx.fillStyle = scene === 'oled' ? 'rgba(16, 185, 129, 0.22)' : 'rgba(16, 185, 129, 0.34)';
        ctx.strokeStyle = 'rgba(110, 231, 183, 0.55)';
        ctx.lineWidth = Math.max(1, w * 0.0018);
        drawRoundedRectPath(ctx, colX - bw / 2, rowY - bh * 0.68, bw, bh, bh * 0.45);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = isNext ? '#FFFFFF' : 'rgba(226, 232, 240, 0.8)';
      ctx.font = `${isNext ? '800' : '500'} ${Math.round(w * 0.03)}px "Plus Jakarta Sans", system-ui, sans-serif`;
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
      ctx.font = `500 ${Math.round(w * 0.025)}px "Plus Jakarta Sans", system-ui, sans-serif`;
      ctx.fillText(win.summaryText, w * 0.5, cursorY);
      ctx.restore();
    }
  }
}
