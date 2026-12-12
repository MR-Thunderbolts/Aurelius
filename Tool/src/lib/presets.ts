import type { PresetId } from '@/types/studio';

export interface CanvasPresetSpec {
  id: PresetId;
  name: string;
  shortLabel: string;
  width: number;
  height: number;
  aspectLabel: string;
  safeMargin: number;
  compositionLabel: string;
  outputNote: string;
  guideDescription: string;
}

export const CANVAS_PRESETS: Record<PresetId, CanvasPresetSpec> = {
  'linkedin-banner': {
    id: 'linkedin-banner',
    name: 'LinkedIn Banner',
    shortLabel: 'LinkedIn 4:1',
    width: 1584,
    height: 396,
    aspectLabel: '4:1',
    safeMargin: 44,
    compositionLabel: 'Editorial Horizontal + Avatar Safe',
    outputNote: 'PNG @2x / MP4 4:1',
    guideDescription: 'Zona reservada para avatar LinkedIn (desktop y mobile) en esquina inferior izquierda.',
  },
  'social-square': {
    id: 'social-square',
    name: 'Post Cuadrado',
    shortLabel: 'Square 1:1',
    width: 1200,
    height: 1200,
    aspectLabel: '1:1',
    safeMargin: 80,
    compositionLabel: 'Poster Split + KPI Dock',
    outputNote: 'PNG @2x (2400×2400)',
    guideDescription: 'Composición dividida con cabecera técnica superior y margen seguro de 80px.',
  },
  'social-portrait': {
    id: 'social-portrait',
    name: 'Post Vertical 4:5',
    shortLabel: 'Portrait 4:5',
    width: 1080,
    height: 1350,
    aspectLabel: '4:5',
    safeMargin: 80,
    compositionLabel: 'Monumental Top + Lower Copy',
    outputNote: 'PNG @2x / Loop 4:5',
    guideDescription: 'Recurso arquitectónico monumental superior, divisor técnico y guía 1:1 central.',
  },
  'social-story': {
    id: 'social-story',
    name: 'Story / Reel 9:16',
    shortLabel: 'Story 9:16',
    width: 1080,
    height: 1920,
    aspectLabel: '9:16',
    safeMargin: 80,
    compositionLabel: 'Vertical Full-Bleed + Reels Safe',
    outputNote: 'MP4 / WebM 9:16',
    guideDescription: 'Zonas libres de interfaz Reels/Stories (250px superior, 320px inferior).',
  },
  'brand-wallpaper': {
    id: 'brand-wallpaper',
    name: 'Fondo de Marca',
    shortLabel: 'Wallpaper 16:9',
    width: 1920,
    height: 1080,
    aspectLabel: '16:9',
    safeMargin: 120,
    compositionLabel: 'Widescreen Hero Vista',
    outputNote: 'PNG @2x (3840×2160)',
    guideDescription: 'Vista panorámica con arquitectura en tercio derecho y margen seguro de 120px.',
  },
};

export const PRESET_LIST: readonly CanvasPresetSpec[] = [
  CANVAS_PRESETS['linkedin-banner'],
  CANVAS_PRESETS['social-square'],
  CANVAS_PRESETS['social-portrait'],
  CANVAS_PRESETS['social-story'],
  CANVAS_PRESETS['brand-wallpaper'],
] as const;

export const LINKEDIN_AVATAR_ZONES = {
  desktop: {
    cx: 174,
    cy: 396,
    radius: 138,
    safeBox: { x: 24, y: 224, width: 310, height: 172 },
  },
  mobile: {
    cx: 138,
    cy: 396,
    radius: 104,
    safeBox: { x: 24, y: 266, width: 230, height: 130 },
  },
} as const;

export const STORY_UI_ZONES = {
  topSafeHeight: 250,
  bottomSafeHeight: 320,
} as const;
