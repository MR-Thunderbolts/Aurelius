import React, { createContext, useCallback, useContext, useMemo, useReducer } from 'react';
import { getDefaultAccentForMode, TEXT_LIMITS } from '@/lib/brandTokens';
import { getTemplateDefaultMarkPosition } from '@/lib/templates';
import type {
  AccentToken,
  BaseMode,
  BrandMarkConfig,
  EditorialGridId,
  GlowConfig,
  InspectorTarget,
  LayersConfig,
  LayoutConfig,
  LogEntry,
  MediaSlotConfig,
  MosaicConfig,
  MotionConfig,
  MovableLayerId,
  PresetId,
  StudioState,
  StudioTab,
  TemplateId,
  TextEngineConfig,
} from '@/types/studio';

export const DEFAULT_LAYOUT: LayoutConfig = {
  templateId: 'editorial',
  resourceScale: 1.0,
  resourceOffsetX: 0,
  resourceOffsetY: 0,
  resourceFlip: false,
  textAnchor: 'auto',
  textSize: 'M',
  textWidthPct: null,
  textOffsetX: 0,
  textOffsetY: 0,
};

export const DEFAULT_GLOW: GlowConfig = {
  enabled: true,
  intensity: 68,
  size: 58,
  offsetX: 0,
  offsetY: 0,
  followResource: true,
  colorToken: 'auto',
};

export const DEFAULT_LAYERS: LayersConfig = {
  order: ['brandMark', 'text', 'media', 'resource', 'glow'],
  visibility: {
    brandMark: true,
    text: true,
    media: true,
    resource: true,
    glow: true,
  },
};

export const DEFAULT_STUDIO_STATE: StudioState = {
  presetId: 'linkedin-banner',
  mode: 'dark',
  accent: 'bolinus',
  layout: DEFAULT_LAYOUT,
  glow: DEFAULT_GLOW,
  layers: DEFAULT_LAYERS,
  mosaic: {
    resource: 'roman-column',
    density: 84,
    columns: 3,
    columnGap: 50,
    mosaicTone: 100,
    glowIntensity: 68,
    silverSparkle: 16,
    fading: 52,
    fadeDirection: 'left',
    seed: 4209,
  },
  brandMark: {
    variant: 'wordmark',
    position: 'bottom-right',
    scale: 1.25,
  },
  text: {
    enabled: true,
    preTitle: 'AURELIUS // ENGINEERING',
    headline: 'Arquitectura clásica y sistemas deterministas.',
    lead: 'Generación autónoma de activos visuales bajo guardarraíles estrictos de identidad.',
    statusChip: '[ STATUS: READY ]',
    metricValue: '',
    metricLabel: '',
  },
  media: {
    hasImage: false,
    fileName: '',
    frameStyle: 'brackets',
    zoom: 1.0,
    panX: 0,
    panY: 0,
    vignetteOpacity: 40,
  },
  motion: {
    effect: 'marble-scan',
    durationSec: 4.0,
    effectCycleSec: 4.0,
    effectLoop: true,
    textRevealSec: 1.8,
    textLoop: false,
    sweepSpeed: 1.0,
    sweepDirection: 'vertical',
    glowIntensity: 78,
    silverSparkle: 24,
    textMotion: 'typewriter',
    fps: 60,
    format: 'mp4',
    exportScale: 2,
    loop: true,
  },
};

export type ZoomSetting = 'fit' | number;
export type LeftPanelTab = 'templates' | 'layers';

interface StudioContextStore {
  state: StudioState;
  past: StudioState[];
  future: StudioState[];
  historyKey: string;
  historyAt: number;
  activeTab: StudioTab;
  leftTab: LeftPanelTab;
  selectedLayer: InspectorTarget;
  isPlaying: boolean;
  currentFrame: number;
  showGuides: boolean;
  editorialGrid: EditorialGridId;
  zoom: ZoomSetting;
  fontsReady: boolean;
  isExporting: boolean;
  loadedImage: HTMLImageElement | null;
  logs: LogEntry[];
}

