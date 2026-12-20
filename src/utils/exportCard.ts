import QRCode from 'qrcode';
import { GREETING_PRESETS } from '../types/moods';
import { CARD_THEMES, SEAL_LABELS, type WishDraft } from '../types/wishes';
import { encodeWishParams } from './newYearLogic';
import { drawStickerOnCanvas } from './drawStickerCanvas';

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export async function downloadWishCardPng(draft: WishDraft): Promise<void> {
  if (typeof document === 'undefined') return;
  if ('fonts' in document) {
    try {
      await document.fonts.ready;
    } catch {
      // Continue with fallback fonts
    }
  }

  const width = 1200;
  const height = 800;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const palette = CARD_THEMES[draft.theme];
  const preset = GREETING_PRESETS[draft.locale ?? 'en'];

  // Outer card background
  const grad = ctx.createLinearGradient(0, 0, width, height);
  grad.addColorStop(0, palette.bg);
  grad.addColorStop(1, palette.surface);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Subtle corner radial luminance
  const glow = ctx.createRadialGradient(width * 0.5, height * 0.25, 20, width * 0.5, height * 0.25, 560);
  glow.addColorStop(0, draft.theme === 'ivory' ? 'rgba(138, 108, 56, 0.12)' : 'rgba(229, 194, 122, 0.14)');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  // Hairline inner frame
  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(48, 48, width - 96, height - 96);

  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 1;
  ctx.globalAlpha = 0.5;
  ctx.strokeRect(62, 62, width - 124, height - 124);
  ctx.globalAlpha = 1;

  // Delicate top astronomical arc
  ctx.strokeStyle = palette.accent;
  ctx.globalAlpha = 0.35;
  ctx.beginPath();
  ctx.arc(width / 2, 165, 118, Math.PI * 1.15, Math.PI * 1.85);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Multilingual Kicker
  ctx.fillStyle = palette.muted;
  ctx.font = '500 18px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(preset.nativeLine.toUpperCase(), width / 2, 148);

  // Sculpted 2027 headline
  ctx.fillStyle = palette.accent;
  ctx.font = 'italic 500 108px "Bodoni Moda", Georgia, serif';
  ctx.fillText('2027', width / 2, 260);

  // Hairline divider
  ctx.strokeStyle = palette.border;
  ctx.beginPath();
  ctx.moveTo(width / 2 - 120, 305);
  ctx.lineTo(width / 2 + 120, 305);
  ctx.stroke();

  // Recipient
  ctx.fillStyle = palette.muted;
  ctx.font = '500 17px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(`FOR ${draft.recipient.trim().toUpperCase()}`, width / 2, 358);

  // Message prose
  ctx.fillStyle = palette.ink;
  ctx.font = '400 30px "Bodoni Moda", Georgia, serif';
  const lines = wrapLines(ctx, draft.message.trim(), width - 280).slice(0, 5);
  let y = 430;
  for (const line of lines) {
    ctx.fillText(line, width / 2, y);
    y += 46;
  }

  // Sender signature
  ctx.fillStyle = palette.muted;
  ctx.font = '500 18px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(`With warmth, ${draft.sender.trim()}`, width / 2, 668);

  // Scannable QR Code linking back to the interactive sealed envelope
  const shareUrl = `${window.location.origin}${window.location.pathname}?${encodeWishParams(draft)}`;
  try {
    const qrDataUrl = await QRCode.toDataURL(shareUrl, {
      margin: 1,
      width: 112,
      color: {
        dark: draft.theme === 'ivory' ? '#1C1917' : '#F5EFE3',
        light: '#00000000',
      },
    });
    const qrImg = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = qrDataUrl;
    });
    const qrX = 96;
    const qrY = height - 196;
    ctx.strokeStyle = palette.border;
    ctx.lineWidth = 1;
    ctx.strokeRect(qrX - 8, qrY - 8, 108, 108);
    ctx.drawImage(qrImg, qrX, qrY, 92, 92);
    ctx.fillStyle = palette.muted;
    ctx.textAlign = 'left';
    ctx.font = '500 11px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('SCAN TO UNSEAL', qrX - 8, qrY + 118);
    ctx.textAlign = 'center';
  } catch {
    // Gracefully skip QR if canvas image decoding fails
  }

  // Wax / Hanko seal circle
  const sealX = width - 148;
  const sealY = height - 140;
  ctx.beginPath();
  ctx.arc(sealX, sealY, 38, 0, Math.PI * 2);
  ctx.fillStyle = palette.sealBg;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = palette.sealInk;
  ctx.font = '500 12px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(SEAL_LABELS[draft.seal].split(' ').pop()?.toUpperCase() ?? '2027', sealX, sealY + 4);

  // Render user-placed stickers and festive stamps
  if (draft.stickers && draft.stickers.length > 0) {
    for (const sticker of draft.stickers) {
      drawStickerOnCanvas(ctx, sticker, width, height, palette.accent, palette.ink);
    }
  }

  // Trigger download
  const dataUrl = canvas.toDataURL('image/png');
  const link = document.createElement('a');
  const slug = draft.recipient.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 24) || 'friend';
  link.download = `happy-new-year-2027-${slug}.png`;
  link.href = dataUrl;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
