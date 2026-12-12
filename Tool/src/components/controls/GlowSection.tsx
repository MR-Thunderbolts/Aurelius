import React from 'react';
import { RotateCcw } from 'lucide-react';
import { useStudio } from '@/store/StudioContext';
import type { GlowColorChoice } from '@/types/studio';

const GLOW_COLORS: Array<{ value: GlowColorChoice; label: string }> = [
  { value: 'auto', label: 'Auto' },
  { value: 'bolinus', label: 'Bolinus' },
  { value: 'ostrum', label: 'Ostrum' },
  { value: 'denario', label: 'Denario' },
];

export const GlowSection: React.FC = () => {
  const { state, dispatch } = useStudio();
  const { enabled, intensity, size, offsetX, offsetY, followResource, colorToken } =
    state.glow;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="font-mono text-[11px] text-denario/70">
          Activar resplandor ambiental
        </span>
        <label className="inline-flex cursor-pointer items-center gap-1.5 font-mono text-[11px] text-denario/80">
          <input
            type="checkbox"
            checked={enabled}
            onChange={(e) =>
              dispatch({ type: 'UPDATE_GLOW', patch: { enabled: e.target.checked } })
            }
          />
          <span>{enabled ? 'Activo' : 'Oculto'}</span>
        </label>
      </div>

      <fieldset disabled={!enabled} className="space-y-3 disabled:opacity-40">
        <label className="block space-y-1">
          <div className="flex justify-between font-mono text-[11px]">
            <span className="text-denario/80">Intensidad</span>
            <span className="font-bold text-bolinus">{intensity}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={intensity}
            onChange={(e) =>
              dispatch({
                type: 'UPDATE_GLOW',
                patch: { intensity: Number(e.target.value) },
              })
            }
            className="w-full"
          />
        </label>

        <label className="block space-y-1">
          <div className="flex justify-between font-mono text-[11px]">
            <span className="text-denario/80">Radio / Tamaño</span>
            <span className="font-bold text-bolinus">{size}%</span>
          </div>
          <input
            type="range"
            min={25}
            max={130}
            value={size}
            onChange={(e) =>
              dispatch({
                type: 'UPDATE_GLOW',
                patch: { size: Number(e.target.value) },
              })
            }
            className="w-full"
          />
        </label>

        <div className="space-y-1">
          <span className="block font-mono text-[11px] text-denario/70">
            Color del resplandor
          </span>
          <div className="grid grid-cols-4 gap-1">
            {GLOW_COLORS.map((opt) => {
              const active = colorToken === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() =>
                    dispatch({
                      type: 'UPDATE_GLOW',
                      patch: { colorToken: opt.value },
                    })
                  }
                  className={`rounded border py-1 font-mono text-[11px] transition-colors ${
                    active
                      ? 'border-bolinus bg-ostrum font-bold text-denario'
                      : 'border-bolinus/20 bg-atrum text-denario/70 hover:text-denario'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center justify-between pt-1">
          <span className="font-mono text-[11px] text-denario/70">
            Seguir al recurso gráfico
          </span>
          <label className="inline-flex cursor-pointer items-center gap-1.5 font-mono text-[11px] text-denario/80">
            <input
              type="checkbox"
              checked={followResource}
              onChange={(e) =>
                dispatch({
                  type: 'UPDATE_GLOW',
                  patch: { followResource: e.target.checked },
                })
              }
            />
            <span>{followResource ? 'Vinculado' : 'Manual'}</span>
          </label>
        </div>

        {!followResource && (
          <div className="space-y-2 rounded border border-bolinus/20 bg-atrum p-2.5">
            <div className="grid grid-cols-2 gap-2">
              <label className="block space-y-1">
                <div className="flex justify-between font-mono text-[11px]">
                  <span className="text-denario/80">Posición X</span>
                  <span className="text-bolinus">{offsetX}%</span>
                </div>
                <input
                  type="range"
                  min={-100}
                  max={100}
                  value={offsetX}
                  onChange={(e) =>
                    dispatch({
                      type: 'UPDATE_GLOW',
                      patch: { offsetX: Number(e.target.value) },
                    })
                  }
                  className="w-full"
                />
              </label>
              <label className="block space-y-1">
                <div className="flex justify-between font-mono text-[11px]">
                  <span className="text-denario/80">Posición Y</span>
                  <span className="text-bolinus">{offsetY}%</span>
                </div>
                <input
                  type="range"
                  min={-100}
                  max={100}
                  value={offsetY}
                  onChange={(e) =>
                    dispatch({
                      type: 'UPDATE_GLOW',
                      patch: { offsetY: Number(e.target.value) },
                    })
                  }
                  className="w-full"
                />
              </label>
            </div>
            <button
              type="button"
              onClick={() => dispatch({ type: 'RESET_GLOW_POSITION' })}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded border border-bolinus/20 bg-atrum px-2 py-1 font-mono text-[11px] text-denario/80 hover:border-bolinus hover:text-denario"
            >
              <RotateCcw className="h-3 w-3" />
              Centrar y vincular
            </button>
          </div>
        )}
      </fieldset>
    </div>
  );
};

