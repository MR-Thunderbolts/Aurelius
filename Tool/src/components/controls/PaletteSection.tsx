import React from 'react';
import { CheckCircle2, Moon, Sun } from 'lucide-react';
import {
  BRAND_COLORS,
  CURATED_PALETTES,
  getAuthorizedAccents,
  TONAL_OPACITIES,
} from '@/lib/brandTokens';
import { evaluateAccentContrast } from '@/lib/contrast';
import { withViewTransition } from '@/lib/viewTransition';
import { useStudio } from '@/store/StudioContext';

export const PaletteSection: React.FC = () => {
  const { state, dispatch } = useStudio();
  const activePalette = CURATED_PALETTES[state.mode];
  const authorizedAccents = getAuthorizedAccents(state.mode);
  const contrast = evaluateAccentContrast(state.mode, state.accent);

  return (
    <div className="space-y-3">
      {/* Curated 2-Palette Selector (only valid AA/AAA combos allowed) */}
      <div className="grid grid-cols-2 gap-1.5">
        {(['dark', 'light'] as const).map((modeKey) => {
          const pal = CURATED_PALETTES[modeKey];
          const active = state.mode === modeKey;
          return (
            <button
              key={modeKey}
              type="button"
              aria-pressed={active}
              onClick={() =>
                withViewTransition(() =>
                  dispatch({ type: 'SET_MODE', mode: modeKey })
                )
              }
              className={`flex flex-col items-start gap-1.5 rounded border p-2 text-left transition-colors ${
                active
                  ? 'border-bolinus bg-ostrum/60 text-denario'
                  : 'border-bolinus/20 bg-atrum text-denario/70 hover:border-bolinus/40 hover:text-denario'
              }`}
            >
              <span className="inline-flex items-center gap-1 font-mono text-[11px] font-bold">
                {modeKey === 'dark' ? (
                  <Moon className="h-3 w-3 text-bolinus" />
                ) : (
                  <Sun className="h-3 w-3 text-aureo" />
                )}
                {pal.label}
              </span>
              <div className="flex items-center gap-1">
                {pal.swatches.map((tok) => (
                  <span
                    key={tok}
                    title={`${BRAND_COLORS[tok].name} (${BRAND_COLORS[tok].hex})`}
                    className="h-3 w-3 rounded-sm border border-denario/30"
                    style={{ backgroundColor: BRAND_COLORS[tok].hex }}
                  />
                ))}
              </div>
            </button>
          );
        })}
      </div>

      {/* Authorized Accent Selector for active palette */}
      <div className="space-y-1.5">
        <span className="block font-mono text-[11px] text-denario/60">
          Acentos autorizados para {activePalette.label}
        </span>
        <div className="grid grid-cols-2 gap-1.5">
          {authorizedAccents.map((token) => {
            const spec = BRAND_COLORS[token];
            const active = state.accent === token;
            return (
              <label
                key={token}
                className={`flex cursor-pointer items-center gap-2 rounded border px-2.5 py-2 font-mono text-[11px] transition-colors ${
                  active
                    ? 'border-bolinus bg-ostrum/60 text-denario'
                    : 'border-bolinus/20 bg-atrum text-denario/80 hover:border-bolinus/40'
                }`}
              >
                <input
                  type="radio"
                  name="aurelius-accent"
                  value={token}
                  checked={active}
                  onChange={() => dispatch({ type: 'SET_ACCENT', accent: token })}
                  className="sr-only"
                />
                <span
                  className="h-4 w-4 shrink-0 rounded-full border border-denario/40"
                  style={{ backgroundColor: spec.hex }}
                />
                <span className="flex flex-col leading-tight">
                  <span className="font-bold">{spec.name}</span>
                  <span className="text-[11px] text-denario/60">{spec.hex}</span>
                </span>
              </label>
            );
          })}
        </div>
      </div>

      {/* Official Tonal Scale Swatches (100%, 80%, 60%, 40%, 20%) */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between font-mono text-[11px]">
          <span className="text-denario/70">Intensidad tonal del recurso</span>
          <span className="font-bold text-bolinus">{state.mosaic.mosaicTone}%</span>
        </div>
        <div className="grid grid-cols-5 gap-1">
          {TONAL_OPACITIES.map((tone) => {
            const active = state.mosaic.mosaicTone === tone;
            const [r, g, b] = BRAND_COLORS[contrast.graphicAccentToken].rgb;
            return (
              <button
                key={tone}
                type="button"
                aria-pressed={active}
                onClick={() =>
                  dispatch({ type: 'UPDATE_MOSAIC', patch: { mosaicTone: tone } })
                }
                className={`flex flex-col items-center gap-1 rounded border py-1.5 font-mono text-[11px] transition-colors ${
                  active
                    ? 'border-bolinus bg-ostrum/60 font-bold text-denario'
                    : 'border-bolinus/20 bg-atrum text-denario/70 hover:border-bolinus/40'
                }`}
              >
                <span
                  className="h-3 w-7 rounded-sm border border-denario/20"
                  style={{ backgroundColor: `rgba(${r}, ${g}, ${b}, ${tone / 100})` }}
                />
                <span>{tone}%</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Verified WCAG AA Badge */}
      <div className="flex items-center justify-between rounded border border-bolinus/30 bg-ostrum/40 px-2.5 py-2 font-mono text-[11px] text-denario">
        <span className="flex items-center gap-1.5 font-bold">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-bolinus" />
          {contrast.note}
        </span>
      </div>
    </div>
  );
};
