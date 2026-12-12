import React from 'react';
import {
  ArrowDown,
  ArrowUp,
  Award,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Landmark,
  Layers,
  Lock,
  Sparkles,
  Type,
} from 'lucide-react';
import { CURATED_PALETTES } from '@/lib/brandTokens';
import { GRAPHIC_RESOURCES } from '@/lib/resourceLoader';
import { useStudio } from '@/store/StudioContext';
import type { MovableLayerId } from '@/types/studio';

export const LayersView: React.FC = () => {
  const { state, selectedLayer, dispatch } = useStudio();
  const { order, visibility } = state.layers;
  const palette = CURATED_PALETTES[state.mode];

  const getLayerMeta = (
    id: MovableLayerId
  ): { title: string; subtitle: string; icon: React.ReactNode } => {
    switch (id) {
      case 'brandMark':
        return {
          title: 'Marca',
          subtitle:
            state.brandMark.variant === 'none'
              ? 'Sin logotipo'
              : state.brandMark.variant === 'wordmark'
              ? 'Wordmark oficial'
              : 'Isotipo oficial',
          icon: <Award className="h-4 w-4 text-bolinus" />,
        };
      case 'text':
        return {
          title: 'Texto',
          subtitle: state.text.headline.trim() || 'Sin titular',
          icon: <Type className="h-4 w-4 text-denario" />,
        };
      case 'media':
        return {
          title: 'Imagen',
          subtitle: state.media.hasImage ? state.media.fileName : 'Sin foto cargada',
          icon: <ImageIcon className="h-4 w-4 text-bolinus" />,
        };
      case 'resource':
        return {
          title: 'Recurso gráfico',
          subtitle: `${GRAPHIC_RESOURCES[state.mosaic.resource].label} · ${state.mosaic.density}%`,
          icon: <Landmark className="h-4 w-4 text-bolinus" />,
        };
      case 'glow':
        return {
          title: 'Resplandor',
          subtitle: state.glow.enabled
            ? `${state.glow.intensity}% · ${state.glow.followResource ? 'Sigue recurso' : 'Manual'}`
            : 'Desactivado',
          icon: <Sparkles className="h-4 w-4 text-denario" />,
        };
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <p className="font-mono text-[11px] leading-snug text-denario/70">
          Arriba se superpone a abajo.
        </p>
        <button
          type="button"
          aria-pressed={selectedLayer === 'canvas'}
          onClick={() => dispatch({ type: 'SELECT_LAYER', layer: 'canvas' })}
          className={`shrink-0 rounded border px-2 py-0.5 font-mono text-[11px] transition-colors ${
            selectedLayer === 'canvas'
              ? 'border-bolinus bg-ostrum font-bold text-denario'
              : 'border-bolinus/20 bg-atrum text-denario/70 hover:text-denario'
          }`}
        >
          Plantilla
        </button>
      </div>

      <div className="space-y-1.5">
        {order.map((layerId, idx) => {
          const meta = getLayerMeta(layerId);
          const visible = visibility[layerId];
          const selected = selectedLayer === layerId;
          const isFirst = idx === 0;
          const isLast = idx === order.length - 1;

          return (
            <div
              key={layerId}
              className={`flex items-center gap-2 rounded border p-2 transition-colors ${
                selected
                  ? 'border-bolinus bg-ostrum/60'
                  : 'border-bolinus/20 bg-atrum hover:border-bolinus/40'
              } ${!visible ? 'opacity-55' : ''}`}
            >
              <button
                type="button"
                aria-pressed={selected}
                onClick={() => dispatch({ type: 'SELECT_LAYER', layer: layerId })}
                className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded border border-bolinus/20 bg-atrum">
                  {meta.icon}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-sans text-xs font-bold text-denario">
                    {meta.title}
                  </span>
                  <span className="block truncate font-mono text-[11px] text-denario/60">
                    {meta.subtitle}
                  </span>
                </span>
              </button>

              <div className="flex shrink-0 items-center gap-0.5">
                <button
                  type="button"
                  disabled={isFirst}
                  title="Subir capa"
                  aria-label={`Subir ${meta.title}`}
                  onClick={() =>
                    dispatch({ type: 'MOVE_LAYER', layer: layerId, direction: 'up' })
                  }
                  className="rounded p-1 text-denario/70 hover:bg-ostrum hover:text-denario disabled:cursor-not-allowed disabled:opacity-25"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={isLast}
                  title="Bajar capa"
                  aria-label={`Bajar ${meta.title}`}
                  onClick={() =>
                    dispatch({ type: 'MOVE_LAYER', layer: layerId, direction: 'down' })
                  }
                  className="rounded p-1 text-denario/70 hover:bg-ostrum hover:text-denario disabled:cursor-not-allowed disabled:opacity-25"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  aria-pressed={visible}
                  title={visible ? 'Ocultar capa' : 'Mostrar capa'}
                  aria-label={visible ? `Ocultar ${meta.title}` : `Mostrar ${meta.title}`}
                  onClick={() =>
                    dispatch({ type: 'TOGGLE_LAYER_VISIBILITY', layer: layerId })
                  }
                  className={`rounded p-1 transition-colors ${
                    visible
                      ? 'text-bolinus hover:bg-ostrum'
                      : 'text-denario/40 hover:bg-ostrum hover:text-denario'
                  }`}
                >
                  {visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                </button>
              </div>
            </div>
          );
        })}

        {/* Pinned canonical Background Layer */}
        <button
          type="button"
          aria-pressed={selectedLayer === 'background'}
          onClick={() => dispatch({ type: 'SELECT_LAYER', layer: 'background' })}
          className={`flex w-full items-center gap-2.5 rounded border p-2 text-left transition-colors ${
            selectedLayer === 'background'
              ? 'border-bolinus bg-ostrum/60'
              : 'border-bolinus/20 bg-atrum hover:border-bolinus/40'
          }`}
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded border border-bolinus/20 bg-atrum">
            <Layers className="h-4 w-4 text-denario/70" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-1.5 font-sans text-xs font-bold text-denario">
              Fondo
              <span className="rounded border border-bolinus/30 px-1.5 py-0.5 font-mono text-[11px] text-denario/70">
                Base
              </span>
            </span>
            <span className="block truncate font-mono text-[11px] text-denario/60">
              {palette.label}
            </span>
          </span>
          <span title="Capa base fija" className="p-1 text-denario/50">
            <Lock className="h-3.5 w-3.5" />
          </span>
        </button>
      </div>
    </div>
  );
};

