import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createConfettiBurst,
  getConfettiPalette,
  stepConfettiParticles,
} from './confetti';
import { CARD_THEMES, type CardThemeId } from '../types/wishes';

function makeSeededRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

test('createConfettiBurst spawns requested count with upward initial fountain velocity', () => {
  const rng = makeSeededRng(2027);
  const particles = createConfettiBurst(640, 360, {
    count: 60,
    rng,
  });

  assert.equal(particles.length, 60);
  const upwardCount = particles.filter((p) => p.vy < 0).length;
  assert.ok(upwardCount > 45, `expected most particles launching upward, got ${upwardCount}`);
  assert.ok(particles.every((p) => p.life > 0 && p.life === p.maxLife));
});

test('getConfettiPalette returns distinct colors anchored by each card theme accent', () => {
  const themes: CardThemeId[] = ['midnight', 'ivory', 'vermilion', 'indigo'];
  for (const theme of themes) {
    const palette = getConfettiPalette(theme);
    assert.ok(palette.length >= 4, `palette for ${theme} should have >= 4 swatches`);
    assert.equal(new Set(palette).size, palette.length);
    assert.ok(palette.includes(CARD_THEMES[theme].accent));
  }
});

test('stepConfettiParticles applies gravity, reduces life, and filters expired particles', () => {
  const rng = makeSeededRng(42);
  let particles = createConfettiBurst(300, 400, { count: 24, rng });
  const initialAvgVy =
    particles.reduce((sum, p) => sum + p.vy, 0) / particles.length;

  particles = stepConfettiParticles(particles, 0.04);
  const afterAvgVy =
    particles.reduce((sum, p) => sum + p.vy, 0) / particles.length;
  assert.ok(afterAvgVy > initialAvgVy, 'gravity should increase downward velocity');
  assert.ok(particles.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y)));

  // Advance well past maxLife to verify particles expire cleanly
  for (let i = 0; i < 120; i++) {
    particles = stepConfettiParticles(particles, 0.04);
  }
  assert.equal(particles.length, 0);
});

test('stepConfettiParticles handles zero and non-finite delta times safely', () => {
  const rng = makeSeededRng(99);
  const initial = createConfettiBurst(200, 200, { count: 10, rng });
  const afterZero = stepConfettiParticles(initial, 0);
  const afterNaN = stepConfettiParticles(initial, Number.NaN);

  assert.equal(afterZero.length, 10);
  assert.equal(afterNaN.length, 10);
  assert.ok(afterNaN.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y)));
});