export type StudioAction =
  | { type: 'SET_TAB'; tab: StudioTab }
  | { type: 'SET_LEFT_TAB'; tab: LeftPanelTab }
  | { type: 'SELECT_LAYER'; layer: InspectorTarget }
  | { type: 'TOGGLE_LAYER_VISIBILITY'; layer: MovableLayerId }
  | { type: 'MOVE_LAYER'; layer: MovableLayerId; direction: 'up' | 'down' }
  | { type: 'UPDATE_GLOW'; patch: Partial<GlowConfig> }
  | { type: 'RESET_GLOW_POSITION' }
  | { type: 'SET_PLAYING'; playing: boolean }
  | { type: 'SET_FRAME'; frame: number }
  | { type: 'SET_PRESET'; presetId: PresetId }
  | { type: 'SET_TEMPLATE'; templateId: TemplateId }
  | { type: 'UPDATE_LAYOUT'; patch: Partial<LayoutConfig> }
  | { type: 'RESET_RESOURCE_POSITION' }
  | { type: 'RESET_TEXT_POSITION' }
  | { type: 'SET_MODE'; mode: BaseMode }
  | { type: 'SET_ACCENT'; accent: AccentToken }
  | { type: 'UPDATE_MOSAIC'; patch: Partial<MosaicConfig> }
  | { type: 'RANDOMIZE_SEED' }
  | { type: 'UPDATE_BRAND_MARK'; patch: Partial<BrandMarkConfig> }
  | { type: 'UPDATE_TEXT'; patch: Partial<TextEngineConfig> }
  | { type: 'UPDATE_MEDIA'; patch: Partial<MediaSlotConfig> }
  | { type: 'UPDATE_MOTION'; patch: Partial<MotionConfig> }
  | { type: 'SET_LOADED_IMAGE'; image: HTMLImageElement | null; fileName: string }
  | { type: 'TOGGLE_GUIDES' }
  | { type: 'SET_EDITORIAL_GRID'; grid: EditorialGridId }
  | { type: 'SET_ZOOM'; zoom: ZoomSetting }
  | { type: 'SET_FONTS_READY'; ready: boolean }
  | { type: 'SET_EXPORTING'; exporting: boolean }
  | { type: 'LOAD_PRESET_DATA'; data: Partial<StudioState> }
  | { type: 'HYDRATE'; data: Partial<StudioState> }
  | { type: 'RESET_STUDIO' }
  | { type: 'UNDO' }
  | { type: 'REDO' }
  | { type: 'APPEND_LOG'; tag: string; message: string; level?: LogEntry['level'] };

const NON_HISTORY_ACTIONS = new Set<StudioAction['type']>([
  'SET_FRAME',
  'SET_PLAYING',
  'SET_TAB',
  'SET_LEFT_TAB',
  'SELECT_LAYER',
  'SET_ZOOM',
  'TOGGLE_GUIDES',
  'SET_EDITORIAL_GRID',
  'SET_FONTS_READY',
  'SET_EXPORTING',
  'APPEND_LOG',
  'SET_LOADED_IMAGE',
  'HYDRATE',
  'UNDO',
  'REDO',
]);

function formatTimestamp(): string {
  return new Date().toTimeString().slice(0, 8);
}

function makeLog(tag: string, message: string, level: LogEntry['level'] = 'info'): LogEntry {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: formatTimestamp(),
    tag,
    message,
    level,
  };
}

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

