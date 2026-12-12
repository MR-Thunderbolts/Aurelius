import {
  CANVAS_PRESETS,
  LINKEDIN_AVATAR_ZONES,
  STORY_UI_ZONES,
  type CanvasPresetSpec,
} from '@/lib/presets';
import type {
  BrandMarkPosition,
  PresetId,
  StudioState,
  TemplateId,
} from '@/types/studio';

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface TemplateSpec {
  id: TemplateId;
  name: string;
  description: string;
}

export const TEMPLATES: Record<TemplateId, TemplateSpec> = {
  editorial: {
    id: 'editorial',
    name: 'Editorial',
    description: 'Texto a la izquierda, arquitectura a la derecha',
  },
  monumento: {
    id: 'monumento',
    name: 'Monumento',
    description: 'Recurso a gran escala detrás del texto',
  },
  dato: {
    id: 'dato',
    name: 'Dato / KPI',
    description: 'Métrica protagonista',
  },
  cita: {
    id: 'cita',
    name: 'Cita',
    description: 'Frase destacada con atribución',
  },
  anuncio: {
    id: 'anuncio',
    name: 'Anuncio',
    description: 'Titular arriba, recurso emergiendo abajo',
  },
  foto: {
    id: 'foto',
    name: 'Foto + Marca',
    description: 'Imagen protagonista con marco de marca',
  },
};

export const TEMPLATE_LIST: readonly TemplateSpec[] = [
  TEMPLATES.editorial,
  TEMPLATES.monumento,
  TEMPLATES.dato,
  TEMPLATES.cita,
  TEMPLATES.anuncio,
  TEMPLATES.foto,
] as const;

export type AspectClass = 'wide' | 'landscape' | 'square' | 'tall';

export function getAspectClass(w: number, h: number): AspectClass {
  const r = w / Math.max(1, h);
  if (r >= 2.5) return 'wide';
  if (r >= 1.3) return 'landscape';
  if (r >= 0.9) return 'square';
  return 'tall';
}

export function getContentBox(preset: CanvasPresetSpec): Rect {
  const m = preset.safeMargin;
  if (preset.id === 'social-story') {
    return {
      x: m,
      y: STORY_UI_ZONES.topSafeHeight,
      width: preset.width - 2 * m,
      height: preset.height - STORY_UI_ZONES.topSafeHeight - STORY_UI_ZONES.bottomSafeHeight,
    };
  }
  return {
    x: m,
    y: m,
    width: preset.width - 2 * m,
    height: preset.height - 2 * m,
  };
}

export interface TemplateLayout {
  resourceBox: Rect;
  textBox: Rect;
  mediaBox: Rect;
  resourceBehindText: boolean;
  scrim: 'none' | 'bottom' | 'left';
  heroMetric: boolean;
  quoteMode: boolean;
  toneMul: number;
  defaultAnchor: 'top' | 'center' | 'bottom';
  rule: boolean;
  typeScale: number;
}

type FractionTuple = readonly [number, number, number, number];

interface AspectEntry {
  T: FractionTuple;
  R: FractionTuple;
  M?: FractionTuple;
  defaultAnchor?: 'top' | 'center' | 'bottom';
  scrim?: 'none' | 'bottom' | 'left';
}

interface TemplateTable {
  aspects: Record<AspectClass, AspectEntry>;
  resourceBehindText?: boolean;
  heroMetric?: boolean;
  quoteMode?: boolean;
  toneMul?: number;
  rule?: boolean;
  defaultAnchor?: 'top' | 'center' | 'bottom';
}

const EDITORIAL_MEDIA: Record<AspectClass, FractionTuple> = {
  wide: [0.74, 0, 0.26, 1],
  landscape: [0.56, 0, 0.44, 1],
  square: [0.6, 0.5, 0.4, 0.5],
  tall: [0, 0, 1, 0.5],
};

