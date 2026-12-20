import type {
  CardThemeId,
  CountdownParts,
  SealMotifId,
  WishCategory,
  WishDraft,
  WishFilter,
  WishRecord,
  WishValidationErrors,
  WorldCityTarget,
} from '../types/wishes';

import type { GreetingLocaleId } from '../types/moods';
import { decodeStickers, encodeStickers } from '../types/stickers';

const VALID_THEMES: ReadonlyArray<CardThemeId> = ['midnight', 'ivory', 'vermilion', 'indigo'];
const VALID_SEALS: ReadonlyArray<SealMotifId> = ['crane', 'star', 'lotus', 'sun'];
const VALID_CATEGORIES: ReadonlyArray<WishCategory> = ['hope', 'gratitude', 'adventure'];
const VALID_LOCALES: ReadonlyArray<GreetingLocaleId> = ['en', 'ja', 'fr', 'es', 'hi', 'zh', 'ko'];

export const LOCAL_STORAGE_WISHES_KEY = 'meridian_2027_saved_wishes_v1';

export const POETIC_TEMPLATES: ReadonlyArray<{
  title: string;
  category: WishCategory;
  message: string;
}> = [
  {
    title: 'Steady Light',
    category: 'hope',
    message:
      'May 2027 meet you with unhurried mornings, steady courage, and quiet joys that linger long after midnight.',
  },
  {
    title: 'Shared Table',
    category: 'gratitude',
    message:
      'Thank you for every honest laugh and kindness across 2026. Here is to another year of warm rooms and good company.',
  },
  {
    title: 'Open Compass',
    category: 'adventure',
    message:
      'May the coming year hand you brave detours, sunlit horizons, and memories worth writing down on the very last page.',
  },
  {
    title: 'Clear Water',
    category: 'hope',
    message:
      'Wishing you restful sleep, work that feels alive, and twelve gentle chapters of clarity, health, and wonder.',
  },
];

export const SEEDED_WISHES: ReadonlyArray<WishRecord> = [
  {
    id: 'seed-01',
    recipient: 'Friends & Family',
    sender: 'Elena V.',
    message:
      'May our tables stay noisy with laughter, our worries grow smaller, and every season of 2027 feel deeply lived.',
    theme: 'midnight',
    seal: 'star',
    category: 'gratitude',
    createdAt: '2026-12-18T19:30:00.000Z',
    isMine: false,
  },
  {
    id: 'seed-02',
    recipient: 'The Dreamers',
    sender: 'Kenji T.',
    message:
      'Carry only what shines into the new year. May the first sunrise of 2027 remind you how brightly you can begin again.',
    theme: 'vermilion',
    seal: 'sun',
    category: 'hope',
    createdAt: '2026-12-19T08:15:00.000Z',
    isMine: false,
  },
  {
    id: 'seed-03',
    recipient: 'Nora',
    sender: 'Soren M.',
    message:
      'Here is to train tickets booked on a whim, books finished in winter cafes, and every bold leap waiting in 2027.',
    theme: 'indigo',
    seal: 'crane',
    category: 'adventure',
    createdAt: '2026-12-19T21:40:00.000Z',
    isMine: false,
  },
  {
    id: 'seed-04',
    recipient: 'My Parents',
    sender: 'Amara K.',
    message:
      'Grateful beyond words for your patience and warmth. Wishing you vibrant health and peaceful mornings throughout 2027.',
    theme: 'ivory',
    seal: 'lotus',
    category: 'gratitude',
    createdAt: '2026-12-20T04:10:00.000Z',
    isMine: false,
  },
];

export function getLocalTarget2027Ms(nowMs: number = Date.now()): number {
  const now = new Date(nowMs);
  const target = new Date(2027, 0, 1, 0, 0, 0, 0);
  // If user is already past 2027-01-01, keep target anchored to 2027-01-01 so isArrived stays true
  void now;
  return target.getTime();
}

export function getWorldCityTargets(referenceNowMs: number = Date.now()): WorldCityTarget[] {
  const localOffsetMin = -new Date(referenceNowMs).getTimezoneOffset();
  const sign = localOffsetMin >= 0 ? '+' : '-';
  const absH = Math.floor(Math.abs(localOffsetMin) / 60);
  const absM = Math.abs(localOffsetMin) % 60;
  const localOffsetLabel =
    absM === 0 ? `UTC${sign}${absH}` : `UTC${sign}${absH}:${String(absM).padStart(2, '0')}`;

  return [
    {
      id: 'local',
      name: 'Your Time',
      regionLabel: 'Local Horizon',
      offsetLabel: localOffsetLabel,
      targetMs: new Date(2027, 0, 1, 0, 0, 0, 0).getTime(),
    },
    {
      id: 'tokyo',
      name: 'Tokyo',
      regionLabel: 'Japan Standard',
      offsetLabel: 'UTC+9',
      targetMs: Date.parse('2026-12-31T15:00:00.000Z'),
    },
    {
      id: 'paris',
      name: 'Paris',
      regionLabel: 'Central European',
      offsetLabel: 'UTC+1',
      targetMs: Date.parse('2026-12-31T23:00:00.000Z'),
    },
    {
      id: 'new-york',
      name: 'New York',
      regionLabel: 'Eastern Standard',
      offsetLabel: 'UTC-5',
      targetMs: Date.parse('2027-01-01T05:00:00.000Z'),
    },
  ];
}

