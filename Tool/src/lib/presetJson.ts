import {
  BRAND_COLORS,
  getDefaultAccentForMode,
  isAccentAuthorized,
  TEXT_LIMITS,
} from '@/lib/brandTokens';
import type {
  AccentToken,
  BaseMode,
  BrandMarkPosition,
  BrandMarkVariant,
  FadeDirection,
  GlowColorChoice,
  GraphicResourceId,
  ImageFrameStyle,
  MotionEffect,
  MovableLayerId,
  PresetId,
  SerializablePreset,
  StudioState,
  TemplateId,
  TextAnchor,
  TextMotionMode,
  TextSize,
} from '@/types/studio';

const VALID_PRESETS: readonly PresetId[] = [
  'linkedin-banner',
  'social-square',
  'social-portrait',
  'social-story',
  'brand-wallpaper',
];
const VALID_MODES: readonly BaseMode[] = ['dark', 'light'];
const VALID_TEMPLATES: readonly TemplateId[] = [
  'editorial',
  'monumento',
  'dato',
  'cita',
  'anuncio',
  'foto',
];
const VALID_ANCHORS: readonly TextAnchor[] = ['auto', 'top', 'center', 'bottom'];
const VALID_TEXT_SIZES: readonly TextSize[] = ['S', 'M', 'L'];
const VALID_GLOW_COLORS: readonly GlowColorChoice[] = ['auto', 'bolinus', 'ostrum', 'denario'];
const VALID_MOVABLE_LAYERS: readonly MovableLayerId[] = [
  'brandMark',
  'text',
  'media',
  'resource',
  'glow',
];
const VALID_RESOURCES: readonly GraphicResourceId[] = [
  'roman-column',
  'roman-arch',
  'roman-bust',
  'pantheon-dome',
  'roman-coin',
  'laurel-wreath',
  'digital-wave',
];
const VALID_FADE_DIRS: readonly FadeDirection[] = ['left', 'right', 'bottom', 'radial'];
const VALID_MARK_VARIANTS: readonly BrandMarkVariant[] = [
  'wordmark',
  'isotipo-solid',
  'isotipo-mosaic',
  'none',
];
const VALID_MARK_POSITIONS: readonly BrandMarkPosition[] = [
  'top-left',
  'top-right',
  'center',
  'bottom-right',
];
const VALID_FRAME_STYLES: readonly ImageFrameStyle[] = [
  'minimal',
  'brackets',
  'pixels',
  'vignette',
];
const VALID_TONES = new Set([100, 80, 60, 40, 20]);
const VALID_VIGNETTE_STEPS = new Set([0, 20, 40, 60, 80]);
const VALID_MOTION_EFFECTS: readonly MotionEffect[] = [
  'marble-scan',
  'matrix-pulse',
  'cosmic-dissolve',
];
const VALID_TEXT_MOTIONS: readonly TextMotionMode[] = [
  'static',
  'typewriter',
  'fade-stagger',
];

function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || Number.isNaN(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}

export function serializePreset(state: StudioState): string {
  const payload: SerializablePreset = {
    schema: 'aurelius-studio-v3',
    presetId: state.presetId,
    mode: state.mode,
    accent: state.accent,
    layout: { ...state.layout },
    glow: { ...state.glow },
    layers: {
      order: [...state.layers.order],
      visibility: { ...state.layers.visibility },
    },
    mosaic: { ...state.mosaic },
    brandMark: { ...state.brandMark },
    text: { ...state.text },
    mediaFrame: {
      frameStyle: state.media.frameStyle,
      zoom: state.media.zoom,
      panX: state.media.panX,
      panY: state.media.panY,
      vignetteOpacity: state.media.vignetteOpacity,
    },
    motion: { ...state.motion },
  };
  return JSON.stringify(payload, null, 2);
}

