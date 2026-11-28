import { Platform } from 'react-native';

/**
 * Kinmark / Collar & Ledger — Tactile Field-Guide & Pet-Tag Editorial Design System
 * Extracted verbatim from collar_ledger_mobile_pet_recovery_app
 */
export const Palette = {
  /** Primary Canvas — Warm Alabaster / Unbleached Paper */
  canvas: '#F5F1E8',
  /** Elevated Surface / Cards — Crisp Ivory */
  surface: '#FCFBF7',
  /** Recessed Surface / Inputs / Chips — Warm Sand */
  recessed: '#EBE5D8',
  /** Hairline Structural Borders — Muted Stone */
  border: '#D8D0C1',
  /** Primary Ink / Active Border — Deep Espresso Charcoal */
  ink: '#1E1B18',
  /** Secondary / Muted Ink — Warm Taupe */
  inkMuted: '#6A625A',
  /** Lost Status & Primary Alert Accent — Deep Carmine Red */
  lost: '#A62639',
  /** Safe / Brass Tag Accent — Antique Brass Gold */
  brass: '#B5892E',
  /** Warm Gold Highlight Text on #1E1B18 Charcoal Surfaces */
  goldOnDark: '#E6C473',
  /** Dark-Mode Safe Solid QR Export Surface */
  qrBg: '#FFFFFF',
  qrFg: '#111111',
  /** Subtle Warning Callout Surface */
  warningBg: '#F6EBD4',
} as const;

/** Keep legacy Colors export compatible with existing starter helpers if referenced */
export const Colors = {
  light: {
    text: Palette.ink,
    background: Palette.canvas,
    backgroundElement: Palette.recessed,
    backgroundSelected: Palette.border,
    textSecondary: Palette.inkMuted,
  },
  dark: {
    text: Palette.ink,
    background: Palette.canvas,
    backgroundElement: Palette.recessed,
    backgroundSelected: Palette.border,
    textSecondary: Palette.inkMuted,
  },
} as const;

export type ThemeColor = keyof typeof Colors.light;

export const FontFamilies = {
  editorialBold: Platform.select({
    web: "'Fraunces', Georgia, serif",
    default: 'Fraunces_700Bold',
  })!,
  editorialSemiBold: Platform.select({
    web: "'Fraunces', Georgia, serif",
    default: 'Fraunces_600SemiBold',
  })!,
  sansRegular: Platform.select({
    web: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif",
    default: 'PlusJakartaSans_400Regular',
  })!,
  sansMedium: Platform.select({
    web: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif",
    default: 'PlusJakartaSans_500Medium',
  })!,
  sansSemiBold: Platform.select({
    web: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif",
    default: 'PlusJakartaSans_600SemiBold',
  })!,
  sansBold: Platform.select({
    web: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif",
    default: 'PlusJakartaSans_700Bold',
  })!,
  monoRegular: Platform.select({
    web: "'JetBrains Mono', monospace",
    default: 'JetBrainsMono_400Regular',
  })!,
  monoMedium: Platform.select({
    web: "'JetBrains Mono', monospace",
    default: 'JetBrainsMono_500Medium',
  })!,
  monoBold: Platform.select({
    web: "'JetBrains Mono', monospace",
    default: 'JetBrainsMono_700Bold',
  })!,
} as const;

export const Fonts = {
  sans: FontFamilies.sansRegular,
  serif: FontFamilies.editorialBold,
  rounded: FontFamilies.sansMedium,
  mono: FontFamilies.monoRegular,
} as const;

export const Radii = {
  stamp: 4,
  sm: 6,
  md: 8,
  lg: 12,
  xl: 16,
  tagInner: 18,
  tagOuter: 26,
  pill: 999,
} as const;

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 14,
  four: 18,
  five: 24,
  six: 32,
} as const;

export const TouchTargetMin = 44;
export const BottomTabInset = Platform.select({ ios: 50, android: 64, default: 64 }) ?? 64;
export const MaxContentWidth = 540;
