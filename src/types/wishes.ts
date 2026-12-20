import type { GreetingLocaleId } from './moods';
import type { PlacedSticker } from './stickers';

export type CardThemeId = 'midnight' | 'ivory' | 'vermilion' | 'indigo';

export type SealMotifId = 'crane' | 'star' | 'lotus' | 'sun';

export type WishCategory = 'hope' | 'gratitude' | 'adventure';

export type WishFilter = 'all' | WishCategory | 'mine';

export interface WishRecord {
  id: string;
  recipient: string;
  sender: string;
  message: string;
  theme: CardThemeId;
  seal: SealMotifId;
  category: WishCategory;
  locale?: GreetingLocaleId;
  stickers?: PlacedSticker[];
  createdAt: string;
  isMine?: boolean;
}

export interface WishDraft {
  recipient: string;
  sender: string;
  message: string;
  theme: CardThemeId;
  seal: SealMotifId;
  category: WishCategory;
  locale?: GreetingLocaleId;
  stickers?: PlacedSticker[];
}

export interface WishValidationErrors {
  recipient?: string;
  sender?: string;
  message?: string;
}

export interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  totalRemainingMs: number;
  isArrived: boolean;
  yearProgressPct: number;
}

export interface WorldCityTarget {
  id: string;
  name: string;
  regionLabel: string;
  offsetLabel: string;
  targetMs: number;
}

export interface ThemePalette {
  id: CardThemeId;
  label: string;
  bg: string;
  surface: string;
  border: string;
  accent: string;
  ink: string;
  muted: string;
  sealBg: string;
  sealInk: string;
}

export const CARD_THEMES: Record<CardThemeId, ThemePalette> = {
  midnight: {
    id: 'midnight',
    label: 'Gilded Midnight',
    bg: '#0B101E',
    surface: '#11182A',
    border: 'rgba(229, 194, 122, 0.34)',
    accent: '#E5C27A',
    ink: '#F5EFE3',
    muted: '#B5AEA0',
    sealBg: '#C94A38',
    sealInk: '#FDF7EC',
  },
  ivory: {
    id: 'ivory',
    label: 'Winter Ivory',
    bg: '#F4EEE2',
    surface: '#FBF7F0',
    border: 'rgba(138, 108, 56, 0.35)',
    accent: '#8A6C38',
    ink: '#1C1917',
    muted: '#5D564E',
    sealBg: '#B83D2E',
    sealInk: '#FBF7F0',
  },
  vermilion: {
    id: 'vermilion',
    label: 'Vermilion Lacquer',
    bg: '#2A1212',
    surface: '#361717',
    border: 'rgba(235, 198, 130, 0.36)',
    accent: '#EBC682',
    ink: '#FBF3E4',
    muted: '#D4BEB0',
    sealBg: '#D8A24A',
    sealInk: '#241010',
  },
  indigo: {
    id: 'indigo',
    label: 'Astral Indigo',
    bg: '#0B182C',
    surface: '#11223D',
    border: 'rgba(210, 224, 245, 0.3)',
    accent: '#D6E2F5',
    ink: '#F4F7FC',
    muted: '#A8B7CC',
    sealBg: '#C94A38',
    sealInk: '#FFF8F0',
  },
};

export const SEAL_LABELS: Record<SealMotifId, string> = {
  star: 'North Star',
  crane: 'Paper Crane',
  lotus: 'Winter Lotus',
  sun: 'First Sunrise',
};
