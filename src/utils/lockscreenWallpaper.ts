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
  customPhotoImg?: HTMLImageElement | null;
  includeSimulatedClock?: boolean;
  /** Optional animation time in seconds for smooth live preview rendering. */
  animTimeSec?: number;
  weatherText?: string;
  isAfterIsya?: boolean;
  tomorrowFastingLabel?: string;
}

export function resolveWeatherMood(weatherText?: string): 'rain' | 'cloudy' | 'clear' | 'neutral' {
  if (!weatherText) return 'neutral';
  const lower = weatherText.toLowerCase();
  if (
    lower.includes('hujan') ||
    lower.includes('gerimis') ||
    lower.includes('petir') ||
    lower.includes('badai') ||
    lower.includes('rain')
  ) {
    return 'rain';
  }
  if (
    lower.includes('berawan') ||
    lower.includes('mendung') ||
    lower.includes('kabut') ||
    lower.includes('awan') ||
    lower.includes('cloud')
  ) {
    return 'cloudy';
  }
  if (lower.includes('cerah') || lower.includes('clear') || lower.includes('terang')) {
    return 'clear';
  }
  return 'neutral';
}

function drawWeatherAtmosphere(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  mood: 'rain' | 'cloudy' | 'clear' | 'neutral',
  t: number
): void {
  if (mood === 'neutral') return;
  ctx.save();
  if (mood === 'rain') {
    // Cool overcast wash + diagonal falling rain streaks
    const wash = ctx.createLinearGradient(0, 0, 0, h * 0.72);
    wash.addColorStop(0, 'rgba(15, 23, 42, 0.36)');
    wash.addColorStop(1, 'rgba(15, 23, 42, 0.08)');
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, w, h * 0.72);

    ctx.strokeStyle = 'rgba(186, 230, 253, 0.28)';
    ctx.lineWidth = Math.max(1, w * 0.0022);
    ctx.lineCap = 'round';
    const drops = 32;
    for (let i = 0; i < drops; i += 1) {
      const seed = (i * 9301 + 49297) % 233280;
      const frac = seed / 233280;
      const speed = 0.42 + (i % 5) * 0.09;
      const fall = t > 0 ? (t * speed + frac) % 1 : frac;
      const sx = ((i * 0.071 + (i % 3) * 0.13) % 1.08) * w - fall * w * 0.08;
      const sy = fall * h * 0.78 - h * 0.04;
      const len = h * (0.022 + (i % 4) * 0.007);
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx - len * 0.22, sy + len);
      ctx.stroke();
    }
  } else if (mood === 'cloudy') {
    // Soft drifting mist clouds
    const clouds = [
      { x: 0.2, y: 0.22, rx: 0.32, ry: 0.06, spd: 0.014, a: 0.14 },
      { x: 0.72, y: 0.30, rx: 0.36, ry: 0.07, spd: 0.010, a: 0.12 },
      { x: 0.45, y: 0.40, rx: 0.42, ry: 0.065, spd: 0.008, a: 0.10 },
    ];
    for (const c of clouds) {
      const drift = t > 0 ? ((c.x + t * c.spd) % 1.4) - 0.2 : c.x;
      const cx = w * drift;
      const cy = h * c.y;
      const rx = w * c.rx;
      const grad = ctx.createRadialGradient(cx, cy, rx * 0.1, cx, cy, rx);
      grad.addColorStop(0, `rgba(226, 232, 240, ${c.a})`);
      grad.addColorStop(0.55, `rgba(148, 163, 184, ${(c.a * 0.55).toFixed(3)})`);
      grad.addColorStop(1, 'rgba(148, 163, 184, 0)');
      ctx.fillStyle = grad;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(1, (h * c.ry) / rx);
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else if (mood === 'clear') {
    const pulse = t > 0 ? 0.94 + Math.sin(t * 0.7) * 0.08 : 1;
    const haze = ctx.createRadialGradient(w * 0.78, h * 0.18, 0, w * 0.78, h * 0.18, w * 0.52 * pulse);
    haze.addColorStop(0, 'rgba(254, 243, 199, 0.20)');
    haze.addColorStop(0.45, 'rgba(251, 191, 36, 0.07)');
    haze.addColorStop(1, 'rgba(251, 191, 36, 0)');
    ctx.fillStyle = haze;
    ctx.fillRect(0, 0, w, h * 0.65);
  }
  ctx.restore();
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

function drawEightPointStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  rotationRad = 0
): void {
  ctx.save();
  ctx.translate(cx, cy);
  if (rotationRad !== 0) ctx.rotate(rotationRad);
  ctx.strokeRect(-radius, -radius, radius * 2, radius * 2);
  ctx.rotate(Math.PI / 4);
  ctx.strokeRect(-radius, -radius, radius * 2, radius * 2);
  ctx.restore();
}

function drawCleanCrescent(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  color: string,
  haloRgb: string,
  pulse = 1
): void {
  // Soft radiant halo behind crescent
  const haloR = radius * 3.5 * pulse;
  const halo = ctx.createRadialGradient(cx, cy, radius * 0.25, cx, cy, haloR);
  halo.addColorStop(0, `rgba(${haloRgb}, ${(0.38 * pulse).toFixed(3)})`);
  halo.addColorStop(0.45, `rgba(${haloRgb}, 0.12)`);
  halo.addColorStop(1, `rgba(${haloRgb}, 0)`);
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, haloR, 0, Math.PI * 2);
  ctx.fill();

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

function drawLanterns(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number
): void {
  const specs = [
    { x: w * 0.13, len: h * 0.13, size: w * 0.023, phase: 0, speed: 1.05 },
    { x: w * 0.24, len: h * 0.085, size: w * 0.017, phase: 1.8, speed: 1.25 },
    { x: w * 0.84, len: h * 0.145, size: w * 0.025, phase: 3.1, speed: 0.92 },
  ];
  ctx.save();
  for (const s of specs) {
    const swayAngle = t > 0 ? Math.sin(t * s.speed + s.phase) * 0.042 : 0;
    const glowPulse = t > 0 ? 0.92 + Math.sin(t * 2.1 + s.phase) * 0.14 : 1;

    ctx.save();
    ctx.translate(s.x, 0);
    ctx.rotate(swayAngle);

    // Cord
    ctx.strokeStyle = 'rgba(253, 230, 138, 0.58)';
    ctx.lineWidth = Math.max(1.5, w * 0.0022);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, s.len);
    ctx.stroke();

    // Soft halo
    const glowR = s.size * 4.8 * glowPulse;
    const glow = ctx.createRadialGradient(
      0,
      s.len + s.size * 1.15,
      s.size * 0.2,
      0,
      s.len + s.size * 1.15,
      glowR
    );
    glow.addColorStop(0, 'rgba(253, 224, 71, 0.42)');
    glow.addColorStop(0.48, 'rgba(245, 158, 11, 0.15)');
    glow.addColorStop(1, 'rgba(245, 158, 11, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, s.len + s.size * 1.15, glowR, 0, Math.PI * 2);
    ctx.fill();

    // Cap
    ctx.fillStyle = 'rgba(245, 158, 11, 0.95)';
    drawRoundedRectPath(ctx, -s.size * 0.62, s.len, s.size * 1.24, s.size * 0.36, s.size * 0.16);
    ctx.fill();

    // Body
    ctx.fillStyle = 'rgba(254, 240, 138, 0.9)';
    ctx.beginPath();
    ctx.moveTo(-s.size * 0.72, s.len + s.size * 0.4);
    ctx.lineTo(s.size * 0.72, s.len + s.size * 0.4);
    ctx.lineTo(s.size * 0.5, s.len + s.size * 1.88);
    ctx.lineTo(-s.size * 0.5, s.len + s.size * 1.88);
    ctx.closePath();
    ctx.fill();

    // Warm flame core
    ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
    ctx.beginPath();
    ctx.arc(0, s.len + s.size * 1.12, s.size * 0.28 * glowPulse, 0, Math.PI * 2);
    ctx.fill();

    // Base
    ctx.fillStyle = 'rgba(180, 83, 9, 0.78)';
    ctx.fillRect(-s.size * 0.6, s.len + s.size * 1.88, s.size * 1.2, s.size * 0.22);

    ctx.restore();
  }
  ctx.restore();
}

function drawOledGeometry(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number
): void {
  ctx.save();

  // Outer & inner pointed Islamic mihrab arches
  const archW = w * 0.80;
  const left = (w - archW) / 2;
  const right = left + archW;
  const baseY = h * 0.94;
  const shoulderY = h * 0.40;
  const apexY = h * 0.27;

  const breath = t > 0 ? 0.9 + Math.sin(t * 1.1) * 0.1 : 1;

  ctx.strokeStyle = `rgba(52, 211, 153, ${(0.18 * breath).toFixed(3)})`;
  ctx.lineWidth = Math.max(1.6, w * 0.0026);
  ctx.beginPath();
  ctx.moveTo(left, baseY);
  ctx.lineTo(left, shoulderY);
  ctx.quadraticCurveTo(left, apexY + (shoulderY - apexY) * 0.2, w / 2, apexY);
  ctx.quadraticCurveTo(right, apexY + (shoulderY - apexY) * 0.2, right, shoulderY);
  ctx.lineTo(right, baseY);
  ctx.stroke();

  const inset = w * 0.03;
  ctx.strokeStyle = `rgba(253, 230, 138, ${(0.11 * breath).toFixed(3)})`;
  ctx.lineWidth = Math.max(1, w * 0.0016);
  ctx.beginPath();
  ctx.moveTo(left + inset, baseY);
  ctx.lineTo(left + inset, shoulderY + inset * 0.6);
  ctx.quadraticCurveTo(left + inset, apexY + inset + (shoulderY - apexY) * 0.2, w / 2, apexY + inset);
  ctx.quadraticCurveTo(right - inset, apexY + inset + (shoulderY - apexY) * 0.2, right - inset, shoulderY + inset * 0.6);
  ctx.lineTo(right - inset, baseY);
  ctx.stroke();

  // Subtle crest glow & slowly rotating 8-point star
  const sy = h * 0.34;
  const glow = ctx.createRadialGradient(w / 2, sy, 0, w / 2, sy, w * 0.16 * breath);
  glow.addColorStop(0, 'rgba(16, 185, 129, 0.16)');
  glow.addColorStop(1, 'rgba(16, 185, 129, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(w / 2, sy, w * 0.16 * breath, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(253, 230, 138, 0.34)';
  ctx.lineWidth = Math.max(1.5, w * 0.0024);
  drawEightPointStar(ctx, w / 2, sy, w * 0.025, t > 0 ? t * 0.12 : 0);

  ctx.restore();
}

function drawFloatingMotes(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  rgb: string
): void {
  if (t <= 0) return;
  const motes = [
    { x: 0.18, y: 0.56, r: 0.0032, spd: 0.018, ph: 0.4 },
    { x: 0.33, y: 0.48, r: 0.0026, spd: 0.013, ph: 1.7 },
    { x: 0.52, y: 0.58, r: 0.0030, spd: 0.020, ph: 2.9 },
    { x: 0.72, y: 0.49, r: 0.0024, spd: 0.015, ph: 4.1 },
    { x: 0.85, y: 0.55, r: 0.0028, spd: 0.012, ph: 5.3 },
    { x: 0.25, y: 0.38, r: 0.0022, spd: 0.010, ph: 3.6 },
  ];
  ctx.save();
  for (const m of motes) {
    const yy = ((m.y - t * m.spd) % 0.55 + 0.55) % 0.55 + 0.08;
    const xx = m.x + Math.sin(t * 0.9 + m.ph) * 0.018;
    const alpha = 0.22 + 0.35 * (0.5 + 0.5 * Math.sin(t * 1.8 + m.ph));
    ctx.fillStyle = `rgba(${rgb}, ${alpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(w * xx, h * yy, w * m.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawMosqueSilhouette(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  effectiveScene: Exclude<LockscreenWallpaperScene, 'auto' | 'oled'>,
  t: number
): void {
  const horizonY = h * 0.61;
  ctx.save();

  // Distant misty hills layer
  ctx.fillStyle =
    effectiveScene === 'night'
      ? 'rgba(12, 24, 52, 0.48)'
      : effectiveScene === 'ramadhan'
        ? 'rgba(28, 16, 62, 0.48)'
        : effectiveScene === 'emerald'
          ? 'rgba(6, 62, 52, 0.46)'
          : effectiveScene === 'dawn'
            ? 'rgba(36, 44, 74, 0.46)'
            : 'rgba(42, 34, 56, 0.46)';
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, horizonY + h * 0.01);
  ctx.quadraticCurveTo(w * 0.22, horizonY - h * 0.06, w * 0.48, horizonY + h * 0.005);
  ctx.quadraticCurveTo(w * 0.78, horizonY - h * 0.07, w, horizonY + h * 0.015);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  // Atmospheric horizon mist band
  const mist = ctx.createLinearGradient(0, horizonY - h * 0.05, 0, horizonY + h * 0.08);
  mist.addColorStop(0, 'rgba(255, 248, 224, 0)');
  mist.addColorStop(0.5, 'rgba(255, 248, 224, 0.14)');
  mist.addColorStop(1, 'rgba(255, 248, 224, 0)');
  ctx.fillStyle = mist;
  ctx.fillRect(0, horizonY - h * 0.05, w, h * 0.13);

  const baseColor =
    effectiveScene === 'night'
      ? '#040a15'
      : effectiveScene === 'ramadhan'
        ? '#09061b'
        : effectiveScene === 'emerald'
          ? '#031c18'
          : effectiveScene === 'dawn'
            ? '#0b1427'
            : '#0d121e';

  ctx.fillStyle = baseColor;
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, horizonY + h * 0.044);
  ctx.lineTo(w * 0.09, horizonY + h * 0.032);
  ctx.lineTo(w * 0.16, horizonY + h * 0.05);
  ctx.lineTo(w * 0.24, horizonY + h * 0.025);
  ctx.lineTo(w * 0.34, horizonY + h * 0.015);
  ctx.lineTo(w * 0.66, horizonY + h * 0.015);
  ctx.lineTo(w * 0.78, horizonY + h * 0.03);
  ctx.lineTo(w * 0.89, horizonY + h * 0.042);
  ctx.lineTo(w, horizonY + h * 0.036);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  // Main Dome
  const cx = w * 0.45;
  const domeR = w * 0.168;
  ctx.beginPath();
  ctx.arc(cx, horizonY + h * 0.015, domeR, Math.PI, 0, false);
  ctx.quadraticCurveTo(cx + domeR * 0.65, horizonY - domeR * 0.92, cx, horizonY - domeR * 1.18);
  ctx.quadraticCurveTo(cx - domeR * 0.65, horizonY - domeR * 0.92, cx - domeR, horizonY + h * 0.015);
  ctx.closePath();
  ctx.fill();

  // Secondary dome
  const lx = w * 0.25;
  const lR = w * 0.075;
  ctx.beginPath();
  ctx.arc(lx, horizonY + h * 0.02, lR, Math.PI, 0, false);
  ctx.closePath();
  ctx.fill();

  // Right minaret
  const mx = w * 0.655;
  const mw = w * 0.032;
  const mTop = horizonY - h * 0.225;
  ctx.beginPath();
  ctx.moveTo(mx - mw * 0.75, horizonY + h * 0.02);
  ctx.lineTo(mx - mw * 0.5, mTop + h * 0.045);
  ctx.lineTo(mx, mTop);
  ctx.lineTo(mx + mw * 0.5, mTop + h * 0.045);
  ctx.lineTo(mx + mw * 0.75, horizonY + h * 0.02);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(mx - mw * 0.88, mTop + h * 0.068, mw * 1.76, h * 0.008);

  // Left minaret
  const mx2 = w * 0.165;
  const mw2 = w * 0.024;
  const mTop2 = horizonY - h * 0.16;
  ctx.beginPath();
  ctx.moveTo(mx2 - mw2 * 0.72, horizonY + h * 0.045);
  ctx.lineTo(mx2 - mw2 * 0.48, mTop2 + h * 0.036);
  ctx.lineTo(mx2, mTop2);
  ctx.lineTo(mx2 + mw2 * 0.48, mTop2 + h * 0.036);
  ctx.lineTo(mx2 + mw2 * 0.72, horizonY + h * 0.045);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(mx2 - mw2 * 0.86, mTop2 + h * 0.052, mw2 * 1.72, h * 0.006);

  // Golden finials
  ctx.fillStyle = 'rgba(253, 224, 71, 0.84)';
  ctx.fillRect(cx - 1.5, horizonY - domeR * 1.3, 3, domeR * 0.16);
  ctx.beginPath();
  ctx.arc(cx, horizonY - domeR * 1.32, w * 0.0085, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(mx - 1.5, mTop - h * 0.018, 3, h * 0.02);
  ctx.fillRect(mx2 - 1, mTop2 - h * 0.014, 2, h * 0.016);

  // Warm illuminated arched mosque windows (with gentle flicker during live preview)
  const winGlow = t > 0 ? 0.65 + 0.18 * Math.sin(t * 2.2) : 0.7;
  ctx.fillStyle = `rgba(253, 224, 125, ${winGlow.toFixed(3)})`;
  for (const wxFrac of [0.36, 0.405, 0.45, 0.495, 0.54]) {
    const wx = w * wxFrac;
    const wy = horizonY + h * 0.034;
    const ww = w * 0.015;
    const wh = h * 0.018;
    drawRoundedRectPath(ctx, wx - ww / 2, wy, ww, wh, ww / 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(mx, mTop + h * 0.06, w * 0.0045, 0, Math.PI * 2);
  ctx.arc(mx2, mTop2 + h * 0.045, w * 0.0038, 0, Math.PI * 2);
  ctx.fill();

  // Soaring silhouette birds with subtle glide in live preview
  ctx.strokeStyle = baseColor;
  ctx.lineWidth = Math.max(2, w * 0.0028);
  ctx.lineCap = 'round';
  const birds = [
    { x: 0.16, y: 0.44, s: 0.014, ph: 0 },
    { x: 0.22, y: 0.40, s: 0.012, ph: 1.2 },
    { x: 0.28, y: 0.43, s: 0.011, ph: 2.4 },
    { x: 0.52, y: 0.37, s: 0.013, ph: 0.7 },
    { x: 0.76, y: 0.42, s: 0.011, ph: 3.1 },
  ];
  for (const b of birds) {
    const driftX = t > 0 ? Math.sin(t * 0.22 + b.ph) * 0.025 : 0;
    const flap = t > 0 ? Math.sin(t * 3.8 + b.ph) * 0.18 : 0;
    const bx = w * (b.x + driftX);
    const by = h * b.y;
    const bs = w * b.s;
    ctx.beginPath();
    ctx.moveTo(bx - bs, by + bs * (0.25 + flap));
    ctx.quadraticCurveTo(bx - bs * 0.45, by - bs * (0.35 - flap * 0.5), bx, by);
    ctx.quadraticCurveTo(bx + bs * 0.45, by - bs * (0.35 - flap * 0.5), bx + bs, by + bs * (0.25 + flap));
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
  if (canvas.width !== w) canvas.width = w;
  if (canvas.height !== h) canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const tSec = opts.animTimeSec || 0;
  const scene = resolveEffectiveScene(opts.config.scene);
  const layoutLeft = opts.config.layoutStyle === 'left';
  ctx.clearRect(0, 0, w, h);

  let drewCustomPhoto = false;
  if (opts.customPhotoImg && opts.customPhotoImg.complete && opts.customPhotoImg.naturalWidth > 0) {
    const img = opts.customPhotoImg;
    const scale = Math.max(w / img.width, h / img.height);
    const dw = img.width * scale;
    const dh = img.height * scale;
    ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
    drewCustomPhoto = true;
  } else if (opts.customPhotoDataUrl) {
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
      drawOledGeometry(ctx, w, h, tSec);
      drawFloatingMotes(ctx, w, h, tSec, '110, 231, 183');
    } else {
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      if (scene === 'sunset') {
        grad.addColorStop(0, '#3e4f88');
        grad.addColorStop(0.26, '#8a5b8d');
        grad.addColorStop(0.46, '#e87a4e');
        grad.addColorStop(0.60, '#f5bc73');
        grad.addColorStop(0.74, '#1b2133');
        grad.addColorStop(1, '#070b14');
      } else if (scene === 'dawn') {
        grad.addColorStop(0, '#0c1638');
        grad.addColorStop(0.30, '#284378');
        grad.addColorStop(0.54, '#be6e82');
        grad.addColorStop(0.66, '#f3c292');
        grad.addColorStop(1, '#090f1e');
      } else if (scene === 'emerald') {
        grad.addColorStop(0, '#0b3e37');
        grad.addColorStop(0.36, '#116f61');
        grad.addColorStop(0.58, '#2ba58e');
        grad.addColorStop(0.76, '#082923');
        grad.addColorStop(1, '#031210');
      } else if (scene === 'ramadhan') {
        grad.addColorStop(0, '#0b0824');
        grad.addColorStop(0.34, '#1e1a52');
        grad.addColorStop(0.56, '#54219f');
        grad.addColorStop(0.72, '#1d183b');
        grad.addColorStop(1, '#060512');
      } else {
        grad.addColorStop(0, '#040917');
        grad.addColorStop(0.36, '#0c1b3e');
        grad.addColorStop(0.58, '#1d396a');
        grad.addColorStop(0.76, '#091226');
        grad.addColorStop(1, '#030711');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Subtle Islamic 8-point crest watermark
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.07)';
      ctx.lineWidth = Math.max(1.2, w * 0.002);
      drawEightPointStar(ctx, w * 0.5, h * 0.34, w * 0.14, tSec > 0 ? tSec * 0.04 : 0);
      ctx.restore();

      const sunPulse = tSec > 0 ? 0.94 + Math.sin(tSec * 0.9) * 0.08 : 1;
      if (scene === 'sunset' || scene === 'dawn') {
        const sunGrad = ctx.createRadialGradient(
          w * 0.52,
          h * 0.56,
          0,
          w * 0.52,
          h * 0.56,
          w * 0.58 * sunPulse
        );
        sunGrad.addColorStop(0, 'rgba(255, 232, 168, 0.62)');
        sunGrad.addColorStop(0.44, 'rgba(249, 148, 86, 0.28)');
        sunGrad.addColorStop(1, 'rgba(249, 148, 86, 0)');
        ctx.fillStyle = sunGrad;
        ctx.fillRect(0, h * 0.22, w, h * 0.56);
      } else if (scene === 'emerald') {
        const aura = ctx.createRadialGradient(
          w * 0.5,
          h * 0.52,
          0,
          w * 0.5,
          h * 0.52,
          w * 0.56 * sunPulse
        );
        aura.addColorStop(0, 'rgba(110, 231, 183, 0.34)');
        aura.addColorStop(0.5, 'rgba(16, 185, 129, 0.12)');
        aura.addColorStop(1, 'rgba(16, 185, 129, 0)');
        ctx.fillStyle = aura;
        ctx.fillRect(0, h * 0.22, w, h * 0.56);
      }

      if (scene === 'night' || scene === 'ramadhan' || scene === 'dawn') {
        const starSpecs: Array<[number, number, number, number]> = [
          [0.11, 0.13, 0.0032, 0.2], [0.27, 0.08, 0.0024, 1.5],
          [0.45, 0.17, 0.0036, 2.7], [0.70, 0.10, 0.0028, 3.8],
          [0.86, 0.21, 0.0034, 0.9], [0.18, 0.28, 0.0026, 2.1],
          [0.63, 0.27, 0.0022, 4.3], [0.79, 0.34, 0.0030, 5.1],
          [0.35, 0.33, 0.0025, 1.1], [0.91, 0.13, 0.0024, 3.4],
          [0.52, 0.11, 0.0029, 4.8], [0.08, 0.23, 0.0023, 2.4],
          [0.74, 0.23, 0.0022, 0.5], [0.39, 0.24, 0.0020, 3.9],
          [0.58, 0.36, 0.0026, 1.8], [0.15, 0.38, 0.0020, 5.6],
        ];
        for (const [sx, sy, sr, ph] of starSpecs) {
          const twinkle = tSec > 0 ? 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(tSec * 2.1 + ph)) : 0.85;
          const px = w * sx;
          const py = h * sy;
          const pr = w * sr * (0.85 + twinkle * 0.3);
          ctx.fillStyle = `rgba(255, 255, 255, ${(0.24 * twinkle).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(px, py, pr * 2.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = `rgba(255, 255, 255, ${(0.92 * twinkle).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(px, py, pr, 0, Math.PI * 2);
          ctx.fill();
        }
        if (scene === 'ramadhan') {
          drawLanterns(ctx, w, h, tSec);
          drawCleanCrescent(ctx, w * 0.72, h * 0.23, w * 0.044, 'rgba(253, 224, 71, 0.96)', '253, 224, 71', sunPulse);
        } else if (scene === 'night') {
          drawCleanCrescent(ctx, w * 0.78, h * 0.21, w * 0.036, 'rgba(253, 230, 138, 0.94)', '253, 230, 138', sunPulse);
        }
      }

      drawFloatingMotes(
        ctx,
        w,
        h,
        tSec,
        scene === 'sunset' || scene === 'ramadhan' || scene === 'dawn'
          ? '253, 230, 138'
          : '167, 243, 208'
      );

      drawMosqueSilhouette(ctx, w, h, scene, tSec);

      if (opts.config.weatherAdaptive) {
        drawWeatherAtmosphere(ctx, w, h, resolveWeatherMood(opts.weatherText), tSec);
      }
    }
  }

  // Contrast scrim across lower half
  if (scene !== 'oled' || drewCustomPhoto) {
    const scrimAlpha = Math.min(0.86, Math.max(0.24, opts.config.overlayDim + 0.24));
    const scrim = ctx.createLinearGradient(0, h * 0.44, 0, h);
    scrim.addColorStop(0, 'rgba(4, 8, 18, 0)');
    scrim.addColorStop(0.30, `rgba(4, 8, 18, ${(scrimAlpha * 0.48).toFixed(2)})`);
    scrim.addColorStop(0.68, `rgba(4, 8, 18, ${(scrimAlpha * 0.88).toFixed(2)})`);
    scrim.addColorStop(1, `rgba(3, 6, 14, ${Math.min(0.96, scrimAlpha + 0.2).toFixed(2)})`);
    ctx.fillStyle = scrim;
    ctx.fillRect(0, h * 0.44, w, h * 0.56);
  }

  // Optional simulated lockscreen clock for preview clarity
  if (opts.includeSimulatedClock) {
    ctx.save();
    ctx.fillStyle = 'rgba(241, 245, 249, 0.92)';
    ctx.font = `600 ${Math.round(w * 0.036)}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.fillText(`☾ ${opts.hijriLabel}`, w * 0.08, h * 0.085);

    ctx.fillStyle = 'rgba(248, 250, 252, 0.96)';
    ctx.font = `700 ${Math.round(w * 0.21)}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.fillText(opts.clockStr, w * 0.075, h * 0.195);

    ctx.fillStyle = 'rgba(241, 245, 249, 0.9)';
    ctx.font = `500 ${Math.round(w * 0.038)}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.fillText(opts.gregorianLabel, w * 0.08, h * 0.235);
    ctx.restore();
  }

  // Device safe-zone presets matching native LockscreenWallpaperHelper.kt
  const safePreset = opts.config.safeZonePreset || 'default';
  const bottomSafeRatio =
    safePreset === 'samsung'
      ? 0.875
      : safePreset === 'xiaomi'
        ? 0.892
        : safePreset === 'pixel'
          ? 0.912
          : 0.905;
  const widthRatio = safePreset === 'samsung' || safePreset === 'xiaomi' ? 0.82 : 0.84;
  const wisdomTopRatio =
    safePreset === 'samsung'
      ? 0.56
      : safePreset === 'xiaomi'
        ? 0.58
        : safePreset === 'pixel'
          ? 0.62
          : 0.60;
  const schedTopRatio =
    safePreset === 'samsung'
      ? 0.70
      : safePreset === 'xiaomi'
        ? 0.72
        : safePreset === 'pixel'
          ? 0.75
          : 0.74;

  const bottomSafeY = h * bottomSafeRatio;
  const fixedCardH = w * 0.145;
  const fixedCardTop = bottomSafeY - fixedCardH - w * 0.058;
  let preArabLines: string[] = [];
  let preTransLines: string[] = [];
  if (opts.config.showWisdom) {
    ctx.save();
    ctx.font = `700 ${Math.round(w * 0.05)}px "Amiri", serif`;
    preArabLines = wrapTextLines(ctx, opts.wisdom.arabic, w * widthRatio, 2);
    ctx.font = `500 ${Math.round(w * 0.0305)}px "Plus Jakarta Sans", system-ui, sans-serif`;
    preTransLines = wrapTextLines(ctx, opts.wisdom.translation, w * widthRatio, 3);
    ctx.restore();
  }
  const estHeaderH =
    (opts.config.showRamadhanBadge && opts.ramadhanBadgeText ? w * 0.022 : 0) +
    (opts.config.showLocationBadge !== false ? w * 0.088 : w * 0.028);
  const estWisdomH = opts.config.showWisdom
    ? preArabLines.length * w * 0.066 + w * 0.008 + preTransLines.length * w * 0.041 + w * 0.014 + w * 0.042
    : 0;
  let cursorY = h * (opts.config.showWisdom ? wisdomTopRatio : schedTopRatio);
  if (opts.config.showWisdom && opts.config.showSchedule) {
    cursorY = Math.min(cursorY, Math.max(h * 0.42, fixedCardTop - estHeaderH - estWisdomH - w * 0.018));
  }
  const anchorX = layoutLeft ? w * 0.08 : w * 0.5;
  const textAlign: CanvasTextAlign = layoutLeft ? 'left' : 'center';

  if (opts.config.showRamadhanBadge && opts.ramadhanBadgeText) {
    ctx.save();
    ctx.font = `700 ${Math.round(w * 0.024)}px "Plus Jakarta Sans", system-ui, sans-serif`;
    const badgeText = opts.ramadhanBadgeText;
    const tw = ctx.measureText(badgeText).width;
    const padX = w * 0.032;
    const pillW = Math.min(w * 0.84, tw + padX * 2);
    const pillH = w * 0.056;
    const pillX = layoutLeft ? anchorX : w * 0.5 - pillW / 2;
    const pillY = cursorY - pillH;
    ctx.fillStyle = scene === 'oled' ? 'rgba(245, 158, 11, 0.15)' : 'rgba(245, 158, 11, 0.26)';
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.57)';
    ctx.lineWidth = Math.max(1.2, w * 0.002);
    drawRoundedRectPath(ctx, pillX, pillY, pillW, pillH, pillH / 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FDE68A';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(badgeText, pillX + pillW / 2, pillY + pillH / 2 + 1);
    ctx.restore();
    cursorY += w * 0.022;
  }

  if (opts.config.showLocationBadge && (opts.locationName || opts.hijriLabel)) {
    const city = (opts.locationName || '').split(',')[0]?.trim();
    const label = city ? `${city} · ${opts.hijriLabel}` : opts.hijriLabel;
    ctx.save();
    ctx.font = `700 ${Math.round(w * 0.0235)}px "Plus Jakarta Sans", system-ui, sans-serif`;
    const tw = ctx.measureText(label).width;
    const padX = w * 0.028;
    const pillW = Math.min(w * 0.84, tw + padX * 2);
    const pillH = w * 0.05;
    const pillX = layoutLeft ? anchorX : w * 0.5 - pillW / 2;
    const pillY = cursorY;
    ctx.fillStyle = 'rgba(10, 18, 34, 0.59)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.lineWidth = Math.max(1, w * 0.0018);
    drawRoundedRectPath(ctx, pillX, pillY, pillW, pillH, pillH / 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(241, 245, 249, 0.95)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const clipped =
      tw > pillW - padX * 1.4
        ? `${label.slice(0, Math.max(12, Math.floor((label.length * (pillW - padX * 2)) / tw)))}…`
        : label;
    ctx.fillText(clipped, pillX + pillW / 2, pillY + pillH / 2 + 1);
    ctx.restore();
    cursorY += pillH + w * 0.044;
  } else {
    cursorY += w * 0.032;
  }

  if (opts.config.showWisdom) {
    ctx.save();
    ctx.textAlign = textAlign;
    ctx.shadowColor = 'rgba(0,0,0,0.72)';
    ctx.shadowBlur = 14;

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 ${Math.round(w * 0.05)}px "Amiri", serif`;
    for (const line of preArabLines) {
      ctx.fillText(line, anchorX, cursorY);
      cursorY += w * 0.066;
    }

    cursorY += w * 0.008;
    ctx.fillStyle = 'rgba(248, 250, 252, 0.96)';
    ctx.font = `500 ${Math.round(w * 0.0305)}px "Plus Jakarta Sans", system-ui, sans-serif`;
    for (const line of preTransLines) {
      ctx.fillText(line, anchorX, cursorY);
      cursorY += w * 0.041;
    }

    cursorY += w * 0.010;
    ctx.fillStyle = 'rgba(167, 243, 208, 0.92)';
    ctx.font = `700 ${Math.round(w * 0.0245)}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.fillText(opts.wisdom.source, anchorX, cursorY);
    cursorY += w * 0.038;
    ctx.restore();
  } else {
    cursorY = Math.max(cursorY, h * (schedTopRatio + 0.02));
  }

  // Frosted Glass Prayer Schedule Card (6 times)
  if (opts.config.showSchedule) {
    ctx.save();
    const cardW = w * 0.88;
    const cardLeft = (w - cardW) / 2;
    const cardH = fixedCardH;
    const cardTop = opts.config.showWisdom ? Math.max(cursorY, fixedCardTop) : fixedCardTop;
    const cornerR = w * 0.032;

    ctx.fillStyle = scene === 'oled' ? 'rgba(10, 18, 16, 0.55)' : 'rgba(7, 14, 28, 0.52)';
    ctx.strokeStyle = scene === 'oled' ? 'rgba(52, 211, 153, 0.28)' : 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = Math.max(1.2, w * 0.002);
    drawRoundedRectPath(ctx, cardLeft, cardTop, cardW, cardH, cornerR);
    ctx.fill();
    ctx.stroke();

    const t = opts.timings;
    const gridItems: Array<{ key: WajibPrayerKey | 'Sunrise'; label: string; time: string }> = [
      { key: 'Fajr', label: 'Subuh', time: t?.Fajr || '--:--' },
      { key: 'Sunrise', label: 'Terbit', time: t?.Sunrise || '--:--' },
      { key: 'Dhuhr', label: 'Dzuhur', time: t?.Dhuhr || '--:--' },
      { key: 'Asr', label: 'Ashar', time: t?.Asr || '--:--' },
      { key: 'Maghrib', label: 'Maghrib', time: t?.Maghrib || '--:--' },
      { key: 'Isha', label: 'Isya', time: t?.Isha || '--:--' },
    ];
    const colW = cardW / 3;
    const rowH = cardH / 2;
    const pillPulse = tSec > 0 ? 0.65 + 0.35 * Math.sin(tSec * 2.4) : 1;

    gridItems.forEach((item, idx) => {
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      const cellCx = cardLeft + colW * (col + 0.5);
      const cellCy = cardTop + rowH * (row + 0.5);
      const isNext = item.key === opts.nextPrayerKey;

      if (isNext) {
        const bw = colW * 0.88;
        const bh = rowH * 0.78;
        ctx.fillStyle = `rgba(16, 185, 129, ${(0.36 + 0.1 * pillPulse).toFixed(3)})`;
        ctx.strokeStyle = `rgba(110, 231, 183, ${(0.62 + 0.25 * pillPulse).toFixed(3)})`;
        ctx.lineWidth = Math.max(1.2, w * 0.002);
        drawRoundedRectPath(ctx, cellCx - bw / 2, cellCy - bh / 2, bw, bh, bh * 0.42);
        ctx.fill();
        ctx.stroke();
      }

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = isNext ? '#A7F3D0' : 'rgba(203, 213, 225, 0.74)';
      ctx.font = `${isNext ? '700' : '500'} ${Math.round(w * 0.021)}px "Plus Jakarta Sans", system-ui, sans-serif`;
      ctx.fillText(item.label, cellCx, cellCy - w * 0.013);

      ctx.fillStyle = isNext ? '#FFFFFF' : 'rgba(241, 245, 249, 0.94)';
      ctx.font = `700 ${Math.round(w * 0.029)}px "Plus Jakarta Sans", system-ui, sans-serif`;
      ctx.fillText(item.time, cellCx, cellCy + w * 0.015);
    });

    cursorY = cardTop + cardH + w * 0.036;
    ctx.restore();
  }

  const showTomorrowLine = Boolean(opts.config.showTomorrowAfterIsha && opts.isAfterIsya);
  const personalNote = (opts.config.personalNote || '').trim();
  const extraFooterLines = (showTomorrowLine ? 1 : 0) + (personalNote ? 1 : 0);

  if (opts.config.showSunnahStrip) {
    const win = calculateSunnahWindows(opts.timings);
    if (win) {
      ctx.save();
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(203, 213, 225, 0.85)';
      ctx.font = `500 ${Math.round(w * 0.022)}px "Plus Jakarta Sans", system-ui, sans-serif`;
      const y = Math.min(cursorY, bottomSafeY - extraFooterLines * w * 0.03);
      ctx.fillText(win.summaryText, w * 0.5, y);
      cursorY = y + w * 0.03;
      ctx.restore();
    }
  }

  if (showTomorrowLine) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FDE68A';
    ctx.font = `700 ${Math.round(w * 0.0215)}px "Plus Jakarta Sans", system-ui, sans-serif`;
    const subuh = opts.timings?.Fajr || '--:--';
    const tail = opts.tomorrowFastingLabel ? ` · ${opts.tomorrowFastingLabel}` : ' · Siapkan Tahajud';
    const y = Math.min(cursorY, bottomSafeY - (personalNote ? w * 0.03 : 0));
    ctx.fillText(`Besok Subuh ${subuh}${tail}`, w * 0.5, y);
    cursorY = y + w * 0.03;
    ctx.restore();
  }

  if (personalNote) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(226, 232, 240, 0.9)';
    ctx.font = `italic 500 ${Math.round(w * 0.0225)}px "Plus Jakarta Sans", system-ui, sans-serif`;
    const noteDisplay = personalNote.length > 80 ? `${personalNote.slice(0, 77)}...` : personalNote;
    ctx.fillText(noteDisplay, w * 0.5, Math.min(cursorY, bottomSafeY));
    ctx.restore();
  }
}
