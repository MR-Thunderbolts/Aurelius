import React from 'react';
import { FlipHorizontal2, RotateCcw } from 'lucide-react';
import { useStudio } from '@/store/StudioContext';
import type { TextAnchor, TextSize } from '@/types/studio';

const ANCHORS: Array<{ value: TextAnchor; label: string }> = [
  { value: 'auto', label: 'Auto' },
  { value: 'top', label: 'Arriba' },
  { value: 'center', label: 'Centro' },
  { value: 'bottom', label: 'Abajo' },
];

const TEXT_SIZES: readonly TextSize[] = ['S', 'M', 'L'] as const;

interface LayoutSectionProps {
  mode?: 'all' | 'resource' | 'text';
}

export const LayoutSection: React.FC<LayoutSectionProps> = ({ mode = 'all' }) => {
  const { state, dispatch } = useStudio();
  const {
    resourceScale,
    resourceOffsetX,
    resourceOffsetY,
    resourceFlip,
    textAnchor,
    textSize,
    textWidthPct,
    textOffsetX,
    textOffsetY,
  } = state.layout;

  const showResource = mode === 'all' || mode === 'resource';
  const showText = mode === 'all' || mode === 'text';

  return (
    <div className="space-y-3">
      {showResource && (
        <>
          {/* Resource Scale */}
          <label className="block space-y-1">
            <div className="flex justify-between font-mono text-[11px]">
              <span className="text-denario/80">Tamaño del recurso</span>
              <span className="font-bold text-bolinus">{Math.round(resourceScale * 100)}%</span>
            </div>
            <input
              type="range"
              min={0.3}
              max={2.5}
              step={0.05}
              value={resourceScale}
              onChange={(e) =>
                dispatch({
                  type: 'UPDATE_LAYOUT',
                  patch: { resourceScale: Number(e.target.value) },
                })
              }
              className="w-full"
            />
          </label>

          {/* Resource Position X / Y */}
          <div className="grid grid-cols-2 gap-2">
            <label className="block space-y-1">
              <div className="flex justify-between font-mono text-[11px]">
                <span className="text-denario/80">Posición X</span>
                <span className="text-bolinus">{resourceOffsetX}%</span>
              </div>
              <input
                type="range"
                min={-100}
                max={100}
                value={resourceOffsetX}
                onChange={(e) =>
                  dispatch({
                    type: 'UPDATE_LAYOUT',
                    patch: { resourceOffsetX: Number(e.target.value) },
                  })
                }
                className="w-full"
              />
            </label>
            <label className="block space-y-1">
              <div className="flex justify-between font-mono text-[11px]">
                <span className="text-denario/80">Posición Y</span>
                <span className="text-bolinus">{resourceOffsetY}%</span>
              </div>
              <input
                type="range"
                min={-100}
                max={100}
                value={resourceOffsetY}
                onChange={(e) =>
                  dispatch({
                    type: 'UPDATE_LAYOUT',
                    patch: { resourceOffsetY: Number(e.target.value) },
                  })
                }
                className="w-full"
              />
            </label>
          </div>

          {/* Flip + Center */}
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              aria-pressed={resourceFlip}
              onClick={() =>
                dispatch({
                  type: 'UPDATE_LAYOUT',
                  patch: { resourceFlip: !resourceFlip },
                })
              }
              className={`inline-flex items-center justify-center gap-1.5 rounded border px-2 py-1.5 font-mono text-[11px] transition-colors ${
                resourceFlip
                  ? 'border-bolinus bg-ostrum font-bold text-denario'
                  : 'border-bolinus/20 bg-atrum text-denario/80 hover:border-bolinus/40'
              }`}
            >
              <FlipHorizontal2 className="h-3.5 w-3.5" />
              Voltear recurso
            </button>

            <button
              type="button"
              onClick={() => dispatch({ type: 'RESET_RESOURCE_POSITION' })}
              className="inline-flex items-center justify-center gap-1.5 rounded border border-bolinus/20 bg-atrum px-2 py-1.5 font-mono text-[11px] text-denario/80 transition-colors hover:border-bolinus hover:text-denario"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Centrar
            </button>
          </div>

          <p className="font-mono text-[11px] leading-snug text-denario/60">
            También puedes arrastrar el recurso directamente en el lienzo.
          </p>
        </>
      )}

      {showText && (
        <>
          {/* Text vertical anchor */}
          <div className="space-y-1">
            <span className="block font-mono text-[11px] text-denario/70">
              Posición vertical del texto
            </span>
            <div className="grid grid-cols-4 gap-1">
              {ANCHORS.map((item) => {
                const active = textAnchor === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      dispatch({
                        type: 'UPDATE_LAYOUT',
                        patch: { textAnchor: item.value },
                      })
                    }
                    className={`rounded border py-1 font-mono text-[11px] transition-colors ${
                      active
                        ? 'border-bolinus bg-ostrum font-bold text-denario'
                        : 'border-bolinus/20 bg-atrum text-denario/70 hover:text-denario'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Text scale S / M / L */}
          <div className="space-y-1">
            <span className="block font-mono text-[11px] text-denario/70">
              Tamaño del texto
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              {TEXT_SIZES.map((sz) => {
                const active = textSize === sz;
                return (
                  <button
                    key={sz}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      dispatch({ type: 'UPDATE_LAYOUT', patch: { textSize: sz } })
                    }
                    className={`rounded border py-1 font-mono text-[11px] transition-colors ${
                      active
                        ? 'border-bolinus bg-ostrum font-bold text-denario'
                        : 'border-bolinus/20 bg-atrum text-denario/70 hover:text-denario'
                    }`}
                  >
                    {sz}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Text column width (%) for editorial grid alignment */}
          <div className="space-y-1">
            <div className="flex items-center justify-between font-mono text-[11px]">
              <span className="text-denario/80">Ancho de caja de texto</span>
              <div className="flex items-center gap-2">
                <span className="font-bold text-bolinus">
                  {textWidthPct === null ? 'Auto' : `${textWidthPct}%`}
                </span>
                {textWidthPct !== null && (
                  <button
                    type="button"
                    onClick={() =>
                      dispatch({
                        type: 'UPDATE_LAYOUT',
                        patch: { textWidthPct: null },
                      })
                    }
                    className="rounded border border-bolinus/30 px-1.5 py-0.5 font-mono text-[11px] text-denario/80 hover:border-bolinus hover:text-denario"
                  >
                    Auto
                  </button>
                )}
              </div>
            </div>
            <input
              type="range"
              min={35}
              max={100}
              value={textWidthPct ?? 60}
              onChange={(e) =>
                dispatch({
                  type: 'UPDATE_LAYOUT',
                  patch: { textWidthPct: Number(e.target.value) },
                })
              }
              className="w-full"
            />
          </div>

          {/* Text Position X / Y */}
          <div className="grid grid-cols-2 gap-2">
            <label className="block space-y-1">
              <div className="flex justify-between font-mono text-[11px]">
                <span className="text-denario/80">Posición X</span>
                <span className="font-bold text-bolinus">{textOffsetX}%</span>
              </div>
              <input
                type="range"
                min={-50}
                max={50}
                value={textOffsetX}
                onChange={(e) =>
                  dispatch({
                    type: 'UPDATE_LAYOUT',
                    patch: { textOffsetX: Number(e.target.value) },
                  })
                }
                className="w-full"
              />
            </label>
            <label className="block space-y-1">
              <div className="flex justify-between font-mono text-[11px]">
                <span className="text-denario/80">Posición Y</span>
                <span className="font-bold text-bolinus">{textOffsetY}%</span>
              </div>
              <input
                type="range"
                min={-50}
                max={50}
                value={textOffsetY}
                onChange={(e) =>
                  dispatch({
                    type: 'UPDATE_LAYOUT',
                    patch: { textOffsetY: Number(e.target.value) },
                  })
                }
                className="w-full"
              />
            </label>
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={() => dispatch({ type: 'RESET_TEXT_POSITION' })}
              className="inline-flex items-center gap-1.5 rounded border border-bolinus/30 px-2.5 py-1.5 font-mono text-[11px] text-denario/80 transition-colors hover:border-bolinus hover:text-denario"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Centrar texto
            </button>
          </div>
          <p className="font-mono text-[11px] text-denario/60">
            También puedes arrastrar el texto directamente en el lienzo.
          </p>
        </>
      )}
    </div>
  );
};
