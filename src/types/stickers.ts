export type StickerId =
  | 'gold-star'
  | 'midnight-clock'
  | 'emblem-2027'
  | 'champagne'
  | 'crescent-moon'
  | 'lantern'
  | 'firework-burst'
  | 'compass-stamp';

export type StickerCategory = 'sticker' | 'stamp';

export interface StickerDefinition {
  id: StickerId;
  label: string;
  shortLabel: string;
  category: StickerCategory;
  defaultScale: number;
  defaultRotation: number;
}

export interface PlacedSticker {
  id: string;
  stickerId: StickerId;
  /** Horizontal position as percentage of card width (10 - 90) */
  xPct: number;
  /** Vertical position as percentage of card height (10 - 90) */
  yPct: number;
  /** Uniform scale factor (0.6 - 1.6) */
  scale: number;
  /** Rotation in degrees (-45 to 45) */
  rotation: number;
}

export const MAX_CARD_STICKERS = 6;

export const STICKER_CATALOG: ReadonlyArray<StickerDefinition> = [
  {
    id: 'gold-star',
    label: 'Gold North Star',
    shortLabel: 'Star',
    category: 'sticker',
    defaultScale: 1,
    defaultRotation: -6,
  },
  {
    id: 'midnight-clock',
    label: 'Midnight Clock',
    shortLabel: 'Clock',
    category: 'stamp',
    defaultScale: 1.08,
    defaultRotation: 5,
  },
  {
    id: 'emblem-2027',
    label: '2027 Crest Stamp',
    shortLabel: '2027',
    category: 'stamp',
    defaultScale: 1.12,
    defaultRotation: -9,
  },
  {
    id: 'champagne',
    label: 'Champagne Toast',
    shortLabel: 'Toast',
    category: 'sticker',
    defaultScale: 1,
    defaultRotation: 6,
  },
  {
    id: 'crescent-moon',
    label: 'Crescent Moon',
    shortLabel: 'Moon',
    category: 'sticker',
    defaultScale: 0.96,
    defaultRotation: -12,
  },
  {
    id: 'lantern',
    label: 'Sky Lantern',
    shortLabel: 'Lantern',
    category: 'sticker',
    defaultScale: 1,
    defaultRotation: 4,
  },
  {
    id: 'firework-burst',
    label: 'Starburst Emblem',
    shortLabel: 'Burst',
    category: 'sticker',
    defaultScale: 1.04,
    defaultRotation: 0,
  },
  {
    id: 'compass-stamp',
    label: 'Meridian Stamp',
    shortLabel: 'Compass',
    category: 'stamp',
    defaultScale: 1.08,
    defaultRotation: 8,
  },
];

export const STICKER_MAP: Record<StickerId, StickerDefinition> = Object.fromEntries(
  STICKER_CATALOG.map((item) => [item.id, item])
) as Record<StickerId, StickerDefinition>;

const VALID_STICKER_IDS = new Set<string>(STICKER_CATALOG.map((item) => item.id));

/** Balanced non-overlapping preset coordinates around the card perimeter. */
export const STICKER_DEFAULT_SLOTS: ReadonlyArray<{ xPct: number; yPct: number }> = [
  { xPct: 16, yPct: 22 },
  { xPct: 84, yPct: 22 },
  { xPct: 13, yPct: 54 },
  { xPct: 87, yPct: 54 },
  { xPct: 24, yPct: 79 },
  { xPct: 72, yPct: 79 },
];

export function isValidStickerId(value: string): value is StickerId {
  return VALID_STICKER_IDS.has(value);
}

export function clampSticker(sticker: PlacedSticker): PlacedSticker {
  return {
    id: sticker.id.slice(0, 32),
    stickerId: isValidStickerId(sticker.stickerId) ? sticker.stickerId : 'gold-star',
    xPct: Math.round(Math.max(10, Math.min(90, Number.isFinite(sticker.xPct) ? sticker.xPct : 50))),
    yPct: Math.round(Math.max(10, Math.min(90, Number.isFinite(sticker.yPct) ? sticker.yPct : 25))),
    scale: Math.round(Math.max(0.6, Math.min(1.6, Number.isFinite(sticker.scale) ? sticker.scale : 1)) * 100) / 100,
    rotation: Math.round(Math.max(-45, Math.min(45, Number.isFinite(sticker.rotation) ? sticker.rotation : 0))),
  };
}

/** Pick the first open preset slot so newly added emblems never stack directly on top of each other. */
export function getNextStickerSlot(existing: ReadonlyArray<PlacedSticker>): { xPct: number; yPct: number } {
  for (const slot of STICKER_DEFAULT_SLOTS) {
    const occupied = existing.some(
      (s) => Math.hypot(s.xPct - slot.xPct, s.yPct - slot.yPct) < 12
    );
    if (!occupied) return slot;
  }
  const idx = existing.length % STICKER_DEFAULT_SLOTS.length;
  const base = STICKER_DEFAULT_SLOTS[idx];
  return {
    xPct: Math.min(88, Math.max(12, base.xPct + (existing.length % 2 === 0 ? 4 : -4))),
    yPct: Math.min(86, Math.max(14, base.yPct + 5)),
  };
}

export function createPlacedSticker(
  stickerId: StickerId,
  existing: ReadonlyArray<PlacedSticker>,
  idSeed?: string
): PlacedSticker {
  const def = STICKER_MAP[stickerId] ?? STICKER_CATALOG[0];
  const slot = getNextStickerSlot(existing);
  return clampSticker({
    id: idSeed ?? `stk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    stickerId: def.id,
    xPct: slot.xPct,
    yPct: slot.yPct,
    scale: def.defaultScale,
    rotation: def.defaultRotation,
  });
}

export function encodeStickers(stickers?: ReadonlyArray<PlacedSticker>): string {
  if (!stickers || stickers.length === 0) return '';
  return stickers
    .slice(0, MAX_CARD_STICKERS)
    .map((raw) => {
      const s = clampSticker(raw);
      return `${s.stickerId}:${s.xPct}:${s.yPct}:${s.scale}:${s.rotation}`;
    })
    .join(',');
}

export function decodeStickers(raw: string | null | undefined): PlacedSticker[] {
  if (!raw) return [];
  const parts = raw.split(',').filter(Boolean).slice(0, MAX_CARD_STICKERS);
  const result: PlacedSticker[] = [];
  parts.forEach((entry, index) => {
    const [stickerId, xStr, yStr, scaleStr, rotStr] = entry.split(':');
    if (!stickerId || !isValidStickerId(stickerId)) return;
    result.push(
      clampSticker({
        id: `stk-url-${index}-${stickerId}`,
        stickerId,
        xPct: Number(xStr),
        yPct: Number(yStr),
        scale: Number(scaleStr),
        rotation: Number(rotStr),
      })
    );
  });
  return result;
}
