export type BrandColorToken = 'atrum' | 'denario' | 'ostrum' | 'bolinus' | 'aureo';

export type BaseMode = 'dark' | 'light';

export type AccentToken = 'bolinus' | 'denario' | 'aureo' | 'ostrum' | 'atrum';

export type TonalOpacity = 100 | 80 | 60 | 40 | 20;

export type PresetId =
  | 'linkedin-banner'
  | 'social-square'
  | 'social-portrait'
  | 'social-story'
  | 'brand-wallpaper';

export type TemplateId =
  | 'editorial'
  | 'monumento'
  | 'dato'
  | 'cita'
  | 'anuncio'
  | 'foto';

export type TextAnchor = 'auto' | 'top' | 'center' | 'bottom';

export type TextSize = 'S' | 'M' | 'L';

export type EditorialGridId =
  | 'none'
  | 'thirds'
  | 'columns-12'
  | 'modular'
  | 'golden'
  | 'baseline';

export type MovableLayerId = 'brandMark' | 'text' | 'media' | 'resource' | 'glow';

export type LayerId = MovableLayerId | 'background';

export type InspectorTarget = 'canvas' | LayerId;

export type GlowColorChoice = 'auto' | 'bolinus' | 'ostrum' | 'denario';

export interface GlowConfig {
  enabled: boolean;
  intensity: number; // 0 to 100
  size: number; // 25 to 130 (% of canvas max dim)
  offsetX: number; // -100 to 100 (% of canvas width)
  offsetY: number; // -100 to 100 (% of canvas height)
  followResource: boolean;
  colorToken: GlowColorChoice;
}

export interface LayersConfig {
  order: MovableLayerId[]; // index 0 is topmost
  visibility: Record<MovableLayerId, boolean>;
}

export interface LayoutConfig {
  templateId: TemplateId;
  resourceScale: number; // 0.3 to 2.5
  resourceOffsetX: number; // -100 to 100 (% of canvas width)
  resourceOffsetY: number; // -100 to 100 (% of canvas height)
  resourceFlip: boolean; // mirrors the graphic resource only (never the logo)
  textAnchor: TextAnchor;
  textSize: TextSize;
  textWidthPct: number | null; // 35 to 100 (% of content box), null = template default
  textOffsetX: number; // -50 to 50 (% of canvas width)
  textOffsetY: number; // -50 to 50 (% of canvas height)
}

export type GraphicResourceId =
  | 'roman-column'
  | 'roman-arch'
  | 'roman-bust'
  | 'pantheon-dome'
  | 'roman-coin'
  | 'laurel-wreath'
  | 'digital-wave';

export type BrandMarkVariant = 'wordmark' | 'isotipo-solid' | 'isotipo-mosaic' | 'none';

export type BrandMarkPosition = 'top-left' | 'top-right' | 'center' | 'bottom-right';

export type FadeDirection = 'left' | 'right' | 'bottom' | 'radial';

export type ImageFrameStyle = 'minimal' | 'brackets' | 'pixels' | 'vignette';

export type StudioTab = 'static' | 'motion';

export type MotionEffect = 'marble-scan' | 'matrix-pulse' | 'cosmic-dissolve';

export type TextMotionMode = 'static' | 'typewriter' | 'fade-stagger';

export type SweepDirection = 'vertical' | 'horizontal';

export type VideoFormat = 'mp4' | 'webm';

export type VideoFps = 30 | 60;

export type VideoScale = 1 | 2;

export interface MosaicConfig {
  resource: GraphicResourceId;
  density: number; // 0 to 100
  columns: 1 | 2 | 3; // Number of columns when resource === 'roman-column'
  columnGap: number; // 0 to 100 (% spread between columns)
  mosaicTone: TonalOpacity; // 100 | 80 | 60 | 40 | 20
  glowIntensity: number; // legacy/fallback, synchronized with glow.intensity
  silverSparkle: number; // 0 to 50
  fading: number; // 0 to 100
  fadeDirection: FadeDirection;
  seed: number;
}

export interface TextEngineConfig {
  enabled: boolean;
  preTitle: string; // max 30 chars, JetBrains Mono uppercase
  headline: string; // max 70 chars, Oxygen Bold
  lead: string; // max 140 chars, Oxygen Regular
  statusChip: string; // max 36 chars, JetBrains Mono terminal chip
  metricValue: string; // max 16 chars, e.g. "+45.2%" or "99.9%"
  metricLabel: string; // max 24 chars, e.g. "UPTIME_SLA"
}

export interface BrandMarkConfig {
  variant: BrandMarkVariant;
  position: BrandMarkPosition;
  scale: number; // 1.0 to 2.2 multiplier above minimum size
}

export interface MediaSlotConfig {
  hasImage: boolean;
  fileName: string;
  frameStyle: ImageFrameStyle;
  zoom: number; // 1.0 to 2.5
  panX: number; // -100 to 100
  panY: number; // -100 to 100
  vignetteOpacity: 0 | 20 | 40 | 60 | 80;
}

export interface MotionConfig {
  effect: MotionEffect;
  durationSec: number; // 1.0 to 60.0 (total video/piece duration)
  effectCycleSec: number; // 1.0 to 15.0 (duration of one background/halftone effect cycle)
  effectLoop: boolean; // true = loop halftone/glow effect across durationSec; false = play once
  textRevealSec: number; // 0.4 to 6.0 (duration of text & metric entrance animation)
  textLoop: boolean; // false = reveal text once & hold steady; true = repeat every effectCycleSec
  sweepSpeed: number; // 0.5 to 2.5
  sweepDirection: SweepDirection;
  glowIntensity: number; // 0 to 100
  silverSparkle: number; // 0 to 50
  textMotion: TextMotionMode;
  fps: VideoFps;
  format: VideoFormat;
  exportScale: VideoScale;
  loop: boolean;
}

export interface StudioState {
  presetId: PresetId;
  mode: BaseMode;
  accent: AccentToken;
  layout: LayoutConfig;
  glow: GlowConfig;
  layers: LayersConfig;
  mosaic: MosaicConfig;
  brandMark: BrandMarkConfig;
  text: TextEngineConfig;
  media: MediaSlotConfig;
  motion: MotionConfig;
}

export interface SerializablePreset {
  schema: 'aurelius-studio-v3' | 'aurelius-studio-d2-v2' | 'aurelius-studio-d1-v1';
  presetId: PresetId;
  mode: BaseMode;
  accent: AccentToken;
  layout?: LayoutConfig;
  glow?: GlowConfig;
  layers?: LayersConfig;
  mosaic: MosaicConfig;
  brandMark: BrandMarkConfig;
  text: TextEngineConfig;
  mediaFrame: Omit<MediaSlotConfig, 'hasImage' | 'fileName'>;
  motion?: MotionConfig;
}

export interface LogEntry {
  id: string;
  timestamp: string;
  tag: string;
  message: string;
  level: 'info' | 'warn' | 'ok';
}
