/**
 * Theme Name: Clear Dawn (Light) & Night Haze (Dark)
 * Concept: The calm moment winter haze lifts at dawn — warm paper neutrals,
 * deep clean-air teal, and saffron accents paired with high-contrast CPCB AQI states.
 */

import type { AqiCategoryId } from '../../domain/schemas';

export const CLEAR_DAWN_PALETTE = {
  light: {
    ink900: '#10201E',
    ink700: '#2F423F',
    ink500: '#5F6E6B',
    haze50: '#F7F5F0',
    haze100: '#EFECE5',
    haze200: '#E1DDD3',
    surface: '#FFFFFF',
    teal700: '#0E6B63',
    teal600: '#138177',
    teal100: '#D7EFEB',
    teal50: '#EEF8F6',
    saffron500: '#E39B2D',
  },
  dark: {
    canvas: '#0A100F',
    surface: '#121B1A',
    raised: '#192523',
    text: '#E8F0EE',
    textMuted: '#9FB3AF',
    accent: '#4FD1C0',
    saffron: '#F2B456',
  },
  black: {
    canvas: '#000000',
    surface: '#0B0E0E',
    raised: '#141919',
    text: '#F2F6F5',
    textMuted: '#A1B0AD',
    accent: '#4FD1C0',
    saffron: '#F2B456',
  },
} as const;

export interface AqiVisualToken {
  id: AqiCategoryId;
  tintLight: string;
  textLight: string;
  stripeLight: string;
  textDark: string;
  stripeDark: string;
  phosphorIcon:
    'smiley' | 'smiley-meh' | 'warning-circle' | 'warning' | 'warning-octagon' | 'prohibit';
}

export const CLEAR_DAWN_AQI_TOKENS: Record<AqiCategoryId, AqiVisualToken> = {
  good: {
    id: 'good',
    tintLight: '#DDF3E4',
    textLight: '#14532D',
    stripeLight: '#278A4F',
    textDark: '#A7ECC0',
    stripeDark: '#4FD182',
    phosphorIcon: 'smiley',
  },
  satisfactory: {
    id: 'satisfactory',
    tintLight: '#ECF4CC',
    textLight: '#3B4A0E',
    stripeLight: '#6F8F0E',
    textDark: '#D6EC92',
    stripeDark: '#A3C936',
    phosphorIcon: 'smiley-meh',
  },
  moderate: {
    id: 'moderate',
    tintLight: '#FBEFC2',
    textLight: '#6B4A00',
    stripeLight: '#A87A00',
    textDark: '#F9DC82',
    stripeDark: '#E5AE24',
    phosphorIcon: 'warning-circle',
  },
  poor: {
    id: 'poor',
    tintLight: '#FCDDBA',
    textLight: '#7A3A00',
    stripeLight: '#C25E0A',
    textDark: '#FBC28D',
    stripeDark: '#EC8A3E',
    phosphorIcon: 'warning',
  },
  very_poor: {
    id: 'very_poor',
    tintLight: '#F9C9C0',
    textLight: '#8A1F13',
    stripeLight: '#D9482F',
    textDark: '#FBB0A3',
    stripeDark: '#F0755F',
    phosphorIcon: 'warning-octagon',
  },
  severe: {
    id: 'severe',
    tintLight: '#E8CBD6',
    textLight: '#5E0F33',
    stripeLight: '#8E1B4B',
    textDark: '#F3B4CD',
    stripeDark: '#DA5B90',
    phosphorIcon: 'prohibit',
  },
};
