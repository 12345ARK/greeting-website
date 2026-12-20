import type { PlacedSticker } from '../types/stickers';

/**
 * Draws a placed sticker/stamp onto the exported 1200x800 PNG Canvas so
 * downloaded greeting cards preserve every user decoration faithfully.
 */
export function drawStickerOnCanvas(
  ctx: CanvasRenderingContext2D,
  sticker: PlacedSticker,
  cardWidth: number,
  cardHeight: number,
  accent: string,
  ink: string
) {
  const x = (sticker.xPct / 100) * cardWidth;
  const y = (sticker.yPct / 100) * cardHeight;
  const baseSize = 72 * sticker.scale;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((sticker.rotation * Math.PI) / 180);
  const s = baseSize / 64;
  ctx.scale(s, s);
  ctx.translate(-32, -32);

  switch (sticker.stickerId) {
    case 'gold-star': {
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.moveTo(32, 4);
      ctx.lineTo(37.8, 26.2);
      ctx.lineTo(60, 32);
      ctx.lineTo(37.8, 37.8);
      ctx.lineTo(32, 60);
      ctx.lineTo(26.2, 37.8);
      ctx.lineTo(4, 32);
      ctx.lineTo(26.2, 26.2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#FFF7E2';
      ctx.globalAlpha = 0.65;
      ctx.beginPath();
      ctx.moveTo(32, 14);
      ctx.lineTo(34.8, 29.2);
      ctx.lineTo(50, 32);
      ctx.lineTo(34.8, 34.8);
      ctx.lineTo(32, 50);
      ctx.lineTo(29.2, 34.8);
      ctx.lineTo(14, 32);
      ctx.lineTo(29.2, 29.2);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'midnight-clock': {
      ctx.fillStyle = 'rgba(10,14,24,0.72)';
      ctx.beginPath();
      ctx.arc(32, 32, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2.2;
      ctx.stroke();

      ctx.strokeStyle = accent;
      ctx.lineWidth = 1;
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6;
        ctx.beginPath();
        ctx.moveTo(32 + Math.cos(a) * 17.5, 32 + Math.sin(a) * 17.5);
        ctx.lineTo(32 + Math.cos(a) * 20.5, 32 + Math.sin(a) * 20.5);
        ctx.stroke();
      }
      ctx.strokeStyle = '#FFF4D6';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(32, 32);
      ctx.lineTo(32, 19);
      ctx.stroke();
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(32, 32);
      ctx.lineTo(30, 21.5);
      ctx.stroke();
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(32, 32, 2.6, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'emblem-2027': {
      ctx.fillStyle = 'rgba(12,16,28,0.62)';
      ctx.beginPath();
      ctx.arc(32, 32, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.setLineDash([3, 2.5]);
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.arc(32, 32, 22, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = accent;
      ctx.textAlign = 'center';
      ctx.font = '600 5.5px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('NEW YEAR', 32, 20.5);
      ctx.fillStyle = '#FFF4D6';
      ctx.font = 'italic bold 13px "Bodoni Moda", Georgia, serif';
      ctx.fillText('2027', 32, 36.5);
      ctx.fillStyle = accent;
      ctx.font = '600 5px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('MERIDIAN', 32, 49);
      break;
    }

    case 'champagne': {
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.8;
      // Left flute
      ctx.save();
      ctx.translate(25, 34);
      ctx.rotate(-0.24);
      ctx.fillStyle = accent;
      ctx.globalAlpha = 0.35;
      ctx.fillRect(-4.5, -20, 9, 17);
      ctx.globalAlpha = 1;
      ctx.strokeRect(-4.5, -20, 9, 17);
      ctx.beginPath();
      ctx.moveTo(0, -3);
      ctx.lineTo(0, 15);
      ctx.moveTo(-6, 15);
      ctx.lineTo(6, 15);
      ctx.stroke();
      ctx.restore();
      // Right flute
      ctx.save();
      ctx.translate(39, 34);
      ctx.rotate(0.24);
      ctx.fillStyle = accent;
      ctx.globalAlpha = 0.35;
      ctx.fillRect(-4.5, -20, 9, 17);
      ctx.globalAlpha = 1;
      ctx.strokeRect(-4.5, -20, 9, 17);
      ctx.beginPath();
      ctx.moveTo(0, -3);
      ctx.lineTo(0, 15);
      ctx.moveTo(-6, 15);
      ctx.lineTo(6, 15);
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = '#FFF4D6';
      ctx.beginPath();
      ctx.arc(32, 12, 3, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'crescent-moon': {
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(31, 32, 19, 0.4, Math.PI * 1.65);
      ctx.arc(39, 29, 15, Math.PI * 1.55, 0.55, true);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#FFF4D6';
      ctx.beginPath();
      ctx.arc(46, 24, 3.2, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'lantern': {
      ctx.fillStyle = '#F3B866';
      ctx.beginPath();
      ctx.roundRect(21, 16, 22, 29, [10, 10, 5, 5]);
      ctx.fill();
      ctx.fillStyle = '#FFF6D6';
      ctx.beginPath();
      ctx.arc(32, 36, 4.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(32, 46);
      ctx.lineTo(32, 56);
      ctx.stroke();
      break;
    }

    case 'firework-burst': {
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6;
        const inner = i % 2 === 0 ? 7 : 10;
        const outer = i % 2 === 0 ? 26 : 19;
        ctx.strokeStyle = i % 2 === 0 ? accent : '#FFF4D6';
        ctx.lineWidth = i % 2 === 0 ? 2 : 1.4;
        ctx.beginPath();
        ctx.moveTo(32 + Math.cos(a) * inner, 32 + Math.sin(a) * inner);
        ctx.lineTo(32 + Math.cos(a) * outer, 32 + Math.sin(a) * outer);
        ctx.stroke();
      }
      ctx.fillStyle = '#FFF4D6';
      ctx.beginPath();
      ctx.arc(32, 32, 4.2, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'compass-stamp': {
      ctx.fillStyle = 'rgba(12,16,28,0.62)';
      ctx.fillRect(9, 9, 46, 46);
      ctx.strokeStyle = accent;
      ctx.setLineDash([4, 2]);
      ctx.lineWidth = 2;
      ctx.strokeRect(9, 9, 46, 46);
      ctx.setLineDash([]);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(32, 32, 16, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.moveTo(32, 14);
      ctx.lineTo(36, 30);
      ctx.lineTo(28, 30);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.moveTo(32, 50);
      ctx.lineTo(36, 34);
      ctx.lineTo(28, 34);
      ctx.closePath();
      ctx.fill();
      break;
    }
  }

  ctx.restore();
}
