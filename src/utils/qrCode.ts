import QRCode from 'qrcode';
import type { WishDraft } from '../types/wishes';
import { encodeWishParams } from './newYearLogic';

export type QrErrorCorrectionLevel = 'L' | 'M' | 'Q' | 'H';

export interface QrMatrixMeta {
  version: number;
  moduleCount: number;
  errorCorrectionLevel: QrErrorCorrectionLevel;
  urlLength: number;
}

const DEFAULT_FALLBACK_MESSAGE =
  'May 2027 meet you with unhurried mornings, steady courage, and quiet joys that linger long after midnight.';

/**
 * Resolves a clean, absolute origin + pathname base URL without existing query or hash.
 */
export function resolveShareBaseUrl(explicitBaseUrl?: string): string {
  if (explicitBaseUrl && explicitBaseUrl.trim()) {
    try {
      const parsed = new URL(explicitBaseUrl.trim());
      return `${parsed.origin}${parsed.pathname}`;
    } catch {
      return explicitBaseUrl.trim().split('?')[0].split('#')[0];
    }
  }

  if (typeof window !== 'undefined') {
    const origin = window.location.origin;
    const pathname = window.location.pathname || '/';
    if (origin && origin !== 'null' && /^https?:\/\//i.test(origin)) {
      return `${origin}${pathname}`;
    }
    if (window.location.href && /^https?:\/\//i.test(window.location.href)) {
      return window.location.href.split('?')[0].split('#')[0];
    }
  }

  return 'https://meridian2027.app/';
}

/**
 * Builds the canonical shareable envelope URL encoded into QR codes and Copy Link actions.
 */
export function buildWishShareUrl(draft: WishDraft, explicitBaseUrl?: string): string {
  const safeDraft: WishDraft = {
    ...draft,
    recipient: draft.recipient.trim() || 'Someone Dear',
    sender: draft.sender.trim() || 'Your Name',
    message: draft.message.trim() || DEFAULT_FALLBACK_MESSAGE,
  };
  const base = resolveShareBaseUrl(explicitBaseUrl);
  const query = encodeWishParams(safeDraft);
  return `${base}?${query}`;
}

/**
 * Chooses optimal error correction to keep module size large and scannable even for long wishes.
 */
export function pickQrErrorCorrection(url: string): QrErrorCorrectionLevel {
  if (url.length > 420) return 'L';
  return 'M';
}

/**
 * Generates QR matrix metadata synchronously via qrcode for validation and unit tests.
 */
export function getQrMatrixMeta(url: string): QrMatrixMeta {
  const errorCorrectionLevel = pickQrErrorCorrection(url);
  const qr = QRCode.create(url, { errorCorrectionLevel });
  return {
    version: qr.version,
    moduleCount: qr.modules.size,
    errorCorrectionLevel,
    urlLength: url.length,
  };
}

/**
 * Generates a high-contrast, universally scannable dark-on-white QR code PNG data URL.
 * Phone cameras and standard QR decoders require dark modules on a solid light quiet zone.
 */
export async function generateScannableQrDataUrl(
  url: string,
  width = 360
): Promise<string> {
  const errorCorrectionLevel = pickQrErrorCorrection(url);
  return QRCode.toDataURL(url, {
    width,
    margin: 3,
    errorCorrectionLevel,
    color: {
      dark: '#0D1320',
      light: '#FFFFFF',
    },
  });
}

/**
 * Draws a razor-sharp, integer-aligned dark-on-white QR matrix directly onto Canvas 2D
 * with zero anti-aliasing blur and a guaranteed quiet zone.
 */
export function drawQrCodeOnCanvas(
  ctx: CanvasRenderingContext2D,
  url: string,
  x: number,
  y: number,
  plateSize: number,
  quietModules = 2
): boolean {
  try {
    const errorCorrectionLevel = pickQrErrorCorrection(url);
    const qr = QRCode.create(url, { errorCorrectionLevel });
    const count = qr.modules.size;
    const totalModules = count + quietModules * 2;
    const modulePx = plateSize / totalModules;

    ctx.save();
    // Solid white quiet-zone plate for reliable scanning on any dark or textured card finish
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.roundRect(x, y, plateSize, plateSize, 8);
    ctx.fill();

    // Subtle crisp border framing the white QR plate
    ctx.strokeStyle = 'rgba(13, 19, 32, 0.14)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Paint each dark module with tiny overlap prevention disabled and exact pixel rounding
    ctx.fillStyle = '#0D1320';
    for (let row = 0; row < count; row++) {
      for (let col = 0; col < count; col++) {
        if (qr.modules.get(row, col)) {
          const mx = Math.floor(x + (col + quietModules) * modulePx);
          const my = Math.floor(y + (row + quietModules) * modulePx);
          const mw = Math.ceil(x + (col + 1 + quietModules) * modulePx) - mx;
          const mh = Math.ceil(y + (row + 1 + quietModules) * modulePx) - my;
          ctx.fillRect(mx, my, mw, mh);
        }
      }
    }
    ctx.restore();
    return true;
  } catch {
    return false;
  }
}

/**
 * Downloads a standalone 512x512 scannable QR PNG for printing or sharing.
 */
export async function downloadQrPng(draft: WishDraft): Promise<void> {
  if (typeof document === 'undefined') return;
  const shareUrl = buildWishShareUrl(draft);
  const dataUrl = await generateScannableQrDataUrl(shareUrl, 512);
  const slug =
    draft.recipient
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .slice(0, 24) || 'friend';
  const link = document.createElement('a');
  link.download = `meridian-2027-qr-${slug}.png`;
  link.href = dataUrl;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
