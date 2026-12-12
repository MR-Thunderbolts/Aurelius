import React from 'react';
import { Dices } from 'lucide-react';
import { RESOURCE_LIST } from '@/lib/resourceLoader';
import { useStudio } from '@/store/StudioContext';
import type { FadeDirection } from '@/types/studio';

const FADE_OPTIONS: Array<{ value: FadeDirection; label: string }> = [
  { value: 'left', label: 'Izquierda' },
  { value: 'right', label: 'Derecha' },
  { value: 'bottom', label: 'Inferior' },
  { value: 'radial', label: 'Radial' },
];

export const MosaicSection: React.FC = () => {
  const { state, dispatch } = useStudio();
  const {
    resource,
    density,
    columns,
    columnGap,
    silverSparkle,
    fading,
    fadeDirection,
    seed,
  } = state.mosaic;

  return (
    <div className="space-y-3">
      {/* Graphic Resource Selector */}
      <div className="space-y-1.5">
        <span className="block font-mono text-[11px] text-denario/70">
          Recurso gráfico
        </span>
        <div className="grid grid-cols-2 gap-1.5">
          {RESOURCE_LIST.map((item) => {
            const active = resource === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                onClick={() =>
                  dispatch({ type: 'UPDATE_MOSAIC', patch: { resource: item.id } })
                }
                className={`flex flex-col items-start rounded border px-2.5 py-2 text-left transition-colors ${
                  active
                    ? 'border-bolinus bg-ostrum text-denario'
                    : 'border-bolinus/20 bg-atrum text-denario/80 hover:border-bolinus/40'
                }`}
              >
                <span className="font-sans text-xs font-bold leading-tight">{item.label}</span>
                <span className="font-mono text-[11px] text-denario/60">{item.subtitle}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Roman Columns Count + Spacing */}
      {resource === 'roman-column' && (
        <div className="space-y-2.5">
          <div className="space-y-1.5">
            <div className="flex justify-between font-mono text-[11px]">
              <span className="text-denario/80">Número de columnas</span>
              <span className="font-bold text-bolinus">{columns}</span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {([1, 2, 3] as const).map((colCount) => {
                const active = columns === colCount;
                return (
                  <button
                    key={colCount}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      dispatch({ type: 'UPDATE_MOSAIC', patch: { columns: colCount } })
                    }
                    className={`rounded border py-1 font-mono text-xs transition-colors ${
                      active
                        ? 'border-bolinus bg-ostrum font-bold text-denario'
                        : 'border-bolinus/20 bg-atrum text-denario/60 hover:text-denario'
                    }`}
                  >
                    {colCount} {colCount === 1 ? 'columna' : 'columnas'}
                  </button>
                );
              })}
            </div>
          </div>

          {columns > 1 && (
            <label className="block space-y-1">
              <div className="flex justify-between font-mono text-[11px]">
                <span className="text-denario/80">Separación entre columnas</span>
                <span className="font-bold text-bolinus">{columnGap}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={columnGap}
                onChange={(e) =>
                  dispatch({
                    type: 'UPDATE_MOSAIC',
                    patch: { columnGap: Number(e.target.value) },
                  })
                }
                className="w-full"
              />
            </label>
          )}
        </div>
      )}

      {/* Detail & Silver Sparkles */}
      <div className="grid grid-cols-2 gap-2">
        <label className="block space-y-1">
          <div className="flex justify-between font-mono text-[11px]">
            <span className="text-denario/80">Detalle</span>
            <span className="font-bold text-bolinus">{density}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={density}
            onChange={(e) =>
              dispatch({ type: 'UPDATE_MOSAIC', patch: { density: Number(e.target.value) } })
            }
            className="w-full"
          />
        </label>
        <label className="block space-y-1">
          <div className="flex justify-between font-mono text-[11px]">
            <span className="text-denario/80">Destellos plateados</span>
            <span className="font-bold text-denario">{silverSparkle}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={50}
            value={silverSparkle}
            onChange={(e) =>
              dispatch({
                type: 'UPDATE_MOSAIC',
                patch: { silverSparkle: Number(e.target.value) },
              })
            }
            className="w-full"
          />
        </label>
      </div>

      {/* Fading */}
      <label className="block space-y-1">
        <div className="flex justify-between font-mono text-[11px]">
          <span className="text-denario/80">Desvanecido</span>
          <span className="font-bold text-bolinus">{fading}%</span>
        </div>
        <input
          type="range"
          min={0}
          max={100}
          value={fading}
          onChange={(e) =>
            dispatch({ type: 'UPDATE_MOSAIC', patch: { fading: Number(e.target.value) } })
          }
          className="w-full"
        />
      </label>

      {/* Fade Direction */}
      <div className="space-y-1">
        <span className="block font-mono text-[11px] text-denario/70">
          Dirección del desvanecido
        </span>
        <div className="grid grid-cols-4 gap-1">
          {FADE_OPTIONS.map((opt) => {
            const active = fadeDirection === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                aria-pressed={active}
                onClick={() =>
                  dispatch({ type: 'UPDATE_MOSAIC', patch: { fadeDirection: opt.value } })
                }
                className={`rounded border px-1.5 py-1 font-mono text-[11px] transition-colors ${
                  active
                    ? 'border-bolinus bg-ostrum font-bold text-denario'
                    : 'border-bolinus/20 bg-atrum text-denario/60 hover:text-denario'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Pattern # + Vary pattern */}
      <div className="flex items-end gap-2 pt-1">
        <label className="flex-1 space-y-1">
          <span className="block font-mono text-[11px] text-denario/70">Patrón #</span>
          <input
            type="number"
            min={1}
            max={999999}
            value={seed}
            onChange={(e) => {
              const val = Number(e.target.value);
              if (Number.isFinite(val) && val > 0) {
                dispatch({ type: 'UPDATE_MOSAIC', patch: { seed: Math.round(val) } });
              }
            }}
            className="w-full rounded border border-bolinus/20 bg-atrum px-2.5 py-1.5 font-mono text-xs text-denario focus:border-bolinus focus:outline-none"
          />
        </label>
        <button
          type="button"
          onClick={() => dispatch({ type: 'RANDOMIZE_SEED' })}
          className="inline-flex items-center gap-1.5 rounded border border-bolinus/40 bg-ostrum px-3 py-1.5 font-mono text-xs font-bold text-denario transition-colors hover:border-bolinus hover:bg-ostrum/80"
        >
          <Dices className="h-3.5 w-3.5 text-aureo" />
          Variar patrón
        </button>
      </div>
    </div>
  );
};
