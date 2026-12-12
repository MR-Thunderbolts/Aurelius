import React from 'react';
import { ShieldCheck } from 'lucide-react';
import { BRAND_MARK_SPECS } from '@/lib/brandAssets';
import { useStudio } from '@/store/StudioContext';
import type { BrandMarkPosition, BrandMarkVariant } from '@/types/studio';

const VARIANTS: Array<{ value: BrandMarkVariant; label: string; asset: string }> = [
  { value: 'wordmark', label: 'Wordmark', asset: 'Vector.svg' },
  { value: 'isotipo-solid', label: 'Isotipo Sólido', asset: 'Ellipse 35.svg' },
  { value: 'isotipo-mosaic', label: 'Isotipo Mosaico', asset: 'Vector-1.svg' },
  { value: 'none', label: 'Sin marca', asset: '—' },
];

const POSITIONS: Array<{ value: BrandMarkPosition; label: string }> = [
  { value: 'top-left', label: 'Arriba izq.' },
  { value: 'top-right', label: 'Arriba der.' },
  { value: 'center', label: 'Centro' },
  { value: 'bottom-right', label: 'Abajo der.' },
];

export const BrandMarkSection: React.FC = () => {
  const { state, dispatch } = useStudio();
  const { variant, position, scale } = state.brandMark;
  const activeSpec = variant !== 'none' ? BRAND_MARK_SPECS[variant] : null;

  return (
    <div className="space-y-3">
      {/* Single-choice brand variant */}
      <div className="grid grid-cols-2 gap-1.5">
        {VARIANTS.map((item) => {
          const active = variant === item.value;
          return (
            <button
              key={item.value}
              type="button"
              aria-pressed={active}
              onClick={() =>
                dispatch({ type: 'UPDATE_BRAND_MARK', patch: { variant: item.value } })
              }
              className={`flex flex-col items-start rounded border px-2.5 py-2 text-left transition-colors ${
                active
                  ? 'border-bolinus bg-ostrum text-denario'
                  : 'border-bolinus/20 bg-atrum text-denario/80 hover:border-bolinus/40'
              }`}
            >
              <span className="font-sans text-xs font-bold">{item.label}</span>
              <span className="font-mono text-[11px] text-denario/60">{item.asset}</span>
            </button>
          );
        })}
      </div>

      {variant !== 'none' && (
        <>
          <div className="space-y-1">
            <span className="block font-mono text-[11px] text-denario/70">Posición segura</span>
            <div className="grid grid-cols-2 gap-1.5">
              {POSITIONS.map((pos) => {
                const active = position === pos.value;
                return (
                  <button
                    key={pos.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      dispatch({ type: 'UPDATE_BRAND_MARK', patch: { position: pos.value } })
                    }
                    className={`rounded border px-2 py-1 font-mono text-[11px] transition-colors ${
                      active
                        ? 'border-bolinus bg-ostrum font-bold text-denario'
                        : 'border-bolinus/20 bg-atrum text-denario/60 hover:text-denario'
                    }`}
                  >
                    {pos.label}
                  </button>
                );
              })}
            </div>
          </div>

          <label className="block space-y-1">
            <div className="flex justify-between font-mono text-[11px]">
              <span className="text-denario/80">Escala proporcional</span>
              <span className="font-bold text-bolinus">{scale.toFixed(2)}×</span>
            </div>
            <input
              type="range"
              min={1.0}
              max={2.2}
              step={0.05}
              value={scale}
              onChange={(e) =>
                dispatch({
                  type: 'UPDATE_BRAND_MARK',
                  patch: { scale: Number(e.target.value) },
                })
              }
              className="w-full"
            />
          </label>
        </>
      )}

      {activeSpec && (
        <div className="flex items-start gap-2 rounded border border-bolinus/20 bg-ostrum/40 p-2 font-mono text-[11px] text-denario/80">
          <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-bolinus" />
          <div>
            <div>{activeSpec.safeAreaRule}</div>
            {activeSpec.variant === 'wordmark' && (
              <div className="text-denario/60">Ancho mínimo digital: ≥150px</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
