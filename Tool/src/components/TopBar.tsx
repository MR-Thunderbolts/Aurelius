import React, { useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Eye,
  EyeOff,
  FileUp,
  Film,
  MoreHorizontal,
  Redo2,
  Undo2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { EDITORIAL_GRID_OPTIONS } from '@/components/controls/EditorialGridSection';
import { serializePreset } from '@/lib/presetJson';
import { PRESET_LIST } from '@/lib/presets';
import { withViewTransition } from '@/lib/viewTransition';
import { useStudio } from '@/store/StudioContext';
import type { EditorialGridId } from '@/types/studio';

interface TopBarProps {
  onOpenLoadModal: () => void;
  onExportPng: () => void;
  onStartVideoExport: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  onOpenLoadModal,
  onExportPng,
  onStartVideoExport,
}) => {
  const {
    state,
    activeTab,
    showGuides,
    editorialGrid,
    zoom,
    fontsReady,
    isExporting,
    canUndo,
    canRedo,
    dispatch,
    logEvent,
  } = useStudio();

  const [copied, setCopied] = useState(false);
  const popoverRef = useRef<HTMLDivElement | null>(null);

  const closeAdvPopover = () => {
    const el = popoverRef.current as (HTMLDivElement & { hidePopover?: () => void }) | null;
    if (el && typeof el.hidePopover === 'function') {
      try {
        el.hidePopover();
      } catch {
        // ignore if already closed
      }
    }
  };

  const handleCopyJson = async () => {
    const json = serializePreset(state);
    try {
      await navigator.clipboard.writeText(json);
      setCopied(true);
      logEvent('JSON', 'Preset copiado al portapapeles', 'ok');
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      logEvent('JSON', 'No se pudo acceder al portapapeles', 'warn');
    } finally {
      closeAdvPopover();
    }
  };

  const adjustZoom = (delta: number) => {
    const base = zoom === 'fit' ? 0.5 : zoom;
    const next = Math.min(1.5, Math.max(0.2, Number((base + delta).toFixed(2))));
    dispatch({ type: 'SET_ZOOM', zoom: next });
  };

  return (
    <header className="flex shrink-0 flex-wrap items-center justify-between gap-2.5 border-b border-bolinus/20 bg-atrum px-4 py-2">
      {/* Brand Title + Undo/Redo */}
      <div className="flex items-center gap-3">
        <img
          src="/favicon.svg"
          alt="Aurelius Isotipo"
          className="h-7 w-7 rounded-md border border-bolinus/30"
        />
        <div>
          <span className="block font-sans text-sm font-bold tracking-tight text-denario">
            Aurelius Studio
          </span>
          <span className="block font-mono text-[11px] text-denario/60">
            ESTUDIO DE MARCA
          </span>
        </div>

        <div className="ml-1 flex items-center rounded border border-bolinus/20 bg-atrum">
          <button
            type="button"
            disabled={!canUndo}
            onClick={() => dispatch({ type: 'UNDO' })}
            title="Deshacer (⌘Z)"
            aria-label="Deshacer"
            className="p-1.5 text-denario/80 transition-colors hover:text-denario disabled:cursor-not-allowed disabled:opacity-35"
          >
            <Undo2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            disabled={!canRedo}
            onClick={() => dispatch({ type: 'REDO' })}
            title="Rehacer (⇧⌘Z)"
            aria-label="Rehacer"
            className="border-l border-bolinus/20 p-1.5 text-denario/80 transition-colors hover:text-denario disabled:cursor-not-allowed disabled:opacity-35"
          >
            <Redo2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* 5 Format Selector Buttons */}
      <nav aria-label="Formatos de lienzo" className="flex flex-wrap items-center gap-1">
        {PRESET_LIST.map((item, idx) => {
          const active = state.presetId === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={active}
              title={`${item.name} — Atajo ${idx + 1}`}
              onClick={() =>
                withViewTransition(() =>
                  dispatch({ type: 'SET_PRESET', presetId: item.id })
                )
              }
              className={`rounded border px-2.5 py-1 font-mono text-[11px] transition-colors ${
                active
                  ? 'border-bolinus bg-ostrum font-bold text-denario'
                  : 'border-bolinus/20 bg-atrum text-denario/80 hover:border-bolinus/40 hover:text-denario'
              }`}
            >
              {item.shortLabel}
            </button>
          );
        })}
      </nav>

      {/* Zoom, Guides, Avanzado Popover & Export */}
      <div className="relative flex flex-wrap items-center gap-2">
        <div className="flex items-center rounded border border-bolinus/20 bg-atrum">
          <button
            type="button"
            onClick={() => adjustZoom(-0.1)}
            title="Alejar zoom"
            aria-label="Alejar zoom"
            className="px-1.5 py-1 text-denario/80 hover:text-denario"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            aria-pressed={zoom === 'fit'}
            onClick={() => dispatch({ type: 'SET_ZOOM', zoom: 'fit' })}
            title="Ajustar a pantalla (0)"
            className={`border-x border-bolinus/20 px-2 py-1 font-mono text-[11px] ${
              zoom === 'fit' ? 'font-bold text-bolinus' : 'text-denario/80'
            }`}
          >
            {zoom === 'fit' ? 'Ajustar' : `${Math.round(zoom * 100)}%`}
          </button>
          <button
            type="button"
            onClick={() => adjustZoom(0.1)}
            title="Acercar zoom"
            aria-label="Acercar zoom"
            className="px-1.5 py-1 text-denario/80 hover:text-denario"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
        </div>

        <button
          type="button"
          aria-pressed={showGuides}
          title="Mostrar u ocultar guías (G)"
          onClick={() => dispatch({ type: 'TOGGLE_GUIDES' })}
          className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-1 font-mono text-[11px] transition-colors ${
            showGuides
              ? 'border-aureo/60 bg-aureo/20 font-bold text-denario'
              : 'border-bolinus/20 bg-atrum text-denario/80 hover:border-bolinus/40'
          }`}
        >
          {showGuides ? <Eye className="h-3.5 w-3.5 text-aureo" /> : <EyeOff className="h-3.5 w-3.5" />}
          Guías
        </button>

        <select
          aria-label="Retícula editorial"
          title="Retícula de diagramación"
          value={editorialGrid}
          onChange={(e) =>
            dispatch({
              type: 'SET_EDITORIAL_GRID',
              grid: e.target.value as EditorialGridId,
            })
          }
          className="rounded border border-bolinus/20 bg-atrum px-2 py-1 font-mono text-[11px] text-denario/90 focus:border-bolinus focus:outline-none"
        >
          {EDITORIAL_GRID_OPTIONS.map((opt) => (
            <option key={opt.id} value={opt.id}>
              Retícula: {opt.label}
            </option>
          ))}
        </select>

        {/* Native popover Avanzado menu */}
        <button
          type="button"
          onClick={() => {
            const el = popoverRef.current as
              | (HTMLDivElement & { togglePopover?: () => void })
              | null;
            if (!el) return;
            if (typeof el.togglePopover === 'function') {
              try {
                el.togglePopover();
              } catch {
                // ignore if popover state cannot toggle
              }
            } else {
              el.classList.toggle('hidden');
            }
          }}
          className="inline-flex items-center gap-1.5 rounded border border-bolinus/20 bg-atrum px-2.5 py-1 font-mono text-[11px] text-denario/80 transition-colors hover:border-bolinus hover:text-denario"
        >
          <MoreHorizontal className="h-3.5 w-3.5" />
          Avanzado
        </button>

        <div
          ref={popoverRef}
          id="adv-menu"
          {...({ popover: 'auto' } as Record<string, string>)}
          className="m-auto rounded border border-bolinus/40 bg-atrum p-2 text-denario shadow-2xl"
        >
          <div className="flex min-w-[180px] flex-col gap-1">
            <button
              type="button"
              onClick={handleCopyJson}
              className="flex items-center gap-2 rounded px-2.5 py-1.5 text-left font-mono text-[11px] text-denario hover:bg-ostrum"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-bolinus" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'JSON copiado' : 'Copiar JSON'}
            </button>
            <button
              type="button"
              onClick={() => {
                closeAdvPopover();
                onOpenLoadModal();
              }}
              className="flex items-center gap-2 rounded px-2.5 py-1.5 text-left font-mono text-[11px] text-denario hover:bg-ostrum"
            >
              <FileUp className="h-3.5 w-3.5" />
              Cargar JSON
            </button>
          </div>
        </div>

        {activeTab === 'motion' ? (
          <button
            type="button"
            disabled={!fontsReady || isExporting}
            onClick={onStartVideoExport}
            title="Exportar video (⌘E)"
            className="inline-flex items-center gap-1.5 rounded border border-bolinus bg-ostrum px-3.5 py-1 font-mono text-[11px] font-bold text-denario transition-colors hover:bg-bolinus hover:text-atrum disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Film className="h-3.5 w-3.5" />
            {!fontsReady
              ? 'Cargando fuentes…'
              : isExporting
              ? 'Renderizando…'
              : `Exportar ${state.motion.format.toUpperCase()}`}
          </button>
        ) : (
          <button
            type="button"
            disabled={!fontsReady || isExporting}
            onClick={onExportPng}
            title="Exportar PNG @2x (⌘E)"
            className="inline-flex items-center gap-1.5 rounded border border-bolinus bg-ostrum px-3.5 py-1 font-mono text-[11px] font-bold text-denario transition-colors hover:bg-bolinus hover:text-atrum disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Download className="h-3.5 w-3.5" />
            {!fontsReady
              ? 'Cargando fuentes…'
              : isExporting
              ? 'Exportando…'
              : 'Exportar PNG @2x'}
          </button>
        )}
      </div>
    </header>
  );
};