export function parseAndValidatePreset(
  jsonText: string
): { ok: true; data: Partial<StudioState> } | { ok: false; error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    return { ok: false, error: 'JSON inválido: revisa comillas y llaves.' };
  }

  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, error: 'El preset debe ser un objeto JSON válido.' };
  }

  const raw = parsed as Record<string, unknown>;

  if (
    raw.schema !== 'aurelius-studio-v3' &&
    raw.schema !== 'aurelius-studio-d2-v2' &&
    raw.schema !== 'aurelius-studio-d1-v1'
  ) {
    return {
      ok: false,
      error: 'Esquema no reconocido. Se esperaba "aurelius-studio-v3".',
    };
  }

  if (!VALID_PRESETS.includes(raw.presetId as PresetId)) {
    return { ok: false, error: 'Formato fuera de los 5 oficiales.' };
  }

  if (!VALID_MODES.includes(raw.mode as BaseMode)) {
    return { ok: false, error: 'mode debe ser "dark" (Atrum) o "light" (Denario).' };
  }

  const mode = raw.mode as BaseMode;
  const rawAccent = raw.accent as AccentToken;
  if (!(rawAccent in BRAND_COLORS)) {
    return { ok: false, error: 'Token de acento fuera de la paleta Aurelius.' };
  }
  const safeAccent = isAccentAuthorized(mode, rawAccent)
    ? rawAccent
    : getDefaultAccentForMode(mode);

  const layoutRaw = (raw.layout ?? {}) as Record<string, unknown>;
  const templateId = VALID_TEMPLATES.includes(layoutRaw.templateId as TemplateId)
    ? (layoutRaw.templateId as TemplateId)
    : 'editorial';
  const textAnchor = VALID_ANCHORS.includes(layoutRaw.textAnchor as TextAnchor)
    ? (layoutRaw.textAnchor as TextAnchor)
    : 'auto';
  const textSize = VALID_TEXT_SIZES.includes(layoutRaw.textSize as TextSize)
    ? (layoutRaw.textSize as TextSize)
    : 'M';
  const textWidthPct =
    typeof layoutRaw.textWidthPct === 'number' && !Number.isNaN(layoutRaw.textWidthPct)
      ? Math.round(clampNumber(layoutRaw.textWidthPct, 35, 100, 60))
      : null;

  const mosaicRaw = (raw.mosaic ?? {}) as Record<string, unknown>;
  const resource = VALID_RESOURCES.includes(mosaicRaw.resource as GraphicResourceId)
    ? (mosaicRaw.resource as GraphicResourceId)
    : 'roman-column';
  const columnsRaw = clampNumber(mosaicRaw.columns, 1, 3, 3);
  const toneRaw = VALID_TONES.has(mosaicRaw.mosaicTone as number)
    ? (mosaicRaw.mosaicTone as 100 | 80 | 60 | 40 | 20)
    : 100;
  const fadeDir = VALID_FADE_DIRS.includes(mosaicRaw.fadeDirection as FadeDirection)
    ? (mosaicRaw.fadeDirection as FadeDirection)
    : 'left';

  const glowRaw = (raw.glow ?? {}) as Record<string, unknown>;
  const glowColor = VALID_GLOW_COLORS.includes(glowRaw.colorToken as GlowColorChoice)
    ? (glowRaw.colorToken as GlowColorChoice)
    : 'auto';
  const fallbackGlowIntensity = clampNumber(mosaicRaw.glowIntensity, 0, 100, 68);
  const glowIntensity = Math.round(
    clampNumber(glowRaw.intensity, 0, 100, fallbackGlowIntensity)
  );
  const glowEnabled = typeof glowRaw.enabled === 'boolean' ? glowRaw.enabled : true;

  const textRaw = (raw.text ?? {}) as Record<string, unknown>;
  const textEnabled = typeof textRaw.enabled === 'boolean' ? textRaw.enabled : true;

  const layersRaw = (raw.layers ?? {}) as Record<string, unknown>;
  let order: MovableLayerId[] = [...VALID_MOVABLE_LAYERS];
  if (Array.isArray(layersRaw.order)) {
    const seen = new Set<MovableLayerId>();
    const filtered: MovableLayerId[] = [];
    for (const item of layersRaw.order) {
      if (
        VALID_MOVABLE_LAYERS.includes(item as MovableLayerId) &&
        !seen.has(item as MovableLayerId)
      ) {
        seen.add(item as MovableLayerId);
        filtered.push(item as MovableLayerId);
      }
    }
    for (const missing of VALID_MOVABLE_LAYERS) {
      if (!seen.has(missing)) filtered.push(missing);
    }
    order = filtered;
  }

  const visRaw = (layersRaw.visibility ?? {}) as Record<string, unknown>;
  const visibility: Record<MovableLayerId, boolean> = {
    brandMark: typeof visRaw.brandMark === 'boolean' ? visRaw.brandMark : true,
    text: typeof visRaw.text === 'boolean' ? visRaw.text : textEnabled,
    media: typeof visRaw.media === 'boolean' ? visRaw.media : true,
    resource: typeof visRaw.resource === 'boolean' ? visRaw.resource : true,
    glow: typeof visRaw.glow === 'boolean' ? visRaw.glow : glowEnabled,
  };

  const brandRaw = (raw.brandMark ?? {}) as Record<string, unknown>;
  const variant = VALID_MARK_VARIANTS.includes(brandRaw.variant as BrandMarkVariant)
    ? (brandRaw.variant as BrandMarkVariant)
    : 'wordmark';
  const position = VALID_MARK_POSITIONS.includes(brandRaw.position as BrandMarkPosition)
    ? (brandRaw.position as BrandMarkPosition)
    : 'bottom-right';

  const preTitle =
    typeof textRaw.preTitle === 'string'
      ? textRaw.preTitle.toUpperCase().slice(0, TEXT_LIMITS.preTitle)
      : '';
  const headline =
    typeof textRaw.headline === 'string' ? textRaw.headline.slice(0, TEXT_LIMITS.headline) : '';
  const lead = typeof textRaw.lead === 'string' ? textRaw.lead.slice(0, TEXT_LIMITS.lead) : '';
  const statusChip =
    typeof textRaw.statusChip === 'string'
      ? textRaw.statusChip.slice(0, TEXT_LIMITS.statusChip)
      : '[ STATUS: READY ]';
  const metricValue =
    typeof textRaw.metricValue === 'string'
      ? textRaw.metricValue.slice(0, TEXT_LIMITS.metricValue)
      : '';
  const metricLabel =
    typeof textRaw.metricLabel === 'string'
      ? textRaw.metricLabel.slice(0, TEXT_LIMITS.metricLabel)
      : '';

  const mediaFrameRaw = (raw.mediaFrame ?? {}) as Record<string, unknown>;
  const frameStyle = VALID_FRAME_STYLES.includes(mediaFrameRaw.frameStyle as ImageFrameStyle)
    ? (mediaFrameRaw.frameStyle as ImageFrameStyle)
    : 'brackets';
  const vignetteStep = VALID_VIGNETTE_STEPS.has(mediaFrameRaw.vignetteOpacity as number)
    ? (mediaFrameRaw.vignetteOpacity as 0 | 20 | 40 | 60 | 80)
    : 40;

  const motionRaw = (raw.motion ?? {}) as Record<string, unknown>;
  const effect = VALID_MOTION_EFFECTS.includes(motionRaw.effect as MotionEffect)
    ? (motionRaw.effect as MotionEffect)
    : 'marble-scan';
  const textMotion = VALID_TEXT_MOTIONS.includes(motionRaw.textMotion as TextMotionMode)
    ? (motionRaw.textMotion as TextMotionMode)
    : 'typewriter';

  const mosaicSparkle = mosaicRaw.silverSparkle ?? mosaicRaw.aureoSparkle;
  const motionSparkle = motionRaw.silverSparkle ?? motionRaw.aureoSparkle;

  return {
    ok: true,
    data: {
      presetId: raw.presetId as PresetId,
      mode,
      accent: safeAccent,
      layout: {
        templateId,
        resourceScale: Number(clampNumber(layoutRaw.resourceScale, 0.3, 2.5, 1.0).toFixed(2)),
        resourceOffsetX: Math.round(clampNumber(layoutRaw.resourceOffsetX, -100, 100, 0)),
        resourceOffsetY: Math.round(clampNumber(layoutRaw.resourceOffsetY, -100, 100, 0)),
        resourceFlip: typeof layoutRaw.resourceFlip === 'boolean' ? layoutRaw.resourceFlip : false,
        textAnchor,
        textSize,
        textWidthPct,
        textOffsetX: Math.round(clampNumber(layoutRaw.textOffsetX, -50, 50, 0)),
        textOffsetY: Math.round(clampNumber(layoutRaw.textOffsetY, -50, 50, 0)),
      },
      glow: {
        enabled: glowEnabled && visibility.glow,
        intensity: glowIntensity,
        size: Math.round(clampNumber(glowRaw.size, 25, 130, 58)),
        offsetX: Math.round(clampNumber(glowRaw.offsetX, -100, 100, 0)),
        offsetY: Math.round(clampNumber(glowRaw.offsetY, -100, 100, 0)),
        followResource:
          typeof glowRaw.followResource === 'boolean' ? glowRaw.followResource : true,
        colorToken: glowColor,
      },
      layers: {
        order,
        visibility,
      },
      mosaic: {
        resource,
        density: Math.round(clampNumber(mosaicRaw.density, 0, 100, 84)),
        columns: Math.round(columnsRaw) as 1 | 2 | 3,
        columnGap: Math.round(clampNumber(mosaicRaw.columnGap, 0, 100, 50)),
        mosaicTone: toneRaw,
        glowIntensity,
        silverSparkle: Math.round(clampNumber(mosaicSparkle, 0, 50, 16)),
        fading: Math.round(clampNumber(mosaicRaw.fading, 0, 100, 52)),
        fadeDirection: fadeDir,
        seed: Math.round(clampNumber(mosaicRaw.seed, 1, 999999, 4209)),
      },
      brandMark: {
        variant,
        position,
        scale: Number(clampNumber(brandRaw.scale, 1.0, 2.2, 1.25).toFixed(2)),
      },
      text: {
        enabled: textEnabled && visibility.text,
        preTitle,
        headline,
        lead,
        statusChip,
        metricValue,
        metricLabel,
      },
      media: {
        hasImage: false,
        fileName: '',
        frameStyle,
        zoom: Number(clampNumber(mediaFrameRaw.zoom, 1.0, 2.5, 1.0).toFixed(2)),
        panX: Math.round(clampNumber(mediaFrameRaw.panX, -100, 100, 0)),
        panY: Math.round(clampNumber(mediaFrameRaw.panY, -100, 100, 0)),
        vignetteOpacity: vignetteStep,
      },
      motion: {
        effect,
        durationSec: Number(clampNumber(motionRaw.durationSec, 1.0, 60.0, 4.0).toFixed(1)),
        effectCycleSec: Number(clampNumber(motionRaw.effectCycleSec, 1.0, 15.0, 4.0).toFixed(1)),
        effectLoop: typeof motionRaw.effectLoop === 'boolean' ? motionRaw.effectLoop : true,
        textRevealSec: Number(clampNumber(motionRaw.textRevealSec, 0.4, 6.0, 1.8).toFixed(1)),
        textLoop: typeof motionRaw.textLoop === 'boolean' ? motionRaw.textLoop : false,
        sweepSpeed: Number(clampNumber(motionRaw.sweepSpeed, 0.5, 2.5, 1.0).toFixed(1)),
        sweepDirection: motionRaw.sweepDirection === 'horizontal' ? 'horizontal' : 'vertical',
        glowIntensity: Math.round(clampNumber(motionRaw.glowIntensity, 0, 100, 78)),
        silverSparkle: Math.round(clampNumber(motionSparkle, 0, 50, 24)),
        textMotion,
        fps: motionRaw.fps === 30 ? 30 : 60,
        format: motionRaw.format === 'webm' ? 'webm' : 'mp4',
        exportScale: motionRaw.exportScale === 1 ? 1 : 2,
        loop: typeof motionRaw.loop === 'boolean' ? motionRaw.loop : true,
      },
    },
  };
}
