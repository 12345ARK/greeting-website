import { useEffect, useRef, useState } from 'react';
import type { CardThemeId } from '../types/wishes';
import {
  createConfettiBurst,
  drawConfettiParticle,
  getConfettiPalette,
  stepConfettiParticles,
  type ConfettiParticle,
  type ConfettiPoint,
} from '../utils/confetti';

interface ConfettiBurstCanvasProps {
  burstKey: number;
  theme: CardThemeId;
  primaryOrigin: ConfettiPoint | null;
  secondaryOrigin?: ConfettiPoint | null;
  onComplete?: () => void;
}

export function ConfettiBurstCanvas({
  burstKey,
  theme,
  primaryOrigin,
  secondaryOrigin = null,
  onComplete,
}: ConfettiBurstCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<ConfettiParticle[]>([]);
  const rafRef = useRef<number | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const themeRef = useRef(theme);
  themeRef.current = theme;
  const primaryOriginRef = useRef(primaryOrigin);
  primaryOriginRef.current = primaryOrigin;
  const secondaryOriginRef = useRef(secondaryOrigin);
  secondaryOriginRef.current = secondaryOrigin;

  const [active, setActive] = useState(false);

  useEffect(() => {
    if (burstKey === 0) return;

    const width = window.innerWidth;
    const height = window.innerHeight;
    const originA = primaryOriginRef.current ?? { x: width * 0.5, y: height * 0.45 };
    const originB = secondaryOriginRef.current;
    const palette = getConfettiPalette(themeRef.current);

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setActive(true);
      const timer = window.setTimeout(() => {
        setActive(false);
        onCompleteRef.current?.();
      }, 900);
      return () => window.clearTimeout(timer);
    }

    const primaryBurst = createConfettiBurst(originA.x, originA.y, {
      count: 72,
      minSpeed: 230,
      maxSpeed: 690,
      spreadRad: Math.PI * 1.05,
      palette,
    });

    const secondaryBurst = originB
      ? createConfettiBurst(originB.x, originB.y, {
          count: 34,
          minSpeed: 200,
          maxSpeed: 540,
          spreadRad: Math.PI * 0.8,
          palette,
        })
      : [];

    particlesRef.current = [...primaryBurst, ...secondaryBurst];
    setActive(true);

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const syncSize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    syncSize();
    window.addEventListener('resize', syncSize);

    let lastTime = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      const nextParticles = stepConfettiParticles(particlesRef.current, dt);
      particlesRef.current = nextParticles;

      for (let i = 0; i < nextParticles.length; i++) {
        drawConfettiParticle(ctx, nextParticles[i]);
      }

      if (nextParticles.length > 0) {
        rafRef.current = window.requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
        rafRef.current = null;
        setActive(false);
        onCompleteRef.current?.();
      }
    };

    rafRef.current = window.requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('resize', syncSize);
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [burstKey]);

  return (
    <canvas
      ref={canvasRef}
      data-testid="confetti-canvas"
      data-confetti-active={active ? 'true' : 'false'}
      data-confetti-burst-key={burstKey}
      aria-hidden="true"
      className={`fixed inset-0 z-50 pointer-events-none transition-opacity duration-300 ${
        active ? 'opacity-100' : 'opacity-0'
      }`}
    />
  );
}
