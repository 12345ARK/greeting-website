import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import {
  SKY_MOODS,
  type FireworkStyleId,
  type SkyMoodId,
} from '../types/moods';
import { buildConstellationPattern } from '../utils/constellation';
import { soundEngine } from '../utils/soundEngine';

export interface SkyCanvasHandle {
  launchBurst: (clientX: number, clientY: number, overrideStyle?: FireworkStyleId) => void;
  launchSalute: () => void;
  launchLantern: (label: string) => void;
}

interface SkyCanvasProps {
  mood: SkyMoodId;
  fireworkStyle: FireworkStyleId;
  snowEnabled: boolean;
  constellationWord: string;
  showConstellation: boolean;
}

interface Star {
  x: number;
  y: number;
  radius: number;
  baseAlpha: number;
  twinkleSpeed: number;
  phase: number;
  tint: string;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
  drag: number;
  gravity: number;
  trail: Array<{ x: number; y: number }>;
  crackle?: boolean;
  reflect?: boolean;
}

interface Shell {
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetY: number;
  color: string;
  secondaryColor: string;
  style: FireworkStyleId;
  trail: Array<{ x: number; y: number }>;
}

interface SkyLantern {
  x: number;
  y: number;
  vy: number;
  swayAmp: number;
  swayFreq: number;
  phase: number;
  scale: number;
  alpha: number;
  label: string;
}

interface Snowflake {
  x: number;
  y: number;
  r: number;
  vy: number;
  swayAmp: number;
  phase: number;
  alpha: number;
}

interface ShootingStar {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  len: number;
}

