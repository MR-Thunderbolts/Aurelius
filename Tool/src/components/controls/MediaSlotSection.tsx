import React, { useRef } from 'react';
import { ImagePlus, Trash2 } from 'lucide-react';
import { loadImageFile } from '@/lib/loadImageFile';
import { useStudio } from '@/store/StudioContext';
import type { ImageFrameStyle } from '@/types/studio';

const FRAME_OPTIONS: Array<{ value: ImageFrameStyle; label: string }> = [
  { value: 'minimal', label: 'Minimalista' },
  { value: 'brackets', label: 'Corchetes [ ]' },
  { value: 'pixels', label: 'Píxeles' },
  { value: 'vignette', label: 'Viñeta Atrum' },
];

const VIGNETTE_STEPS: Array<0 | 20 | 40 | 60 | 80> = [0, 20, 40, 60, 80];

export const MediaSlotSection: React.FC = () => {
  const { state, dispatch, logEvent } = useStudio();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const { hasImage, fileName, frameStyle, zoom, panX, panY, vignetteOpacity } = state.media;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const img = await loadImageFile(file);
      dispatch({ type: 'SET_LOADED_IMAGE', image: img, fileName: file.name });
    } catch (err) {
      logEvent(
        'MEDIA',
        err instanceof Error ? err.message : `Error al decodificar ${file.name}`,
        'warn'
      );
    }
  };

  const handleClear = () => {
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    dispatch({ type: 'SET_LOADED_IMAGE', image: null, fileName: '' });
  };

  return (
    <div className="space-y-3">
      {/* File picker */}
      <div className="flex items-center gap-2">
        <label className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded border border-dashed border-bolinus/40 bg-atrum px-3 py-2 font-mono text-xs text-denario transition-colors hover:border-bolinus hover:bg-ostrum/40">
          <ImagePlus className="h-4 w-4 shrink-0 text-bolinus" />
          <span className="truncate">
            {hasImage ? fileName : 'Cargar, soltar o pegar imagen...'}
          </span>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={handleFileChange}
            className="sr-only"
          />
        </label>
        {hasImage && (
          <button
            type="button"
            onClick={handleClear}
            title="Quitar imagen"
            aria-label="Quitar imagen"
            className="rounded border border-bolinus/20 bg-atrum p-2 text-denario/60 hover:border-aureo hover:text-aureo"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Frame Style */}
      <div className="space-y-1">
        <span className="block font-mono text-[11px] text-denario/70">Marco de marca</span>
        <div className="grid grid-cols-2 gap-1.5">
          {FRAME_OPTIONS.map((opt) => {
            const active = frameStyle === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                aria-pressed={active}
                onClick={() =>
                  dispatch({ type: 'UPDATE_MEDIA', patch: { frameStyle: opt.value } })
                }
                className={`rounded border px-2 py-1 font-mono text-[11px] transition-colors ${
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

      {/* Framing controls */}
      <div className={`space-y-2 ${!hasImage ? 'opacity-50' : ''}`}>
        <label className="block space-y-1">
          <div className="flex justify-between font-mono text-[11px]">
            <span className="text-denario/80">Zoom de encuadre</span>
            <span className="font-bold text-bolinus">{zoom.toFixed(2)}×</span>
          </div>
          <input
            type="range"
            min={1.0}
            max={2.5}
            step={0.05}
            value={zoom}
            disabled={!hasImage}
            onChange={(e) =>
              dispatch({ type: 'UPDATE_MEDIA', patch: { zoom: Number(e.target.value) } })
            }
            className="w-full"
          />
        </label>

        <div className="grid grid-cols-2 gap-2">
          <label className="block space-y-1">
            <div className="flex justify-between font-mono text-[11px]">
              <span className="text-denario/80">Encuadre X</span>
              <span className="text-bolinus">{panX}</span>
            </div>
            <input
              type="range"
              min={-100}
              max={100}
              value={panX}
              disabled={!hasImage}
              onChange={(e) =>
                dispatch({ type: 'UPDATE_MEDIA', patch: { panX: Number(e.target.value) } })
              }
              className="w-full"
            />
          </label>
          <label className="block space-y-1">
            <div className="flex justify-between font-mono text-[11px]">
              <span className="text-denario/80">Encuadre Y</span>
              <span className="text-bolinus">{panY}</span>
            </div>
            <input
              type="range"
              min={-100}
              max={100}
              value={panY}
              disabled={!hasImage}
              onChange={(e) =>
                dispatch({ type: 'UPDATE_MEDIA', patch: { panY: Number(e.target.value) } })
              }
              className="w-full"
            />
          </label>
        </div>

        {/* Vignette opacity locked to Aurelius tonal steps */}
        <div className="space-y-1">
          <div className="flex justify-between font-mono text-[11px]">
            <span className="text-denario/80">Viñeta protectora (Atrum)</span>
            <span className="font-bold text-bolinus">{vignetteOpacity}%</span>
          </div>
          <div className="grid grid-cols-5 gap-1">
            {VIGNETTE_STEPS.map((step) => {
              const active = vignetteOpacity === step;
              return (
                <button
                  key={step}
                  type="button"
                  aria-pressed={active}
                  disabled={!hasImage}
                  onClick={() =>
                    dispatch({ type: 'UPDATE_MEDIA', patch: { vignetteOpacity: step } })
                  }
                  className={`rounded border py-1 font-mono text-[11px] transition-colors disabled:cursor-not-allowed ${
                    active
                      ? 'border-bolinus bg-ostrum font-bold text-denario'
                      : 'border-bolinus/20 bg-atrum text-denario/60 hover:text-denario'
                  }`}
                >
                  {step}%
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
