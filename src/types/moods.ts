export type SkyMoodId = 'midnight' | 'aurora' | 'dawn' | 'lanterns';

export type FireworkStyleId = 'chrysanthemum' | 'willow' | 'ring' | 'peony';

export type GreetingLocaleId = 'en' | 'ja' | 'fr' | 'es' | 'hi' | 'zh' | 'ko';

export interface SkyMoodPalette {
  id: SkyMoodId;
  label: string;
  baseBg: string;
  surfaceBg: string;
  accent: string;
  accentHover: string;
  accentInk: string;
  heroScrim: string;
  waterTint: string;
  fireworkPalettes: ReadonlyArray<[string, string]>;
  auroraBand?: string;
}

export const SKY_MOODS: Record<SkyMoodId, SkyMoodPalette> = {
  midnight: {
    id: 'midnight',
    label: 'Midnight',
    baseBg: '#07090F',
    surfaceBg: '#0E1424',
    accent: '#E5C27A',
    accentHover: '#F0D394',
    accentInk: '#0A0D16',
    heroScrim:
      'linear-gradient(180deg, rgba(7,9,15,0.52) 0%, rgba(7,9,15,0.28) 45%, rgba(7,9,15,0.88) 100%)',
    waterTint: 'rgba(229, 194, 122, 0.22)',
    fireworkPalettes: [
      ['#F7E3B5', '#E5B85B'],
      ['#FFF7EA', '#DFC088'],
      ['#F0A88A', '#D95D48'],
      ['#D6E4FA', '#9BB5DB'],
    ],
  },
  aurora: {
    id: 'aurora',
    label: 'Aurora',
    baseBg: '#050E12',
    surfaceBg: '#0A1A20',
    accent: '#9AE3CE',
    accentHover: '#B5EEDB',
    accentInk: '#05110E',
    heroScrim:
      'linear-gradient(180deg, rgba(5,14,18,0.52) 0%, rgba(7,24,28,0.28) 45%, rgba(5,14,18,0.92) 100%)',
    waterTint: 'rgba(130, 224, 196, 0.24)',
    auroraBand: 'rgba(94, 212, 184, 0.14)',
    fireworkPalettes: [
      ['#D4F7EC', '#7CD6BE'],
      ['#E6F4FA', '#8EC2DF'],
      ['#F7E8BD', '#DEC27D'],
      ['#CCF2E8', '#5BB5A0'],
    ],
  },
  dawn: {
    id: 'dawn',
    label: 'Dawn',
    baseBg: '#120C14',
    surfaceBg: '#1D1420',
    accent: '#F0BFA0',
    accentHover: '#F7D2B9',
    accentInk: '#1A0F14',
    heroScrim:
      'linear-gradient(180deg, rgba(16,12,24,0.56) 0%, rgba(64,34,42,0.32) 48%, rgba(18,12,20,0.92) 100%)',
    waterTint: 'rgba(240, 178, 140, 0.26)',
    fireworkPalettes: [
      ['#FFE4CF', '#E89E78'],
      ['#FFF5EA', '#E6BF9D'],
      ['#F5C7B8', '#CF7C6B'],
      ['#F9DFAA', '#D69D5E'],
    ],
  },
  lanterns: {
    id: 'lanterns',
    label: 'Lanterns',
    baseBg: '#120A08',
    surfaceBg: '#1E110D',
    accent: '#F0BD70',
    accentHover: '#F7CFA0',
    accentInk: '#1A0E08',
    heroScrim:
      'linear-gradient(180deg, rgba(18,10,8,0.52) 0%, rgba(42,18,12,0.32) 48%, rgba(18,10,8,0.92) 100%)',
    waterTint: 'rgba(245, 168, 86, 0.28)',
    fireworkPalettes: [
      ['#FFDF9E', '#E89B42'],
      ['#FFB892', '#D95D3A'],
      ['#FFF2D6', '#E5B263'],
      ['#F5C17D', '#C96D34'],
    ],
  },
};

export interface GreetingPreset {
  id: GreetingLocaleId;
  label: string;
  headline: string;
  nativeLine: string;
}

export const GREETING_PRESETS: Record<GreetingLocaleId, GreetingPreset> = {
  en: {
    id: 'en',
    label: 'English',
    headline: 'Happy New Year',
    nativeLine: 'Happy New Year',
  },
  ja: {
    id: 'ja',
    label: 'Japanese',
    headline: 'Akemashite Omedetou',
    nativeLine: '明けましておめでとう',
  },
  fr: {
    id: 'fr',
    label: 'French',
    headline: 'Bonne Année',
    nativeLine: 'Bonne Année',
  },
  es: {
    id: 'es',
    label: 'Spanish',
    headline: 'Feliz Año Nuevo',
    nativeLine: 'Feliz Año Nuevo',
  },
  hi: {
    id: 'hi',
    label: 'Hindi',
    headline: 'Naya Saal Mubarak',
    nativeLine: 'नया साल मुबारक',
  },
  zh: {
    id: 'zh',
    label: 'Chinese',
    headline: 'Xīnnián Kuàilè',
    nativeLine: '新年快乐',
  },
  ko: {
    id: 'ko',
    label: 'Korean',
    headline: 'Saehae Bok Mani',
    nativeLine: '새해 복 많이 받으세요',
  },
};

export const FIREWORK_STYLES: ReadonlyArray<{
  id: FireworkStyleId;
  label: string;
}> = [
  { id: 'chrysanthemum', label: 'Chrysanthemum' },
  { id: 'willow', label: 'Willow' },
  { id: 'ring', label: 'Ring' },
  { id: 'peony', label: 'Peony' },
];
