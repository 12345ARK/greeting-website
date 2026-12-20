import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildWishRecord,
  decodeWishParams,
  encodeWishParams,
  filterWishes,
  getCountdownParts,
  getWorldCityTargets,
  hasValidationErrors,
  padTwo,
  SEEDED_WISHES,
  validateWishDraft,
} from './newYearLogic';

test('getCountdownParts returns accurate days, hours, minutes, seconds before midnight', () => {
  const target = Date.UTC(2027, 0, 1, 0, 0, 0);
  const now = target - (2 * 86400 + 3 * 3600 + 4 * 60 + 5) * 1000;
  const parts = getCountdownParts(target, now);

  assert.equal(parts.isArrived, false);
  assert.equal(parts.days, 2);
  assert.equal(parts.hours, 3);
  assert.equal(parts.minutes, 4);
  assert.equal(parts.seconds, 5);
  assert.ok(parts.yearProgressPct > 99 && parts.yearProgressPct < 100);
});

test('getCountdownParts clamps cleanly once 2027 arrives', () => {
  const target = Date.UTC(2027, 0, 1, 0, 0, 0);
  const parts = getCountdownParts(target, target + 5000);

  assert.equal(parts.isArrived, true);
  assert.equal(parts.days, 0);
  assert.equal(parts.hours, 0);
  assert.equal(parts.minutes, 0);
  assert.equal(parts.seconds, 0);
  assert.equal(parts.totalRemainingMs, 0);
  assert.equal(parts.yearProgressPct, 100);
});

test('padTwo pads single digits with leading zero', () => {
  assert.equal(padTwo(0), '00');
  assert.equal(padTwo(7), '07');
  assert.equal(padTwo(12), '12');
});

test('validateWishDraft reports required field errors and passes valid input', () => {
  const emptyErrors = validateWishDraft({ recipient: '  ', sender: '', message: 'short' });
  assert.equal(hasValidationErrors(emptyErrors), true);
  assert.ok(emptyErrors.recipient);
  assert.ok(emptyErrors.sender);
  assert.ok(emptyErrors.message);

  const validErrors = validateWishDraft({
    recipient: 'Maya',
    sender: 'Alex',
    message: 'Wishing you a calm and bright 2027 ahead.',
  });
  assert.equal(hasValidationErrors(validErrors), false);
});

test('encodeWishParams and decodeWishParams round-trip accurately with sanitization', () => {
  const draft = {
    recipient: 'Maya',
    sender: 'Alex',
    message: 'May every horizon in 2027 shine warmly.',
    theme: 'vermilion' as const,
    seal: 'crane' as const,
    category: 'hope' as const,
    locale: 'ja' as const,
  };

  const query = encodeWishParams(draft);
  const decoded = decodeWishParams(`?${query}`);
  assert.deepEqual(decoded, draft);

  // Invalid theme/seal/lang fallback gracefully
  const sanitized = decodeWishParams('?to=Leo&from=Sam&msg=Happy+New+Year+2027!&theme=neon&seal=rocket&lang=xx');
  assert.ok(sanitized);
  assert.equal(sanitized.theme, 'midnight');
  assert.equal(sanitized.seal, 'star');
  assert.equal(sanitized.category, 'hope');
  assert.equal(sanitized.locale, 'en');

  // Missing required fields returns null
  assert.equal(decodeWishParams('?to=Leo&from='), null);
});

test('filterWishes filters categories and mine accurately', () => {
  const mine = buildWishRecord(
    {
      recipient: 'Claire',
      sender: 'Sam',
      message: 'All the best in 2027.',
      theme: 'midnight',
      seal: 'star',
      category: 'hope',
    },
    'test-mine-1'
  );
  const combined = [mine, ...SEEDED_WISHES];

  assert.equal(filterWishes(combined, 'all').length, combined.length);
  assert.equal(filterWishes(combined, 'mine').length, 1);
  assert.equal(filterWishes(combined, 'mine')[0].id, 'test-mine-1');
  assert.ok(filterWishes(combined, 'gratitude').every((w) => w.category === 'gratitude'));
});

test('getWorldCityTargets orders Tokyo before Paris before New York', () => {
  const cities = getWorldCityTargets(Date.UTC(2026, 11, 20, 12, 0, 0));
  const tokyo = cities.find((c) => c.id === 'tokyo');
  const paris = cities.find((c) => c.id === 'paris');
  const ny = cities.find((c) => c.id === 'new-york');

  assert.ok(tokyo && paris && ny);
  assert.ok(tokyo.targetMs < paris.targetMs);
  assert.ok(paris.targetMs < ny.targetMs);
});
