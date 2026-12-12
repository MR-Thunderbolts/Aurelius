import React, { useEffect, useRef, useState } from 'react';
import { BookmarkPlus, Trash2 } from 'lucide-react';
import { LayersView } from '@/components/LayersView';
import { getBrandMarkImage } from '@/lib/brandAssets';
import { BRAND_COLORS } from '@/lib/brandTokens';
import { canvasEngine } from '@/lib/canvasEngine';
import { evaluateAccentContrast } from '@/lib/contrast';
import { parseAndValidatePreset, serializePreset } from '@/lib/presetJson';
import { CANVAS_PRESETS } from '@/lib/presets';
import { loadResourceLuminance } from '@/lib/resourceLoader';
import {
  deleteDesign,
  listDesigns,
  saveDesign,
  type SavedDesign,
} from '@/lib/savedDesigns';
import { TEMPLATE_LIST } from '@/lib/templates';
import { withViewTransition } from '@/lib/viewTransition';
import { useStudio } from '@/store/StudioContext';
import type { TemplateId } from '@/types/studio';

const THUMB_WIDTH = 240;

export const TemplatePanel: React.FC = () => {
  const { state, leftTab, loadedImage, dispatch, logEvent } = useStudio();
  const preset = CANVAS_PRESETS[state.presetId];
  const activeTemplate = state.layout.templateId;

  const canvasRefs = useRef<Partial<Record<TemplateId, HTMLCanvasElement | null>>>({});
  const [designs, setDesigns] = useState<SavedDesign[]>([]);
  const [designName, setDesignName] = useState('');

  useEffect(() => {
    setDesigns(listDesigns());
  }, []);

  // Debounced thumbnail rendering chained one-by-one via setTimeout(0)
  useEffect(() => {
    if (leftTab !== 'templates') return;
    let cancelled = false;
    const timers: number[] = [];

    const debounceId = window.setTimeout(async () => {
      if (cancelled) return;
      const contrast = evaluateAccentContrast(state.mode, state.accent);
      const markHex = BRAND_COLORS[contrast.brandMarkToken].hex;
      const [markImg, lumaMap] = await Promise.all([
        getBrandMarkImage(state.brandMark.variant, markHex),
        loadResourceLuminance(state.mosaic.resource),
      ]);
      if (cancelled) return;

      const thumbScale = THUMB_WIDTH / preset.width;
      const thumbHeight = Math.max(40, Math.round(preset.height * thumbScale));

      const renderIndex = (idx: number) => {
        if (cancelled || idx >= TEMPLATE_LIST.length) return;
        const tpl = TEMPLATE_LIST[idx];
        const canvas = canvasRefs.current[tpl.id];
        if (canvas) {
          canvas.width = THUMB_WIDTH;
          canvas.height = thumbHeight;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            canvasEngine.renderFrame(
              ctx,
              {
                ...state,
                layout: {
                  ...state.layout,
                  templateId: tpl.id,
                  resourceOffsetX: 0,
                  resourceOffsetY: 0,
                  resourceScale: 1,
                },
                mosaic: {
                  ...state.mosaic,
                  density: Math.min(state.mosaic.density, 55),
                },
              },
              0,
              1,
              loadedImage,
              markImg,
              lumaMap,
              {
                scale: thumbScale,
                includeGuides: false,
                isAnimated: false,
              }
            );
          }
        }
        const nextTimer = window.setTimeout(() => renderIndex(idx + 1), 0);
        timers.push(nextTimer);
      };

      const startTimer = window.setTimeout(() => renderIndex(0), 0);
      timers.push(startTimer);
    }, 250);

    return () => {
      cancelled = true;
      window.clearTimeout(debounceId);
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, [state, leftTab, loadedImage, preset.width, preset.height]);

  const handleSaveDesign = (e: React.FormEvent) => {
    e.preventDefault();
    const fallbackName = `Diseño ${new Date().toLocaleDateString('es-ES')}`;
    const targetName = designName.trim() || fallbackName;
    const next = saveDesign(targetName, serializePreset(state));
    setDesigns(next);
    setDesignName('');
    logEvent('SAVE', `Guardado "${targetName}"`, 'ok');
  };

  const handleLoadDesign = (item: SavedDesign) => {
    const res = parseAndValidatePreset(item.json);
    if (!res.ok) {
      logEvent('SAVE', res.error, 'warn');
      return;
    }
    withViewTransition(() => {
      dispatch({ type: 'LOAD_PRESET_DATA', data: res.data });
    });
  };

  const handleDeleteDesign = (id: string, name: string) => {
    const next = deleteDesign(id);
    setDesigns(next);
    logEvent('SAVE', `Eliminado "${name}"`, 'ok');
  };

  return (
    <aside className="flex w-full flex-col border-b border-bolinus/20 bg-atrum lg:min-h-0 lg:w-[260px] lg:shrink-0 lg:border-b-0 lg:border-r xl:w-[280px]">
      {/* Left panel 2-tab switcher: Plantillas | Capas */}
      <div className="shrink-0 border-b border-bolinus/20 p-2">
        <div className="grid grid-cols-2 gap-1">
          <button
            type="button"
            aria-pressed={leftTab === 'templates'}
            onClick={() => dispatch({ type: 'SET_LEFT_TAB', tab: 'templates' })}
            className={`rounded border py-1.5 font-mono text-[11px] transition-colors ${
              leftTab === 'templates'
                ? 'border-bolinus bg-ostrum font-bold text-denario'
                : 'border-bolinus/20 text-denario/70 hover:text-denario'
            }`}
          >
            Plantillas
          </button>
          <button
            type="button"
            aria-pressed={leftTab === 'layers'}
            onClick={() => dispatch({ type: 'SET_LEFT_TAB', tab: 'layers' })}
            className={`rounded border py-1.5 font-mono text-[11px] transition-colors ${
              leftTab === 'layers'
                ? 'border-bolinus bg-ostrum font-bold text-denario'
                : 'border-bolinus/20 text-denario/70 hover:text-denario'
            }`}
          >
            Capas
          </button>
        </div>
        <p className="mt-1.5 px-1 font-mono text-[11px] text-denario/60">
          Formato: {preset.name}
        </p>
      </div>

      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-3">
        {leftTab === 'layers' ? (
          <LayersView />
        ) : (
          <>
            {/* 2-column grid of template cards */}
            <div className="grid grid-cols-2 gap-2">
              {TEMPLATE_LIST.map((tpl) => {
                const active = activeTemplate === tpl.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      withViewTransition(() =>
                        dispatch({ type: 'SET_TEMPLATE', templateId: tpl.id })
                      )
                    }
                    className={`flex flex-col gap-1.5 rounded border p-2 text-left transition-colors ${
                      active
                        ? 'border-bolinus bg-ostrum/60 text-denario'
                        : 'border-bolinus/20 bg-atrum text-denario/80 hover:border-bolinus/40 hover:text-denario'
                    }`}
                  >
                    <div className="flex w-full items-center justify-center overflow-hidden rounded border border-bolinus/20 bg-atrum">
                      <canvas
                        ref={(el) => {
                          canvasRefs.current[tpl.id] = el;
                        }}
                        className="block max-h-[150px] w-full object-contain"
                        style={{ aspectRatio: `${preset.width} / ${preset.height}` }}
                      />
                    </div>
                    <div className="space-y-0.5">
                      <div className="font-sans text-xs font-bold leading-tight">{tpl.name}</div>
                      <div className="line-clamp-2 font-mono text-[11px] leading-snug text-denario/60">
                        {tpl.description}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Mis diseños */}
            <section className="space-y-2.5 border-t border-bolinus/20 pt-3">
              <h3 className="font-mono text-[11px] font-bold uppercase tracking-wider text-denario/90">
                Mis diseños
              </h3>

              <form onSubmit={handleSaveDesign} className="flex gap-1.5">
                <input
                  type="text"
                  value={designName}
                  onChange={(e) => setDesignName(e.target.value)}
                  placeholder="Nombre del diseño"
                  maxLength={40}
                  className="min-w-0 flex-1 rounded border border-bolinus/20 bg-atrum px-2 py-1 font-mono text-[11px] text-denario placeholder:text-denario/40 focus:border-bolinus focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex shrink-0 items-center gap-1 rounded border border-bolinus/40 bg-ostrum px-2.5 py-1 font-mono text-[11px] font-bold text-denario hover:border-bolinus hover:bg-bolinus hover:text-atrum"
                >
                  <BookmarkPlus className="h-3.5 w-3.5" />
                  Guardar
                </button>
              </form>

              {designs.length === 0 ? (
                <p className="rounded border border-bolinus/20 bg-atrum px-2.5 py-2 font-mono text-[11px] text-denario/60">
                  Aún no guardas diseños.
                </p>
              ) : (
                <ul className="space-y-1.5">
                  {designs.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-center justify-between gap-1.5 rounded border border-bolinus/20 bg-atrum p-1.5 hover:border-bolinus/40"
                    >
                      <button
                        type="button"
                        onClick={() => handleLoadDesign(item)}
                        className="min-w-0 flex-1 text-left"
                      >
                        <div className="truncate font-sans text-xs font-bold text-denario">
                          {item.name}
                        </div>
                        <div className="font-mono text-[11px] text-denario/60">
                          {new Date(item.createdAt).toLocaleDateString('es-ES')}
                        </div>
                      </button>
                      <button
                        type="button"
                        aria-label="Eliminar diseño"
                        onClick={() => handleDeleteDesign(item.id, item.name)}
                        className="rounded border border-transparent p-1.5 text-denario/60 hover:border-aureo/60 hover:text-aureo"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </>
        )}
      </div>
    </aside>
  );
};
