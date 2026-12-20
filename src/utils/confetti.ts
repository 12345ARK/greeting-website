import { CARD_THEMES, type CardThemeId } from '../types/wishes';

export type ConfettiShape = 'ribbon' | 'rect' | 'diamond' | 'star';

export interface ConfettiPoint {
  x: number;
  y: number;
}

export interface ConfettiParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  aspect: number;
  rotation: number;
  rotationSpeed: number;
  tilt: number;
  tiltSpeed: number;
  color: string;
  shape: ConfettiShape;
  life: number;
  maxLife: number;
  wobblePhase: number;
  wobbleSpeed: number;
  gravity: number;
  drag: number;
}

export interface ConfettiBurstOptions {
  count?: number;
  spreadRad?: number;
  baseAngleRad?: number;
  minSpeed?: number;
  maxSpeed?: number;
  palette?: string[];
  rng?: () => number;
}

const DEFAULT_BASE_PALETTE = ['#E5C27A', '#FFF2CC', '#F5EFE3', '#C94A38', '#C49B4E'];

/**
 * Editorial confetti palette harmoniously derived from the active card finish.
 */
export function getConfettiPalette(theme: CardThemeId): string[] {
  const t = CARD_THEMES[theme];
  const palette = [
    t.accent,
    '#FFF2CC',
    '#E5C27A',
    t.sealBg,
    theme === 'ivory' ? '#8A6C38' : '#F5EFE3',
    theme === 'indigo' ? '#9FC0EE' : '#D9A85B',
  ];
  return Array.from(new Set(palette));
}

/**
 * Pure generator for a celebratory confetti burst originating at (originX, originY).
 * Accepts an optional deterministic rng() for reproducible unit tests.
 */
export function createConfettiBurst(
  originX: number,
  originY: number,
  options: ConfettiBurstOptions = {}
): ConfettiParticle[] {
  const {
    count = 68,
    spreadRad = Math.PI * 0.92,
    baseAngleRad = -Math.PI / 2,
    minSpeed = 240,
    maxSpeed = 680,
    palette = DEFAULT_BASE_PALETTE,
    rng = Math.random,
  } = options;

  const safePalette = palette.length > 0 ? palette : DEFAULT_BASE_PALETTE;
  const shapes: ConfettiShape[] = ['ribbon', 'rect', 'diamond', 'star'];
  const particles: ConfettiParticle[] = [];

  for (let i = 0; i < count; i++) {
    const rAngle = rng() - 0.5;
    const isHaloSpark = i % 5 === 0;
    const angle = isHaloSpark
      ? rng() * Math.PI * 2
      : baseAngleRad + rAngle * spreadRad;
    const speedFactor = isHaloSpark ? 0.52 + rng() * 0.48 : rng();
    const speed = minSpeed + (maxSpeed - minSpeed) * speedFactor;

    const shape =
      i % 6 === 0
        ? 'star'
        : i % 4 === 0
          ? 'diamond'
          : shapes[Math.floor(rng() * shapes.length) % shapes.length];

    const size =
      shape === 'star'
        ? 6 + rng() * 6
        : shape === 'ribbon'
          ? 7 + rng() * 7
          : 5 + rng() * 5.5;

    const maxLife = 1.65 + rng() * 1.15;

    particles.push({
      x: originX + (rng() - 0.5) * 18,
      y: originY + (rng() - 0.5) * 12,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - (isHaloSpark ? 40 : 90),
      size,
      aspect: shape === 'ribbon' ? 2.4 + rng() * 1.1 : 0.65 + rng() * 0.45,
      rotation: rng() * Math.PI * 2,
      rotationSpeed: (rng() - 0.5) * 9,
      tilt: rng() * Math.PI * 2,
      tiltSpeed: 3.5 + rng() * 5.5,
      color: safePalette[i % safePalette.length],
      shape,
      life: maxLife,
      maxLife,
      wobblePhase: rng() * Math.PI * 2,
      wobbleSpeed: 4 + rng() * 4.5,
      gravity: 430 + rng() * 160,
      drag: 0.975 - rng() * 0.015,
    });
  }

  return particles;
}

/**
 * Pure physics update step advancing confetti particles and removing expired entries.
 */
export function stepConfettiParticles(
  particles: readonly ConfettiParticle[],
  dtSeconds: number
): ConfettiParticle[] {
  const dt = Number.isFinite(dtSeconds) ? Math.max(0, Math.min(0.05, dtSeconds)) : 0;
  if (dt === 0) return particles.filter((p) => p.life > 0);

  const dragFactor = Math.pow(0.55, dt);
  const next: ConfettiParticle[] = [];

  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    const life = p.life - dt;
    if (life <= 0) continue;

    const wobblePhase = p.wobblePhase + p.wobbleSpeed * dt;
    const perFrameDrag = Math.pow(p.drag, dt * 60);
    const vx = p.vx * perFrameDrag + Math.sin(wobblePhase) * 28 * dt * dragFactor;
    const vy = p.vy * perFrameDrag + p.gravity * dt;

    next.push({
      ...p,
      x: p.x + vx * dt,
      y: p.y + vy * dt,
      vx,
      vy,
      rotation: p.rotation + p.rotationSpeed * dt,
      tilt: p.tilt + p.tiltSpeed * dt,
      wobblePhase,
      life,
    });
  }

  return next;
}

/**
 * Draws a single confetti particle onto a 2D canvas context with 3D flip foreshortening.
 */
export function drawConfettiParticle(
  ctx: CanvasRenderingContext2D,
  p: ConfettiParticle
): void {
  const progress = 1 - p.life / p.maxLife;
  const alpha = progress > 0.68 ? Math.max(0, (1 - progress) / 0.32) : 1;
  if (alpha <= 0.01) return;

  const tiltScale = Math.cos(p.tilt);
  const absTilt = Math.max(0.18, Math.abs(tiltScale));

  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.rotation);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = p.color;

  if (p.shape === 'star') {
    const outer = p.size;
    const inner = p.size * 0.36;
    ctx.scale(1, Math.max(0.35, absTilt));
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const r = i % 2 === 0 ? outer : inner;
      const a = (i * Math.PI) / 4;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  } else if (p.shape === 'diamond') {
    const w = p.size * 0.65;
    const h = p.size * 0.95;
    ctx.scale(absTilt, 1);
    ctx.beginPath();
    ctx.moveTo(0, -h);
    ctx.lineTo(w, 0);
    ctx.lineTo(0, h);
    ctx.lineTo(-w, 0);
    ctx.closePath();
    ctx.fill();
  } else if (p.shape === 'ribbon') {
    const w = p.size * p.aspect;
    const h = p.size * 0.42;
    ctx.scale(1, absTilt);
    ctx.beginPath();
    ctx.roundRect(-w / 2, -h / 2, w, h, h * 0.4);
    ctx.fill();
  } else {
    const w = p.size;
    const h = p.size * p.aspect;
    ctx.scale(absTilt, 1);
    ctx.fillRect(-w / 2, -h / 2, w, h);
  }

  ctx.restore();
}