function mergePresetData(current: StudioState, data: Partial<StudioState>): StudioState {
  return {
    ...current,
    ...data,
    layout: { ...current.layout, ...(data.layout ?? {}) },
    glow: { ...current.glow, ...(data.glow ?? {}) },
    layers: data.layers
      ? {
          order: [...data.layers.order],
          visibility: { ...current.layers.visibility, ...data.layers.visibility },
        }
      : current.layers,
    mosaic: { ...current.mosaic, ...(data.mosaic ?? {}) },
    brandMark: { ...current.brandMark, ...(data.brandMark ?? {}) },
    text: { ...current.text, ...(data.text ?? {}) },
    motion: { ...current.motion, ...(data.motion ?? {}) },
    media: {
      ...current.media,
      ...(data.media ?? {}),
      hasImage: current.media.hasImage,
      fileName: current.media.fileName,
    },
  };
}

function coreReducer(store: StudioContextStore, action: StudioAction): StudioContextStore {
  switch (action.type) {
    case 'SET_TAB':
      return {
        ...store,
        activeTab: action.tab,
        isPlaying: action.tab === 'motion',
        currentFrame: 0,
      };

    case 'SET_LEFT_TAB':
      return { ...store, leftTab: action.tab };

    case 'SELECT_LAYER':
      return { ...store, selectedLayer: action.layer };

    case 'TOGGLE_LAYER_VISIBILITY': {
      const nextVis = !store.state.layers.visibility[action.layer];
      return {
        ...store,
        state: {
          ...store.state,
          layers: {
            ...store.state.layers,
            visibility: {
              ...store.state.layers.visibility,
              [action.layer]: nextVis,
            },
          },
          text:
            action.layer === 'text'
              ? { ...store.state.text, enabled: nextVis }
              : store.state.text,
          glow:
            action.layer === 'glow'
              ? { ...store.state.glow, enabled: nextVis }
              : store.state.glow,
        },
      };
    }

    case 'MOVE_LAYER': {
      const idx = store.state.layers.order.indexOf(action.layer);
      if (idx === -1) return store;
      const targetIdx = action.direction === 'up' ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= store.state.layers.order.length) return store;
      const nextOrder = [...store.state.layers.order];
      const [moved] = nextOrder.splice(idx, 1);
      nextOrder.splice(targetIdx, 0, moved);
      return {
        ...store,
        state: {
          ...store.state,
          layers: {
            ...store.state.layers,
            order: nextOrder,
          },
        },
      };
    }

    case 'UPDATE_GLOW': {
      const nextGlow: GlowConfig = {
        ...store.state.glow,
        ...action.patch,
        intensity: Math.round(clamp(action.patch.intensity ?? store.state.glow.intensity, 0, 100)),
        size: Math.round(clamp(action.patch.size ?? store.state.glow.size, 25, 130)),
        offsetX: Math.round(clamp(action.patch.offsetX ?? store.state.glow.offsetX, -100, 100)),
        offsetY: Math.round(clamp(action.patch.offsetY ?? store.state.glow.offsetY, -100, 100)),
      };
      return {
        ...store,
        state: {
          ...store.state,
          glow: nextGlow,
          mosaic: {
            ...store.state.mosaic,
            glowIntensity: nextGlow.intensity,
          },
          layers:
            typeof action.patch.enabled === 'boolean'
              ? {
                  ...store.state.layers,
                  visibility: {
                    ...store.state.layers.visibility,
                    glow: action.patch.enabled,
                  },
                }
              : store.state.layers,
        },
      };
    }

    case 'RESET_GLOW_POSITION':
      return {
        ...store,
        state: {
          ...store.state,
          glow: {
            ...store.state.glow,
            offsetX: 0,
            offsetY: 0,
            size: 58,
            followResource: true,
          },
        },
      };

    case 'SET_PLAYING':
      return { ...store, isPlaying: action.playing };

    case 'SET_FRAME':
      return { ...store, currentFrame: Math.max(0, action.frame) };

    case 'SET_PRESET': {
      const defaultPos = getTemplateDefaultMarkPosition(
        store.state.layout.templateId,
        action.presetId
      );
      return {
        ...store,
        zoom: 'fit',
        state: {
          ...store.state,
          presetId: action.presetId,
          brandMark: {
            ...store.state.brandMark,
            position: defaultPos,
          },
        },
      };
    }

    case 'SET_TEMPLATE': {
      const defaultPos = getTemplateDefaultMarkPosition(
        action.templateId,
        store.state.presetId
      );
      return {
        ...store,
        selectedLayer: 'canvas',
        state: {
          ...store.state,
          layout: {
            ...DEFAULT_LAYOUT,
            templateId: action.templateId,
            textSize: store.state.layout.textSize,
          },
          brandMark: {
            ...store.state.brandMark,
            position: defaultPos,
          },
        },
      };
    }

    case 'UPDATE_LAYOUT': {
      const rawTextWidth =
        action.patch.textWidthPct !== undefined
          ? action.patch.textWidthPct
          : store.state.layout.textWidthPct;
      const nextTextWidth =
        rawTextWidth === null ? null : Math.round(clamp(rawTextWidth, 35, 100));
      return {
        ...store,
        state: {
          ...store.state,
          layout: {
            ...store.state.layout,
            ...action.patch,
            resourceScale: Number(
              clamp(action.patch.resourceScale ?? store.state.layout.resourceScale, 0.3, 2.5).toFixed(2)
            ),
            resourceOffsetX: Math.round(
              clamp(action.patch.resourceOffsetX ?? store.state.layout.resourceOffsetX, -100, 100)
            ),
            resourceOffsetY: Math.round(
              clamp(action.patch.resourceOffsetY ?? store.state.layout.resourceOffsetY, -100, 100)
            ),
            textWidthPct: nextTextWidth,
            textOffsetX: Math.round(
              clamp(action.patch.textOffsetX ?? store.state.layout.textOffsetX, -50, 50)
            ),
            textOffsetY: Math.round(
              clamp(action.patch.textOffsetY ?? store.state.layout.textOffsetY, -50, 50)
            ),
          },
        },
      };
    }

    case 'RESET_RESOURCE_POSITION':
      return {
        ...store,
        state: {
          ...store.state,
          layout: {
            ...store.state.layout,
            resourceScale: 1.0,
            resourceOffsetX: 0,
            resourceOffsetY: 0,
          },
        },
      };

    case 'RESET_TEXT_POSITION':
      return {
        ...store,
        state: {
          ...store.state,
          layout: {
            ...store.state.layout,
            textOffsetX: 0,
            textOffsetY: 0,
          },
        },
      };

    case 'SET_MODE': {
      const safeAccent = getDefaultAccentForMode(action.mode);
      return {
        ...store,
        state: {
          ...store.state,
          mode: action.mode,
          accent: safeAccent,
        },
      };
    }

    case 'SET_ACCENT':
      return {
        ...store,
        state: { ...store.state, accent: action.accent },
      };

    case 'UPDATE_MOSAIC':
      return {
        ...store,
        state: {
          ...store.state,
          mosaic: {
            ...store.state.mosaic,
            ...action.patch,
            density: clamp(action.patch.density ?? store.state.mosaic.density, 0, 100),
            columnGap: Math.round(
              clamp(action.patch.columnGap ?? store.state.mosaic.columnGap, 0, 100)
            ),
            fading: clamp(action.patch.fading ?? store.state.mosaic.fading, 0, 100),
            glowIntensity: clamp(action.patch.glowIntensity ?? store.state.mosaic.glowIntensity, 0, 100),
            silverSparkle: clamp(action.patch.silverSparkle ?? store.state.mosaic.silverSparkle, 0, 50),
          },
        },
      };

    case 'RANDOMIZE_SEED': {
      const nextSeed = Math.floor(1000 + Math.random() * 98999);
      return {
        ...store,
        state: {
          ...store.state,
          mosaic: { ...store.state.mosaic, seed: nextSeed },
        },
      };
    }

    case 'UPDATE_BRAND_MARK':
      return {
        ...store,
        state: {
          ...store.state,
          brandMark: {
            ...store.state.brandMark,
            ...action.patch,
            scale: clamp(action.patch.scale ?? store.state.brandMark.scale, 1.0, 2.2),
          },
        },
      };

    case 'UPDATE_TEXT': {
      const next = { ...store.state.text, ...action.patch };
      return {
        ...store,
        state: {
          ...store.state,
          text: {
            ...next,
            preTitle: next.preTitle.toUpperCase().slice(0, TEXT_LIMITS.preTitle),
            headline: next.headline.slice(0, TEXT_LIMITS.headline),
            lead: next.lead.slice(0, TEXT_LIMITS.lead),
            statusChip: next.statusChip.slice(0, TEXT_LIMITS.statusChip),
            metricValue: next.metricValue.slice(0, TEXT_LIMITS.metricValue),
            metricLabel: next.metricLabel.toUpperCase().slice(0, TEXT_LIMITS.metricLabel),
          },
          layers:
            typeof action.patch.enabled === 'boolean'
              ? {
                  ...store.state.layers,
                  visibility: {
                    ...store.state.layers.visibility,
                    text: action.patch.enabled,
                  },
                }
              : store.state.layers,
        },
      };
    }

    case 'UPDATE_MEDIA':
      return {
        ...store,
        state: {
          ...store.state,
          media: { ...store.state.media, ...action.patch },
        },
      };

    case 'UPDATE_MOTION':
      return {
        ...store,
        state: {
          ...store.state,
          motion: {
            ...store.state.motion,
            ...action.patch,
            durationSec: Number(
              clamp(action.patch.durationSec ?? store.state.motion.durationSec, 1.0, 60.0).toFixed(1)
            ),
            effectCycleSec: Number(
              clamp(
                action.patch.effectCycleSec ?? store.state.motion.effectCycleSec,
                1.0,
                15.0
              ).toFixed(1)
            ),
            textRevealSec: Number(
              clamp(action.patch.textRevealSec ?? store.state.motion.textRevealSec, 0.4, 6.0).toFixed(1)
            ),
            sweepSpeed: clamp(action.patch.sweepSpeed ?? store.state.motion.sweepSpeed, 0.5, 2.5),
            glowIntensity: clamp(action.patch.glowIntensity ?? store.state.motion.glowIntensity, 0, 100),
            silverSparkle: clamp(action.patch.silverSparkle ?? store.state.motion.silverSparkle, 0, 50),
          },
        },
      };

    case 'SET_LOADED_IMAGE':
      return {
        ...store,
        loadedImage: action.image,
        state: {
          ...store.state,
          media: {
            ...store.state.media,
            hasImage: Boolean(action.image),
            fileName: action.fileName,
          },
        },
        logs: [
          makeLog(
            'MEDIA',
            action.image ? `Imagen cargada: ${action.fileName}` : 'Imagen quitada',
            action.image ? 'ok' : 'info'
          ),
          ...store.logs,
        ].slice(0, 25),
      };

    case 'TOGGLE_GUIDES':
      return { ...store, showGuides: !store.showGuides };

    case 'SET_EDITORIAL_GRID':
      return {
        ...store,
        editorialGrid: action.grid,
        showGuides: action.grid !== 'none' ? true : store.showGuides,
      };

    case 'SET_ZOOM':
      return { ...store, zoom: action.zoom };

    case 'SET_FONTS_READY':
      return { ...store, fontsReady: action.ready };

    case 'SET_EXPORTING':
      return { ...store, isExporting: action.exporting };

    case 'LOAD_PRESET_DATA':
      return {
        ...store,
        state: mergePresetData(store.state, action.data),
        logs: [makeLog('JSON', 'Diseño aplicado correctamente', 'ok'), ...store.logs].slice(0, 25),
      };

    case 'HYDRATE':
      return {
        ...store,
        state: mergePresetData(store.state, action.data),
      };

    case 'RESET_STUDIO':
      return {
        ...store,
        loadedImage: null,
        state: DEFAULT_STUDIO_STATE,
        activeTab: 'static',
        selectedLayer: 'canvas',
        isPlaying: false,
        currentFrame: 0,
        zoom: 'fit',
        logs: [makeLog('RESET', 'Diseño restaurado a valores iniciales', 'ok'), ...store.logs].slice(0, 25),
      };

    case 'UNDO': {
      if (store.past.length === 0) return store;
      const previous = store.past[store.past.length - 1];
      const nextPast = store.past.slice(0, -1);
      const restored: StudioState = {
        ...previous,
        media: {
          ...previous.media,
          hasImage: store.state.media.hasImage,
          fileName: store.state.media.fileName,
        },
      };
      return {
        ...store,
        state: restored,
        past: nextPast,
        future: [store.state, ...store.future].slice(0, 60),
        historyKey: '',
        historyAt: 0,
      };
    }

    case 'REDO': {
      if (store.future.length === 0) return store;
      const next = store.future[0];
      const nextFuture = store.future.slice(1);
      const restored: StudioState = {
        ...next,
        media: {
          ...next.media,
          hasImage: store.state.media.hasImage,
          fileName: store.state.media.fileName,
        },
      };
      return {
        ...store,
        state: restored,
        past: [...store.past, store.state].slice(-60),
        future: nextFuture,
        historyKey: '',
        historyAt: 0,
      };
    }

    case 'APPEND_LOG':
      return {
        ...store,
        logs: [makeLog(action.tag, action.message, action.level ?? 'info'), ...store.logs].slice(0, 25),
      };

    default:
      return store;
  }
}

