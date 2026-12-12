import type { AccentToken, BaseMode, BrandColorToken, TonalOpacity } from '@/types/studio';

export interface BrandColorSpec {
  id: BrandColorToken;
  name: string;
  tokenName: string;
  hex: string;
  rgb: readonly [number, number, number];
  cmyk: string;
  role: string;
}

export const BRAND_COLORS: Record<BrandColorToken, BrandColorSpec> = {
  atrum: {
    id: 'atrum',
    name: 'Atrum',
    tokenName: 'color-atrum',
    hex: '#262626',
    rgb: [38, 38, 38],
    cmyk: '0, 0, 0, 85',
    role: 'Fondo canónico modo oscuro / terminal.',
  },
  denario: {
    id: 'denario',
    name: 'Denario',
    tokenName: 'color-denario',
    hex: '#DCD3FF',
    rgb: [220, 211, 255],
    cmyk: '14, 17, 0, 0',
    role: 'Fondo canónico modo claro / texto de alto contraste sobre Atrum.',
  },
  ostrum: {
    id: 'ostrum',
    name: 'Ostrum',
    tokenName: 'color-ostrum',
    hex: '#351B59',
    rgb: [53, 27, 89],
    cmyk: '40, 70, 0, 65',
    role: 'Púrpura nuclear Aurelius / fondo secundario o primer plano.',
  },
  bolinus: {
    id: 'bolinus',
    name: 'Bolinus',
    tokenName: 'color-bolinus',
    hex: '#A57AFF',
    rgb: [165, 122, 255],
    cmyk: '35, 52, 0, 0',
    role: 'Resaltador técnico, lavanda luminoso, bordes y acentos.',
  },
  aureo: {
    id: 'aureo',
    name: 'Áureo',
    tokenName: 'color-aureo',
    hex: '#D29510',
    rgb: [210, 149, 16],
    cmyk: '0, 29, 92, 18',
    role: 'Acento áureo para badges y tags de jerarquía.',
  },
};

export interface CuratedPaletteSpec {
  mode: BaseMode;
  label: string;
  subtitle: string;
  baseToken: BrandColorToken;
  primaryTextToken: BrandColorToken;
  defaultAccent: AccentToken;
  authorizedAccents: readonly AccentToken[];
  swatches: readonly BrandColorToken[];
}

export const CURATED_PALETTES: Record<BaseMode, CuratedPaletteSpec> = {
  dark: {
    mode: 'dark',
    label: 'Paleta Atrum',
    subtitle: 'Modo Oscuro Canónico (#262626)',
    baseToken: 'atrum',
    primaryTextToken: 'denario',
    defaultAccent: 'bolinus',
    authorizedAccents: ['bolinus', 'denario', 'aureo'],
    swatches: ['atrum', 'ostrum', 'bolinus', 'denario', 'aureo'],
  },
  light: {
    mode: 'light',
    label: 'Paleta Denario',
    subtitle: 'Modo Claro Canónico (#DCD3FF)',
    baseToken: 'denario',
    primaryTextToken: 'atrum',
    defaultAccent: 'ostrum',
    authorizedAccents: ['ostrum', 'atrum'],
    swatches: ['denario', 'ostrum', 'atrum', 'bolinus'],
  },
};

export const TONAL_OPACITIES: readonly TonalOpacity[] = [100, 80, 60, 40, 20] as const;

export const TEXT_LIMITS = {
  preTitle: 30,
  headline: 70,
  lead: 140,
  statusChip: 36,
  metricValue: 16,
  metricLabel: 24,
} as const;

export function getAuthorizedAccents(mode: BaseMode): readonly AccentToken[] {
  return CURATED_PALETTES[mode].authorizedAccents;
}

export function isAccentAuthorized(mode: BaseMode, accent: AccentToken): boolean {
  return CURATED_PALETTES[mode].authorizedAccents.includes(accent);
}

export function getDefaultAccentForMode(mode: BaseMode): AccentToken {
  return CURATED_PALETTES[mode].defaultAccent;
}

export function getBaseToken(mode: BaseMode): BrandColorToken {
  return CURATED_PALETTES[mode].baseToken;
}

export function getPrimaryTextToken(mode: BaseMode): BrandColorToken {
  return CURATED_PALETTES[mode].primaryTextToken;
}

export function quantizeTonalOpacity(alpha: number): TonalOpacity {
  const pct = Math.max(0, Math.min(100, alpha * 100));
  if (pct >= 90) return 100;
  if (pct >= 70) return 80;
  if (pct >= 50) return 60;
  if (pct >= 30) return 40;
  return 20;
}

export function rgbaToken(token: BrandColorToken, opacity: TonalOpacity): string {
  const [r, g, b] = BRAND_COLORS[token].rgb;
  return `rgba(${r}, ${g}, ${b}, ${opacity / 100})`;
}
