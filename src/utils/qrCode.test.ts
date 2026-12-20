import test from 'node:test';
import assert from 'node:assert/strict';
import QRCode from 'qrcode';
import {
  buildWishShareUrl,
  generateScannableQrDataUrl,
  getQrMatrixMeta,
  pickQrErrorCorrection,
  resolveShareBaseUrl,
} from './qrCode';
import { decodeWishParams } from './newYearLogic';
import type { WishDraft } from '../types/wishes';

test('resolveShareBaseUrl strips existing query params and hash cleanly', () => {
  assert.equal(
    resolveShareBaseUrl('https://example.com/cards/?foo=bar#section'),
    'https://example.com/cards/'
  );
  assert.equal(
    resolveShareBaseUrl('https://meridian.test/'),
    'https://meridian.test/'
  );
});

test('buildWishShareUrl encodes full multilingual wish with stickers and round-trips cleanly', () => {
  const draft: WishDraft = {
    recipient: 'Priya & Aarav',
    sender: 'Rohan',
    message: 'Wishing you luminous mornings, warm tea, and brave horizons in 2027! ✨',
    theme: 'vermilion',
    seal: 'lotus',
    category: 'hope',
    locale: 'hi',
    stickers: [
      { id: 's1', stickerId: 'gold-star', xPct: 16, yPct: 22, scale: 1, rotation: -6 },
      { id: 's2', stickerId: 'emblem-2027', xPct: 84, yPct: 22, scale: 1.12, rotation: 8 },
    ],
  };

  const url = buildWishShareUrl(draft, 'https://meridian2027.example/app');
  const parsed = new URL(url);
  assert.equal(parsed.origin + parsed.pathname, 'https://meridian2027.example/app');

  const decoded = decodeWishParams(parsed.search);
  assert.ok(decoded);
  assert.equal(decoded.recipient, draft.recipient);
  assert.equal(decoded.sender, draft.sender);
  assert.equal(decoded.message, draft.message);
  assert.equal(decoded.theme, draft.theme);
  assert.equal(decoded.seal, draft.seal);
  assert.equal(decoded.category, draft.category);
  assert.equal(decoded.locale, draft.locale);
  assert.equal(decoded.stickers?.length, 2);
  assert.equal(decoded.stickers?.[0].stickerId, 'gold-star');
  assert.equal(decoded.stickers?.[1].stickerId, 'emblem-2027');
});

test('getQrMatrixMeta and QRCode.create handle short and max-length wishes with valid error correction', () => {
  const shortUrl = buildWishShareUrl(
    {
      recipient: 'Maya',
      sender: 'Alex',
      message: 'Happy New Year 2027!',
      theme: 'midnight',
      seal: 'star',
      category: 'hope',
    },
    'https://meridian2027.example/'
  );
  const shortMeta = getQrMatrixMeta(shortUrl);
  assert.equal(shortMeta.errorCorrectionLevel, 'M');
  assert.ok(shortMeta.moduleCount >= 21);

  const maxMessage = 'May every season of 2027 shine bright with courage, joy, kindness, peace, and wonder. '.repeat(4).slice(0, 260);
  const longUrl = buildWishShareUrl(
    {
      recipient: 'Dearest Friends and Family Across The World',
      sender: 'Alexandria Montgomery',
      message: maxMessage,
      theme: 'indigo',
      seal: 'crane',
      category: 'adventure',
      locale: 'ja',
      stickers: [
        { id: '1', stickerId: 'gold-star', xPct: 16, yPct: 22, scale: 1, rotation: -6 },
        { id: '2', stickerId: 'midnight-clock', xPct: 84, yPct: 22, scale: 1.08, rotation: 5 },
        { id: '3', stickerId: 'emblem-2027', xPct: 13, yPct: 54, scale: 1.12, rotation: -9 },
        { id: '4', stickerId: 'champagne', xPct: 87, yPct: 54, scale: 1, rotation: 6 },
        { id: '5', stickerId: 'crescent-moon', xPct: 24, yPct: 79, scale: 0.96, rotation: -12 },
        { id: '6', stickerId: 'lantern', xPct: 72, yPct: 79, scale: 1, rotation: 4 },
      ],
    },
    'https://ais-pre-hjohciohsbduaepb5r2vea-618738984319.asia-southeast1.run.app/'
  );

  assert.equal(pickQrErrorCorrection(longUrl), 'L');
  const longMeta = getQrMatrixMeta(longUrl);
  assert.ok(longMeta.version >= 1 && longMeta.version <= 40);
  assert.ok(longMeta.moduleCount > shortMeta.moduleCount);

  // Confirm raw matrix actually contains dark & light modules
  const qr = QRCode.create(longUrl, { errorCorrectionLevel: 'L' });
  let darkCount = 0;
  for (let r = 0; r < qr.modules.size; r++) {
    for (let c = 0; c < qr.modules.size; c++) {
      if (qr.modules.get(r, c)) darkCount++;
    }
  }
  const total = qr.modules.size * qr.modules.size;
  assert.ok(darkCount > total * 0.25 && darkCount < total * 0.75);
});

test('generateScannableQrDataUrl returns valid PNG data URL', async () => {
  const url = 'https://meridian2027.example/?to=Elena&from=Marcus&msg=Happy+New+Year+2027';
  const dataUrl = await generateScannableQrDataUrl(url, 320);
  assert.ok(dataUrl.startsWith('data:image/png;base64,'));
  assert.ok(dataUrl.length > 500);
});
