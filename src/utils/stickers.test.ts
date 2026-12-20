import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clampSticker,
  createPlacedSticker,
  decodeStickers,
  encodeStickers,
  MAX_CARD_STICKERS,
} from '../types/stickers';

test('createPlacedSticker assigns distinct perimeter slots for consecutive emblems', () => {
  const first = createPlacedSticker('gold-star', [], 's1');
  const second = createPlacedSticker('midnight-clock', [first], 's2');
  const third = createPlacedSticker('emblem-2027', [first, second], 's3');

  assert.notEqual(`${first.xPct},${first.yPct}`, `${second.xPct},${second.yPct}`);
  assert.notEqual(`${second.xPct},${second.yPct}`, `${third.xPct},${third.yPct}`);
});

test('clampSticker enforces safe card bounds, scale, and rotation limits', () => {
  const clamped = clampSticker({
    id: 'test-overflow',
    stickerId: 'gold-star',
    xPct: -40,
    yPct: 150,
    scale: 4.5,
    rotation: 190,
  });

  assert.equal(clamped.xPct, 10);
  assert.equal(clamped.yPct, 90);
  assert.equal(clamped.scale, 1.6);
  assert.equal(clamped.rotation, 45);
});

test('encodeStickers and decodeStickers round-trip and filter invalid IDs', () => {
  const items = [
    createPlacedSticker('gold-star', [], 's1'),
    createPlacedSticker('midnight-clock', [], 's2'),
  ];
  const encoded = encodeStickers(items);
  const decoded = decodeStickers(encoded);

  assert.equal(decoded.length, 2);
  assert.equal(decoded[0].stickerId, 'gold-star');
  assert.equal(decoded[1].stickerId, 'midnight-clock');
  assert.equal(decoded[0].xPct, items[0].xPct);
  assert.equal(decoded[0].rotation, items[0].rotation);

  const sanitized = decodeStickers('invalid-id:50:50:1:0,emblem-2027:80:20:1.1:-8');
  assert.equal(sanitized.length, 1);
  assert.equal(sanitized[0].stickerId, 'emblem-2027');
});

test('decodeStickers caps total stickers at MAX_CARD_STICKERS', () => {
  const raw = Array.from({ length: 10 }, (_, i) => `gold-star:${15 + i}:20:1:0`).join(',');
  assert.equal(decodeStickers(raw).length, MAX_CARD_STICKERS);
});