export const SkyCanvas = forwardRef<SkyCanvasHandle, SkyCanvasProps>(function SkyCanvas(
  { mood, fireworkStyle, snowEnabled, constellationWord, showConstellation },
  ref
) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const propsRef = useRef({
    mood,
    fireworkStyle,
    snowEnabled,
    constellationWord,
    showConstellation,
  });
  propsRef.current = {
    mood,
    fireworkStyle,
    snowEnabled,
    constellationWord,
    showConstellation,
  };

  const constellationCacheRef = useRef<{
    word: string;
    pattern: ReturnType<typeof buildConstellationPattern>;
  }>({
    word: '',
    pattern: { nodes: [], edges: [] },
  });

  const actionsRef = useRef<{
    spawnShellAt: (
      targetX: number,
      targetY: number,
      paletteIdx?: number,
      style?: FireworkStyleId
    ) => void;
    spawnImmediateBurst: (
      x: number,
      y: number,
      paletteIdx?: number,
      style?: FireworkStyleId
    ) => void;
    spawnLantern: (label: string) => void;
    scheduleSalute: () => void;
  } | null>(null);

  useImperativeHandle(ref, () => ({
    launchBurst: (clientX: number, clientY: number, overrideStyle?: FireworkStyleId) => {
      actionsRef.current?.spawnImmediateBurst(
        clientX,
        clientY,
        undefined,
        overrideStyle ?? propsRef.current.fireworkStyle
      );
    },
    launchSalute: () => {
      actionsRef.current?.scheduleSalute();
    },
    launchLantern: (label: string) => {
      actionsRef.current?.spawnLantern(label);
    },
  }));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const starCount = Math.min(120, Math.floor((width * height) / 11500));
    const stars: Star[] = Array.from({ length: starCount }, () => {
      const tintRoll = Math.random();
      const tint =
        tintRoll < 0.55 ? '#F5EFE3' : tintRoll < 0.85 ? '#EED7A2' : '#CADAF5';
      return {
        x: Math.random() * width,
        y: Math.random() * height * 0.66,
        radius: 0.45 + Math.random() * 1.15,
        baseAlpha: 0.24 + Math.random() * 0.55,
        twinkleSpeed: 0.4 + Math.random() * 1.1,
        phase: Math.random() * Math.PI * 2,
        tint,
      };
    });

    const snowflakes: Snowflake[] = Array.from({ length: 65 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 0.9 + Math.random() * 2.1,
      vy: 18 + Math.random() * 26,
      swayAmp: 12 + Math.random() * 18,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.22 + Math.random() * 0.48,
    }));

    const shells: Shell[] = [];
    const sparks: Spark[] = [];
    const shootingStars: ShootingStar[] = [];
    const lanterns: SkyLantern[] = [
      {
        x: width * 0.16,
        y: height * 0.72,
        vy: 14,
        swayAmp: 12,
        swayFreq: 0.45,
        phase: 0.2,
        scale: 0.72,
        alpha: 0.55,
        label: '',
      },
      {
        x: width * 0.84,
        y: height * 0.58,
        vy: 11,
        swayAmp: 15,
        swayFreq: 0.38,
        phase: 2.1,
        scale: 0.6,
        alpha: 0.46,
        label: '',
      },
    ];

    const timers: number[] = [];
    const MAX_SPARKS = 240;

    const getActivePalettes = () => SKY_MOODS[propsRef.current.mood].fireworkPalettes;

    const spawnImmediateBurst = (
      x: number,
      y: number,
      paletteIdx?: number,
      requestedStyle?: FireworkStyleId
    ) => {
      if (sparks.length >= MAX_SPARKS) return;
      const palettes = getActivePalettes();
      const [primary, secondary] =
        palettes[
          paletteIdx !== undefined
            ? paletteIdx % palettes.length
            : Math.floor(Math.random() * palettes.length)
        ];
      const style = requestedStyle ?? propsRef.current.fireworkStyle;

      soundEngine.playFireworkBloom(style === 'willow' ? 0.9 : 0.65);

      if (style === 'ring') {
        const count = prefersReducedMotion ? 16 : 30;
        const speed = 2.6 + Math.random() * 0.7;
        for (let i = 0; i < count; i++) {
          if (sparks.length >= MAX_SPARKS) break;
          const angle = (Math.PI * 2 * i) / count;
          sparks.push({
            x,
            y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed * 0.88,
            life: 0,
            maxLife: 56 + Math.random() * 14,
            color: i % 2 === 0 ? primary : secondary,
            size: 1.9,
            drag: 0.968,
            gravity: 0.022,
            trail: [],
            reflect: i % 3 === 0,
          });
        }
        return;
      }

      if (style === 'willow') {
        const count = prefersReducedMotion ? 16 : 34;
        for (let i = 0; i < count; i++) {
          if (sparks.length >= MAX_SPARKS) break;
          const angle = Math.random() * Math.PI * 2;
          const speed = 1.4 + Math.random() * 2.5;
          sparks.push({
            x,
            y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 0.5,
            life: 0,
            maxLife: 88 + Math.random() * 36,
            color: i % 4 === 0 ? secondary : primary,
            size: 1.55,
            drag: 0.955,
            gravity: 0.056,
            trail: [],
            reflect: i % 3 === 0,
          });
        }
        return;
      }

      if (style === 'peony') {
        const count = prefersReducedMotion ? 16 : 36;
        for (let i = 0; i < count; i++) {
          if (sparks.length >= MAX_SPARKS) break;
          const angle = Math.random() * Math.PI * 2;
          const speed = 0.8 + Math.random() * 2.6;
          sparks.push({
            x,
            y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            life: 0,
            maxLife: 54 + Math.random() * 22,
            color: i % 2 === 0 ? primary : secondary,
            size: 2.1 + Math.random() * 1.1,
            drag: 0.95,
            gravity: 0.025,
            trail: [],
            reflect: i % 4 === 0,
          });
        }
        return;
      }

      // Default: chrysanthemum
      const innerCount = prefersReducedMotion ? 16 : 26;
      for (let i = 0; i < innerCount; i++) {
        if (sparks.length >= MAX_SPARKS) break;
        const angle = (Math.PI * 2 * i) / innerCount + (Math.random() - 0.5) * 0.08;
        const speed = 1.6 + Math.random() * 2.1;
        sparks.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0,
          maxLife: 54 + Math.random() * 26,
          color: i % 3 === 0 ? secondary : primary,
          size: 1.6 + Math.random() * 1.0,
          drag: 0.96,
          gravity: 0.034,
          trail: [],
          crackle: i % 8 === 0,
          reflect: i % 3 === 0,
        });
      }

      if (!prefersReducedMotion) {
        const outerCount = 14;
        for (let i = 0; i < outerCount; i++) {
          if (sparks.length >= MAX_SPARKS) break;
          const angle = Math.random() * Math.PI * 2;
          const speed = 3.0 + Math.random() * 1.9;
          sparks.push({
            x,
            y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            life: 0,
            maxLife: 68 + Math.random() * 32,
            color: primary,
            size: 1.2 + Math.random() * 0.85,
            drag: 0.955,
            gravity: 0.046,
            trail: [],
          });
        }
      }
    };

    const spawnShellAt = (
      targetX: number,
      targetY: number,
      paletteIdx?: number,
      style?: FireworkStyleId
    ) => {
      const palettes = getActivePalettes();
      const [primary, secondary] =
        palettes[
          paletteIdx !== undefined
            ? paletteIdx % palettes.length
            : Math.floor(Math.random() * palettes.length)
        ];
      const startX = targetX + (Math.random() - 0.5) * 90;
      const startY = height + 10;
      const travelTime = 42 + Math.random() * 12;
      const gravity = 0.095;
      const vx = (targetX - startX) / travelTime;
      const vy = (targetY - startY - 0.5 * gravity * travelTime * travelTime) / travelTime;

      shells.push({
        x: startX,
        y: startY,
        vx,
        vy,
        targetY,
        color: primary,
        secondaryColor: secondary,
        style: style ?? propsRef.current.fireworkStyle,
        trail: [],
      });
    };

    const spawnLantern = (label: string) => {
      soundEngine.playLanternRelease();
      lanterns.push({
        x: width * (0.18 + Math.random() * 0.64),
        y: height + 36,
        vy: 30 + Math.random() * 14,
        swayAmp: 14 + Math.random() * 14,
        swayFreq: 0.5 + Math.random() * 0.35,
        phase: Math.random() * Math.PI * 2,
        scale: 0.95 + Math.random() * 0.25,
        alpha: 0.92,
        label: label.slice(0, 20),
      });
      if (lanterns.length > 10) {
        lanterns.shift();
      }
    };

    const scheduleSalute = () => {
      const styles: FireworkStyleId[] = ['chrysanthemum', 'willow', 'ring', 'peony', 'willow'];
      const choreography = [
        { delay: 0, x: 0.25, y: 0.28, p: 0 },
        { delay: 260, x: 0.75, y: 0.25, p: 2 },
        { delay: 560, x: 0.5, y: 0.2, p: 1 },
        { delay: 900, x: 0.38, y: 0.32, p: 3 },
        { delay: 1220, x: 0.63, y: 0.29, p: 0 },
      ];
      choreography.forEach((shot, idx) => {
        const id = window.setTimeout(() => {
          spawnShellAt(width * shot.x, height * shot.y, shot.p, styles[idx]);
        }, shot.delay);
        timers.push(id);
      });
    };

    actionsRef.current = {
      spawnShellAt,
      spawnImmediateBurst,
      spawnLantern,
      scheduleSalute,
    };

    if (!prefersReducedMotion) {
      timers.push(
        window.setTimeout(() => {
          spawnImmediateBurst(width * 0.24, height * 0.27, 0, 'chrysanthemum');
        }, 650)
      );
      timers.push(
        window.setTimeout(() => {
          spawnImmediateBurst(width * 0.77, height * 0.24, 1, 'willow');
        }, 1250)
      );
    }

    let rafId = 0;
    let lastTime = performance.now();
    let ambientTimer = 0;
    let meteorTimer = 2800;

    const frame = (now: number) => {
      if (document.hidden) {
        lastTime = now;
        rafId = window.requestAnimationFrame(frame);
        return;
      }
      const dtMs = Math.min(48, now - lastTime);
      const dt = dtMs / 16.667;
      lastTime = now;
      const activeMood = SKY_MOODS[propsRef.current.mood];
      const horizonY = height * 0.66;

      ctx.clearRect(0, 0, width, height);

      // Gentle Aurora ribbon when in Aurora mood
      if (activeMood.auroraBand && !prefersReducedMotion) {
        const wave = Math.sin(now * 0.00045) * 40;
        const auroraGrad = ctx.createLinearGradient(0, height * 0.04, 0, height * 0.42);
        auroraGrad.addColorStop(0, 'rgba(94, 212, 184, 0)');
        auroraGrad.addColorStop(0.5, activeMood.auroraBand);
        auroraGrad.addColorStop(1, 'rgba(94, 212, 184, 0)');
        ctx.save();
        ctx.fillStyle = auroraGrad;
        ctx.beginPath();
        ctx.moveTo(0, height * 0.16 + wave * 0.3);
        ctx.bezierCurveTo(
          width * 0.32,
          height * 0.06 - wave,
          width * 0.68,
          height * 0.26 + wave,
          width,
          height * 0.12 - wave * 0.4
        );
        ctx.lineTo(width, height * 0.44);
        ctx.lineTo(0, height * 0.44);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // Twinkling background stars
      for (const star of stars) {
        const twinkle = prefersReducedMotion
          ? 1
          : 0.68 + 0.32 * Math.sin(now * 0.001 * star.twinkleSpeed + star.phase);
        ctx.globalAlpha = star.baseAlpha * twinkle;
        ctx.fillStyle = star.tint;
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Interactive Constellation Message in Stars
      if (propsRef.current.showConstellation) {
        const word = propsRef.current.constellationWord;
        if (constellationCacheRef.current.word !== word) {
          constellationCacheRef.current = {
            word,
            pattern: buildConstellationPattern(word),
          };
        }
        const { nodes, edges } = constellationCacheRef.current.pattern;
        if (nodes.length > 0) {
          ctx.save();
          ctx.strokeStyle = activeMood.accent;
          ctx.lineWidth = 0.85;
          ctx.globalAlpha = 0.34;
          ctx.beginPath();
          for (const edge of edges) {
            const a = nodes[edge.from];
            const b = nodes[edge.to];
            ctx.moveTo(a.x * width, a.y * height);
            ctx.lineTo(b.x * width, b.y * height);
          }
          ctx.stroke();

          for (let i = 0; i < nodes.length; i++) {
            const n = nodes[i];
            const pulse = prefersReducedMotion
              ? 1
              : 0.72 + 0.28 * Math.sin(now * 0.002 + i * 0.7);
            ctx.globalAlpha = 0.82 * pulse;
            ctx.fillStyle = '#FFF9EE';
            ctx.beginPath();
            ctx.arc(n.x * width, n.y * height, 2.2, 0, Math.PI * 2);
            ctx.fill();

            ctx.globalAlpha = 0.26 * pulse;
            ctx.fillStyle = activeMood.accent;
            ctx.beginPath();
            ctx.arc(n.x * width, n.y * height, 5.5, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
      }

      // Occasional Shooting Stars
      if (!prefersReducedMotion) {
        meteorTimer -= dtMs;
        if (meteorTimer <= 0 && shootingStars.length < 2) {
          meteorTimer = 5500 + Math.random() * 6000;
          shootingStars.push({
            x: width * (0.1 + Math.random() * 0.6),
            y: height * (0.04 + Math.random() * 0.2),
            vx: 6.5 + Math.random() * 3.5,
            vy: 2.8 + Math.random() * 1.6,
            life: 0,
            maxLife: 48,
            len: 68 + Math.random() * 44,
          });
        }
      }

      for (let i = shootingStars.length - 1; i >= 0; i--) {
        const m = shootingStars[i];
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        m.life += dt;
        const p = m.life / m.maxLife;
        if (p >= 1) {
          shootingStars.splice(i, 1);
          continue;
        }
        const alpha = Math.sin(p * Math.PI) * 0.85;
        const mag = Math.hypot(m.vx, m.vy) || 1;
        const tailX = m.x - (m.vx / mag) * m.len;
        const tailY = m.y - (m.vy / mag) * m.len;
        const grad = ctx.createLinearGradient(m.x, m.y, tailX, tailY);
        grad.addColorStop(0, `rgba(255, 249, 238, ${alpha})`);
        grad.addColorStop(1, 'rgba(255, 249, 238, 0)');
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(m.x, m.y);
        ctx.lineTo(tailX, tailY);
        ctx.stroke();
      }

      // Gentle Falling Winter Snow
      if (propsRef.current.snowEnabled && !prefersReducedMotion) {
        ctx.fillStyle = '#F5F7FA';
        for (const flake of snowflakes) {
          flake.y += (flake.vy * dtMs) / 1000;
          const sway = Math.sin(now * 0.0008 + flake.phase) * flake.swayAmp;
          if (flake.y > height + 10) {
            flake.y = -10;
            flake.x = Math.random() * width;
          }
          ctx.globalAlpha = flake.alpha;
          ctx.beginPath();
          ctx.arc(flake.x + sway, flake.y, flake.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }

      // Ambient distant fireworks
      if (!prefersReducedMotion) {
        ambientTimer += dtMs;
        if (ambientTimer > 4800) {
          ambientTimer = 0;
          const ax = width * (0.14 + Math.random() * 0.72);
          const ay = height * (0.16 + Math.random() * 0.25);
          spawnShellAt(ax, ay);
        }
      }

      // Rising Shells
      for (let i = shells.length - 1; i >= 0; i--) {
        const s = shells[i];
        s.trail.push({ x: s.x, y: s.y });
        if (s.trail.length > 5) s.trail.shift();

        s.vy += 0.095 * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;

        for (let t = 0; t < s.trail.length; t++) {
          const p = s.trail[t];
          ctx.globalAlpha = (t / s.trail.length) * 0.55;
          ctx.fillStyle = s.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, 1.4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;

        ctx.fillStyle = '#FFF9EE';
        ctx.beginPath();
        ctx.arc(s.x, s.y, 2.2, 0, Math.PI * 2);
        ctx.fill();

        if (s.vy >= -0.35 || s.y <= s.targetY) {
          spawnImmediateBurst(s.x, s.y, undefined, s.style);
          shells.splice(i, 1);
        }
      }

      // Firework Sparks + Ocean Water Reflections
      ctx.globalCompositeOperation = 'lighter';
      for (let i = sparks.length - 1; i >= 0; i--) {
        const sp = sparks[i];
        sp.trail.push({ x: sp.x, y: sp.y });
        if (sp.trail.length > 4) sp.trail.shift();

        sp.vx *= Math.pow(sp.drag, dt);
        sp.vy = sp.vy * Math.pow(sp.drag, dt) + sp.gravity * dt;
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.life += dt;

        const progress = sp.life / sp.maxLife;
        if (progress >= 1) {
          if (sp.crackle && Math.random() < 0.4 && sparks.length < MAX_SPARKS) {
            for (let k = 0; k < 3; k++) {
              const a = Math.random() * Math.PI * 2;
              sparks.push({
                x: sp.x,
                y: sp.y,
                vx: Math.cos(a) * 0.85,
                vy: Math.sin(a) * 0.85,
                life: 0,
                maxLife: 16,
                color: '#FFF4D8',
                size: 1,
                drag: 0.92,
                gravity: 0.02,
                trail: [],
              });
            }
          }
          sparks.splice(i, 1);
          continue;
        }

        const alpha = Math.pow(1 - progress, 1.5);
        if (sp.trail.length > 1) {
          ctx.beginPath();
          ctx.moveTo(sp.trail[0].x, sp.trail[0].y);
          for (let t = 1; t < sp.trail.length; t++) {
            ctx.lineTo(sp.trail[t].x, sp.trail[t].y);
          }
          ctx.strokeStyle = sp.color;
          ctx.globalAlpha = alpha * 0.48;
          ctx.lineWidth = sp.size * 0.9;
          ctx.stroke();
        }

        ctx.globalAlpha = alpha;
        ctx.fillStyle = sp.color;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.size * (1 - progress * 0.35), 0, Math.PI * 2);
        ctx.fill();

        // Rippled water reflection beneath the horizon line
        if (sp.reflect && sp.y < horizonY && window.scrollY < height * 0.7) {
          const distFromHorizon = horizonY - sp.y;
          const ry = horizonY + distFromHorizon * 0.45;
          if (ry < height) {
            const rippleX = sp.x + Math.sin(now * 0.008 + ry * 0.1) * 4;
            ctx.globalAlpha = alpha * 0.22;
            ctx.fillStyle = sp.color;
            ctx.beginPath();
            ctx.ellipse(rippleX, ry, sp.size * 2.8, 0.9, 0, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;

      // Sky Lanterns
      for (let i = lanterns.length - 1; i >= 0; i--) {
        const l = lanterns[i];
        if (!prefersReducedMotion) {
          l.y -= (l.vy * dtMs) / 1000;
        }
        const swayX = prefersReducedMotion
          ? 0
          : Math.sin(now * 0.001 * l.swayFreq + l.phase) * l.swayAmp;
        const lx = l.x + swayX;
        const ly = l.y;

        if (ly < -80) {
          lanterns.splice(i, 1);
          continue;
        }

        const fadeOut = ly < 120 ? Math.max(0, ly / 120) : 1;
        const effectiveAlpha = l.alpha * fadeOut;

        ctx.save();
        ctx.translate(lx, ly);
        ctx.scale(l.scale, l.scale);
        ctx.globalAlpha = effectiveAlpha;

        const halo = ctx.createRadialGradient(0, 0, 4, 0, 0, 38);
        halo.addColorStop(0, 'rgba(247, 196, 108, 0.38)');
        halo.addColorStop(0.5, 'rgba(219, 134, 52, 0.14)');
        halo.addColorStop(1, 'rgba(219, 134, 52, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(0, 0, 38, 0, Math.PI * 2);
        ctx.fill();

        const bodyGrad = ctx.createLinearGradient(0, -14, 0, 14);
        bodyGrad.addColorStop(0, '#F5CB83');
        bodyGrad.addColorStop(0.65, '#FFF1CC');
        bodyGrad.addColorStop(1, '#E09246');
        ctx.fillStyle = bodyGrad;
        ctx.beginPath();
        ctx.roundRect(-9.5, -13, 19, 24, [8, 8, 4, 4]);
        ctx.fill();

        ctx.fillStyle = '#FFF9E8';
        ctx.beginPath();
        ctx.arc(0, 10, 2.2, 0, Math.PI * 2);
        ctx.fill();

        if (l.label) {
          ctx.font = '500 10px "Plus Jakarta Sans", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = 'rgba(245, 239, 227, 0.85)';
          ctx.fillText(l.label, 0, 26);
        }

        ctx.restore();
      }

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);
    window.addEventListener('resize', resize);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      for (const id of timers) {
        window.clearTimeout(id);
      }
      actionsRef.current = null;
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      data-testid="sky-canvas"
      aria-hidden="true"
      className="fixed inset-0 w-full h-full pointer-events-none z-10"
    />
  );
});