const TEMPLATE_TABLES: Record<TemplateId, TemplateTable> = {
  editorial: {
    aspects: {
      wide: { T: [0, 0.04, 0.5, 0.92], R: [0.56, -0.25, 0.46, 1.5], defaultAnchor: 'center' },
      landscape: { T: [0, 0.12, 0.46, 0.76], R: [0.5, -0.08, 0.52, 1.16], defaultAnchor: 'center' },
      square: { T: [0, 0.1, 0.58, 0.8], R: [0.56, 0, 0.46, 1.08], defaultAnchor: 'top' },
      tall: { T: [0, 0.6, 1, 0.4], R: [0, -0.02, 1, 0.56], defaultAnchor: 'top' },
    },
  },
  monumento: {
    resourceBehindText: true,
    defaultAnchor: 'bottom',
    aspects: {
      wide: { T: [0, 0.1, 0.48, 0.8], R: [0.3, -0.3, 0.7, 1.6], scrim: 'left' },
      landscape: { T: [0, 0.5, 0.5, 0.5], R: [0.18, -0.1, 0.82, 1.2], scrim: 'left' },
      square: { T: [0, 0.62, 0.8, 0.38], R: [0.05, -0.08, 0.9, 1], scrim: 'bottom' },
      tall: { T: [0, 0.66, 1, 0.34], R: [-0.05, -0.06, 1.1, 0.86], scrim: 'bottom' },
    },
  },
  dato: {
    heroMetric: true,
    defaultAnchor: 'center',
    aspects: {
      wide: { T: [0, 0.04, 0.55, 0.92], R: [0.62, -0.2, 0.38, 1.4] },
      landscape: { T: [0, 0.1, 0.55, 0.8], R: [0.6, 0, 0.4, 1] },
      square: { T: [0, 0.08, 0.7, 0.84], R: [0.66, 0.3, 0.34, 0.72] },
      tall: { T: [0, 0.1, 1, 0.6], R: [0.45, 0.62, 0.55, 0.4] },
    },
  },
  cita: {
    quoteMode: true,
    toneMul: 0.6,
    defaultAnchor: 'center',
    aspects: {
      wide: { T: [0, 0.06, 0.6, 0.88], R: [0.66, -0.2, 0.34, 1.4] },
      landscape: { T: [0, 0.12, 0.6, 0.76], R: [0.64, 0, 0.36, 1] },
      square: { T: [0, 0.14, 0.86, 0.72], R: [0.6, 0.4, 0.42, 0.62] },
      tall: { T: [0, 0.22, 1, 0.5], R: [0.35, 0.66, 0.65, 0.36] },
    },
  },
  anuncio: {
    rule: true,
    defaultAnchor: 'top',
    aspects: {
      wide: { T: [0, 0.04, 0.5, 0.92], R: [0.45, 0.2, 0.55, 0.95] },
      landscape: { T: [0, 0, 0.6, 0.5], R: [0, 0.5, 1, 0.6] },
      square: { T: [0, 0, 0.85, 0.48], R: [0, 0.5, 1, 0.56] },
      tall: { T: [0, 0, 1, 0.42], R: [0, 0.46, 1, 0.6] },
    },
  },
  foto: {
    toneMul: 0.6,
    defaultAnchor: 'top',
    aspects: {
      wide: { M: [0.56, 0, 0.44, 1], T: [0, 0.04, 0.5, 0.92], R: [0.36, -0.2, 0.3, 1.4] },
      landscape: { M: [0.5, 0, 0.5, 1], T: [0, 0.15, 0.44, 0.7], R: [0.3, 0, 0.3, 1] },
      square: { M: [0, 0, 1, 0.56], T: [0, 0.62, 0.9, 0.38], R: [0.6, 0.5, 0.4, 0.5] },
      tall: { M: [0, 0, 1, 0.55], T: [0, 0.6, 1, 0.4], R: [0.5, 0.4, 0.5, 0.4] },
    },
  },
};

