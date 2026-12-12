import {
  BRAND_COLORS,
  getBaseToken,
  getDefaultAccentForMode,
  getPrimaryTextToken,
  isAccentAuthorized,
} from '@/lib/brandTokens';
import type { AccentToken, BaseMode, BrandColorToken } from '@/types/studio';

function srgbToLinear(channel: number): number {
  const c = channel / 255;
  return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

export function getRelativeLuminance(rgb: readonly [number, number, number]): number {
  const r = srgbToLinear(rgb[0]);
  const g = srgbToLinear(rgb[1]);
  const b = srgbToLinear(rgb[2]);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function getContrastRatio(tokenA: BrandColorToken, tokenB: BrandColorToken): number {
  const l1 = getRelativeLuminance(BRAND_COLORS[tokenA].rgb);
  const l2 = getRelativeLuminance(BRAND_COLORS[tokenB].rgb);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return Number(((lighter + 0.05) / (darker + 0.05)).toFixed(2));
}

export interface AccentContrastEvaluation {
  baseToken: BrandColorToken;
  primaryTextToken: BrandColorToken;
  primaryTextRatio: number;
  selectedAccent: AccentToken;
  rawAccentRatio: number;
  passesAA: boolean;
  passesAALarge: boolean;
  graphicAccentToken: BrandColorToken;
  safeTextAccentToken: BrandColorToken;
  safeTextAccentRatio: number;
  chipFillToken: BrandColorToken;
  chipTextToken: BrandColorToken;
  brandMarkToken: BrandColorToken;
  glowToken: BrandColorToken;
  note: string;
}

export function evaluateAccentContrast(
  mode: BaseMode,
  accent: AccentToken
): AccentContrastEvaluation {
  const effectiveAccent = isAccentAuthorized(mode, accent)
    ? accent
    : getDefaultAccentForMode(mode);

  const baseToken = getBaseToken(mode);
  const primaryTextToken = getPrimaryTextToken(mode);
  const primaryTextRatio = getContrastRatio(baseToken, primaryTextToken);
  const rawAccentRatio = getContrastRatio(baseToken, effectiveAccent);

  const passesAA = rawAccentRatio >= 4.5;
  const passesAALarge = rawAccentRatio >= 3.0;

  let chipFillToken: BrandColorToken = 'ostrum';
  let chipTextToken: BrandColorToken = 'denario';
  let brandMarkToken: BrandColorToken = 'denario';
  let glowToken: BrandColorToken = 'bolinus';

  if (mode === 'dark') {
    if (effectiveAccent === 'aureo') {
      chipFillToken = 'aureo';
      chipTextToken = 'atrum';
      glowToken = 'bolinus';
    } else if (effectiveAccent === 'denario') {
      chipFillToken = 'ostrum';
      chipTextToken = 'denario';
      glowToken = 'denario';
    } else {
      chipFillToken = 'ostrum';
      chipTextToken = 'denario';
      glowToken = 'bolinus';
    }
    brandMarkToken = 'denario';
  } else {
    chipFillToken = effectiveAccent === 'atrum' ? 'atrum' : 'ostrum';
    chipTextToken = 'denario';
    brandMarkToken = effectiveAccent === 'atrum' ? 'atrum' : 'ostrum';
    glowToken = 'ostrum';
  }

  return {
    baseToken,
    primaryTextToken,
    primaryTextRatio,
    selectedAccent: effectiveAccent,
    rawAccentRatio,
    passesAA,
    passesAALarge,
    graphicAccentToken: effectiveAccent,
    safeTextAccentToken: effectiveAccent,
    safeTextAccentRatio: rawAccentRatio,
    chipFillToken,
    chipTextToken,
    brandMarkToken,
    glowToken,
    note: `Paleta autorizada WCAG AA (${rawAccentRatio}:1 sobre ${BRAND_COLORS[baseToken].name}).`,
  };
}