function studioReducer(store: StudioContextStore, action: StudioAction): StudioContextStore {
  const next = coreReducer(store, action);

  if (NON_HISTORY_ACTIONS.has(action.type) || next.state === store.state) {
    return next;
  }

  const patchKeys = Object.keys((action as { patch?: Record<string, unknown> }).patch ?? {}).join(',');
  const key = `${action.type}:${patchKeys}`;
  const now = Date.now();

  if (key === store.historyKey && now - store.historyAt < 600) {
    return {
      ...next,
      historyKey: key,
      historyAt: now,
    };
  }

  return {
    ...next,
    past: [...store.past, store.state].slice(-60),
    future: [],
    historyKey: key,
    historyAt: now,
  };
}

interface StudioContextValue extends StudioContextStore {
  canUndo: boolean;
  canRedo: boolean;
  dispatch: React.Dispatch<StudioAction>;
  logEvent: (tag: string, message: string, level?: LogEntry['level']) => void;
}

const StudioContext = createContext<StudioContextValue | null>(null);

export const StudioProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [store, dispatch] = useReducer(studioReducer, {
    state: DEFAULT_STUDIO_STATE,
    past: [],
    future: [],
    historyKey: '',
    historyAt: 0,
    activeTab: 'static',
    leftTab: 'templates',
    selectedLayer: 'canvas',
    isPlaying: false,
    currentFrame: 0,
    showGuides: true,
    editorialGrid: 'none',
    zoom: 'fit',
    fontsReady: false,
    isExporting: false,
    loadedImage: null,
    logs: [],
  });

  const logEvent = useCallback(
    (tag: string, message: string, level: LogEntry['level'] = 'info') => {
      dispatch({ type: 'APPEND_LOG', tag, message, level });
    },
    []
  );

  const value = useMemo(
    () => ({
      ...store,
      canUndo: store.past.length > 0,
      canRedo: store.future.length > 0,
      dispatch,
      logEvent,
    }),
    [store, logEvent]
  );

  return <StudioContext.Provider value={value}>{children}</StudioContext.Provider>;
};

export function useStudio(): StudioContextValue {
  const ctx = useContext(StudioContext);
  if (!ctx) {
    throw new Error('useStudio debe utilizarse dentro de StudioProvider');
  }
  return ctx;
}