function toPx(C: Rect, f: FractionTuple): Rect {
  return {
    x: C.x + f[0] * C.width,
    y: C.y + f[1] * C.height,
    width: f[2] * C.width,
    height: f[3] * C.height,
  };
}

export function computeTemplateLayout(
  state: StudioState,
  preset: CanvasPresetSpec = CANVAS_PRESETS[state.presetId]
): TemplateLayout {
  const C = getContentBox(preset);
  const aspect = getAspectClass(preset.width, preset.height);
  const table = TEMPLATE_TABLES[state.layout.templateId] ?? TEMPLATE_TABLES.editorial;
  const entry = table.aspects[aspect];

  const textBox = toPx(C, entry.T);
  const rawResourceBox = toPx(C, entry.R);
  const mediaBox = toPx(C, entry.M ?? EDITORIAL_MEDIA[aspect]);

  // LinkedIn rule: clamp textBox.x past desktop avatar safe zone
  if (preset.id === 'linkedin-banner') {
    const minLeft =
      LINKEDIN_AVATAR_ZONES.desktop.safeBox.x +
      LINKEDIN_AVATAR_ZONES.desktop.safeBox.width +
      36;
    if (textBox.x < minLeft) {
      const delta = minLeft - textBox.x;
      textBox.x = minLeft;
      textBox.width = Math.max(240, textBox.width - delta);
    }
  }

  // Optional user-defined text column width (% of content box)
  if (state.layout.textWidthPct !== null) {
    const desiredW = (C.width * state.layout.textWidthPct) / 100;
    const maxAvail = C.x + C.width - textBox.x;
    textBox.width = Math.max(200, Math.min(maxAvail, desiredW));
  }

  // Apply user-defined X/Y offset to textBox, clamped within safe content area C
  const textOffX = ((state.layout.textOffsetX ?? 0) * preset.width) / 100;
  const textOffY = ((state.layout.textOffsetY ?? 0) * preset.height) / 100;
  if (textOffX !== 0 || textOffY !== 0) {
    const maxTextX = Math.max(C.x, C.x + C.width - textBox.width);
    const maxTextY = Math.max(C.y, C.y + C.height - Math.min(textBox.height, C.height));
    textBox.x = Math.max(C.x, Math.min(maxTextX, textBox.x + textOffX));
    textBox.y = Math.max(C.y, Math.min(maxTextY, textBox.y + textOffY));
  }

  // Apply user overrides to resourceBox only (scale around center + offset % of canvas)
  const scale = state.layout.resourceScale;
  const cx = rawResourceBox.x + rawResourceBox.width / 2;
  const cy = rawResourceBox.y + rawResourceBox.height / 2;
  const scaledW = rawResourceBox.width * scale;
  const scaledH = rawResourceBox.height * scale;
  const offsetX = (state.layout.resourceOffsetX * preset.width) / 100;
  const offsetY = (state.layout.resourceOffsetY * preset.height) / 100;

  const resourceBox: Rect = {
    x: cx - scaledW / 2 + offsetX,
    y: cy - scaledH / 2 + offsetY,
    width: scaledW,
    height: scaledH,
  };

  return {
    resourceBox,
    textBox,
    mediaBox,
    resourceBehindText: table.resourceBehindText ?? false,
    scrim: entry.scrim ?? 'none',
    heroMetric: table.heroMetric ?? false,
    quoteMode: table.quoteMode ?? false,
    toneMul: table.toneMul ?? 1,
    defaultAnchor: entry.defaultAnchor ?? table.defaultAnchor ?? 'top',
    rule: table.rule ?? false,
    typeScale: 1,
  };
}

export function getTemplateDefaultMarkPosition(
  templateId: TemplateId,
  presetId: PresetId
): BrandMarkPosition {
  if (presetId === 'linkedin-banner') return 'bottom-right';
  if (templateId === 'cita' || templateId === 'anuncio') return 'bottom-right';
  return 'top-left';
}