export function getCountdownParts(targetMs: number, nowMs: number): CountdownParts {
  const yearStartMs = targetMs - 365 * 24 * 60 * 60 * 1000;
  const rawProgress = ((nowMs - yearStartMs) / (targetMs - yearStartMs)) * 100;
  const yearProgressPct = Math.max(0, Math.min(100, rawProgress));

  const diff = targetMs - nowMs;
  if (diff <= 0) {
    return {
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      totalRemainingMs: 0,
      isArrived: true,
      yearProgressPct: 100,
    };
  }

  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return {
    days,
    hours,
    minutes,
    seconds,
    totalRemainingMs: diff,
    isArrived: false,
    yearProgressPct,
  };
}

export function padTwo(value: number): string {
  return String(Math.max(0, Math.floor(value))).padStart(2, '0');
}

export function validateWishDraft(draft: Pick<WishDraft, 'recipient' | 'sender' | 'message'>): WishValidationErrors {
  const errors: WishValidationErrors = {};
  const recipient = draft.recipient.trim();
  const sender = draft.sender.trim();
  const message = draft.message.trim();

  if (!recipient) {
    errors.recipient = 'Please enter who this wish is for.';
  } else if (recipient.length > 48) {
    errors.recipient = 'Recipient name must be 48 characters or fewer.';
  }

  if (!sender) {
    errors.sender = 'Please enter your name.';
  } else if (sender.length > 48) {
    errors.sender = 'Sender name must be 48 characters or fewer.';
  }

  if (!message) {
    errors.message = 'Please write a short blessing or choose a template.';
  } else if (message.length < 8) {
    errors.message = 'Please write at least 8 characters.';
  } else if (message.length > 260) {
    errors.message = 'Message must be 260 characters or fewer.';
  }

  return errors;
}

export function hasValidationErrors(errors: WishValidationErrors): boolean {
  return Boolean(errors.recipient || errors.sender || errors.message);
}

export function encodeWishParams(draft: WishDraft): string {
  const params = new URLSearchParams();
  params.set('to', draft.recipient.trim().slice(0, 48));
  params.set('from', draft.sender.trim().slice(0, 48));
  params.set('msg', draft.message.trim().slice(0, 260));
  params.set('theme', draft.theme);
  params.set('seal', draft.seal);
  params.set('cat', draft.category);
  if (draft.locale && draft.locale !== 'en') {
    params.set('lang', draft.locale);
  }
  const encodedStickers = encodeStickers(draft.stickers);
  if (encodedStickers) {
    params.set('stk', encodedStickers);
  }
  return params.toString();
}

export function decodeWishParams(search: string): WishDraft | null {
  const cleanSearch = search.startsWith('?') ? search.slice(1) : search;
  if (!cleanSearch) return null;

  const params = new URLSearchParams(cleanSearch);
  const recipient = (params.get('to') ?? '').trim().slice(0, 48);
  const sender = (params.get('from') ?? '').trim().slice(0, 48);
  const message = (params.get('msg') ?? '').trim().slice(0, 260);

  if (!recipient || !sender || !message) {
    return null;
  }

  const rawTheme = params.get('theme') as CardThemeId | null;
  const rawSeal = params.get('seal') as SealMotifId | null;
  const rawCat = params.get('cat') as WishCategory | null;
  const rawLang = params.get('lang') as GreetingLocaleId | null;
  const decodedStickers = decodeStickers(params.get('stk'));

  return {
    recipient,
    sender,
    message,
    theme: rawTheme && VALID_THEMES.includes(rawTheme) ? rawTheme : 'midnight',
    seal: rawSeal && VALID_SEALS.includes(rawSeal) ? rawSeal : 'star',
    category: rawCat && VALID_CATEGORIES.includes(rawCat) ? rawCat : 'hope',
    locale: rawLang && VALID_LOCALES.includes(rawLang) ? rawLang : 'en',
    ...(decodedStickers.length > 0 ? { stickers: decodedStickers } : {}),
  };
}

export function filterWishes(wishes: ReadonlyArray<WishRecord>, filter: WishFilter): WishRecord[] {
  if (filter === 'all') {
    return [...wishes];
  }
  if (filter === 'mine') {
    return wishes.filter((item) => Boolean(item.isMine));
  }
  return wishes.filter((item) => item.category === filter);
}

export function buildWishRecord(draft: WishDraft, idSeed?: string): WishRecord {
  const safeId = idSeed ?? `wish-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  return {
    id: safeId,
    recipient: draft.recipient.trim(),
    sender: draft.sender.trim(),
    message: draft.message.trim(),
    theme: draft.theme,
    seal: draft.seal,
    category: draft.category,
    locale: draft.locale ?? 'en',
    ...(draft.stickers && draft.stickers.length > 0
      ? { stickers: draft.stickers.map((s) => ({ ...s })) }
      : {}),
    createdAt: new Date().toISOString(),
    isMine: true,
  };
}

export function formatWishDate(isoDate: string): string {
  const parsed = Date.parse(isoDate);
  if (Number.isNaN(parsed)) return 'December 2026';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(parsed));
}
