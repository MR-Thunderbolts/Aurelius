import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Pause, Play, Repeat, RotateCcw } from 'lucide-react';
import { useAureliusMotionEngine } from '@/hooks/useAureliusMotionEngine';
import { loadImageFile } from '@/lib/loadImageFile';
import { formatTimecode } from '@/lib/motionEngine';
import { CANVAS_PRESETS } from '@/lib/presets';
import { computeTemplateLayout, TEMPLATES } from '@/lib/templates';
import { useStudio } from '@/store/StudioContext';

const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;

export const CanvasViewport: React.FC = () => {
  const {
    state,
    activeTab,
    selectedLayer,
    isPlaying,
    currentFrame,
    zoom,
    showGuides,
    isExporting,
    dispatch,
    logEvent,
  } = useStudio();

  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [containerSize, setContainerSize] = useState({ width: 900, height: 600 });
  const [isDraggingResource, setIsDraggingResource] = useState(false);
  const [isDragOverFile, setIsDragOverFile] = useState(false);

  const dragStartRef = useRef<{
    target: 'glow' | 'resource' | 'text';
    pointerId: number;
    clientX: number;
    clientY: number;
    offsetX: number;
    offsetY: number;
  } | null>(null);

  const preset = CANVAS_PRESETS[state.presetId];
  const tpl = TEMPLATES[state.layout.templateId];
  const totalFrames = Math.max(2, Math.round(state.motion.durationSec * state.motion.fps));
  const elapsedSec = (currentFrame / totalFrames) * state.motion.durationSec;

  useAureliusMotionEngine(canvasRef);

  useIsomorphicLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const measure = () => {
      const rect = container.getBoundingClientRect();
      setContainerSize({ width: rect.width, height: rect.height });
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  const availW = Math.max(200, containerSize.width - 48);
  const availH = Math.max(200, containerSize.height - 48);
  const fitScale = Number(
    Math.min(availW / preset.width, availH / preset.height, 1.0).toFixed(4)
  );
  const activeScale = zoom === 'fit' ? fitScale : zoom;
  const displayWidth = Math.round(preset.width * activeScale);
  const displayHeight = Math.round(preset.height * activeScale);

  const canDragText = state.text.enabled && state.layers.visibility.text;

  const dragTarget: 'glow' | 'resource' | 'text' | null = isExporting
    ? null
    : selectedLayer === 'glow' && !state.glow.followResource
    ? 'glow'
    : selectedLayer === 'text' && canDragText
    ? 'text'
    : state.mosaic.resource !== 'digital-wave'
    ? 'resource'
    : canDragText
    ? 'text'
    : null;

  const canDragResource = dragTarget !== null;

  const hitTestTextBox = (clientX: number, clientY: number): boolean => {
    if (!canDragText || !canvasRef.current) return false;
    const rect = canvasRef.current.getBoundingClientRect();
    const cx = ((clientX - rect.left) / Math.max(1, rect.width)) * preset.width;
    const cy = ((clientY - rect.top) / Math.max(1, rect.height)) * preset.height;
    const tb = computeTemplateLayout(state, preset).textBox;
    return (
      cx >= tb.x &&
      cx <= tb.x + tb.width &&
      cy >= tb.y &&
      cy <= tb.y + tb.height
    );
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isExporting || e.button !== 0) return;

    let activeTarget: 'glow' | 'resource' | 'text' | null = dragTarget;
    if (
      !(selectedLayer === 'glow' && !state.glow.followResource) &&
      hitTestTextBox(e.clientX, e.clientY)
    ) {
      activeTarget = 'text';
      if (selectedLayer !== 'text') {
        dispatch({ type: 'SELECT_LAYER', layer: 'text' });
      }
    }

    if (!activeTarget) return;

    e.currentTarget.setPointerCapture(e.pointerId);
    dragStartRef.current = {
      target: activeTarget,
      pointerId: e.pointerId,
      clientX: e.clientX,
      clientY: e.clientY,
      offsetX:
        activeTarget === 'glow'
          ? state.glow.offsetX
          : activeTarget === 'text'
          ? state.layout.textOffsetX
          : state.layout.resourceOffsetX,
      offsetY:
        activeTarget === 'glow'
          ? state.glow.offsetY
          : activeTarget === 'text'
          ? state.layout.textOffsetY
          : state.layout.resourceOffsetY,
    };
    setIsDraggingResource(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = dragStartRef.current;
    if (!start || start.pointerId !== e.pointerId) return;
    const dxPx = (e.clientX - start.clientX) / Math.max(0.05, activeScale);
    const dyPx = (e.clientY - start.clientY) / Math.max(0.05, activeScale);
    if (start.target === 'glow') {
      const nextX = Math.max(-100, Math.min(100, Math.round(start.offsetX + (dxPx / preset.width) * 100)));
      const nextY = Math.max(-100, Math.min(100, Math.round(start.offsetY + (dyPx / preset.height) * 100)));
      dispatch({
        type: 'UPDATE_GLOW',
        patch: { offsetX: nextX, offsetY: nextY },
      });
    } else if (start.target === 'text') {
      const nextX = Math.max(-50, Math.min(50, Math.round(start.offsetX + (dxPx / preset.width) * 100)));
      const nextY = Math.max(-50, Math.min(50, Math.round(start.offsetY + (dyPx / preset.height) * 100)));
      dispatch({
        type: 'UPDATE_LAYOUT',
        patch: { textOffsetX: nextX, textOffsetY: nextY },
      });
    } else {
      const nextX = Math.max(-100, Math.min(100, Math.round(start.offsetX + (dxPx / preset.width) * 100)));
      const nextY = Math.max(-100, Math.min(100, Math.round(start.offsetY + (dyPx / preset.height) * 100)));
      dispatch({
        type: 'UPDATE_LAYOUT',
        patch: { resourceOffsetX: nextX, resourceOffsetY: nextY },
      });
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = dragStartRef.current;
    if (!start || start.pointerId !== e.pointerId) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    dragStartRef.current = null;
    setIsDraggingResource(false);
  };

  const handleDoubleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isExporting) return;
    if (selectedLayer === 'glow' && !state.glow.followResource) {
      dispatch({ type: 'RESET_GLOW_POSITION' });
    } else if (selectedLayer === 'text' || hitTestTextBox(e.clientX, e.clientY)) {
      dispatch({ type: 'RESET_TEXT_POSITION' });
    } else if (state.mosaic.resource !== 'digital-wave') {
      dispatch({ type: 'RESET_RESOURCE_POSITION' });
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    if (e.dataTransfer.types.includes('Files')) {
      e.preventDefault();
      if (!isDragOverFile) setIsDragOverFile(true);
    }
  };

  const handleDragLeave = () => {
    setIsDragOverFile(false);
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOverFile(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    try {
      const img = await loadImageFile(file);
      dispatch({ type: 'SET_LOADED_IMAGE', image: img, fileName: file.name });
    } catch (err) {
      logEvent(
        'MEDIA',
        err instanceof Error ? err.message : `No se pudo cargar ${file.name}`,
        'warn'
      );
    }
  };

  return (
    <main className="relative flex min-h-[360px] min-w-0 flex-1 flex-col overflow-hidden bg-atrum lg:min-h-0">
      {/* Blueprint dot grid backdrop + Drag & Drop zone */}
      <div
        ref={containerRef}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`relative flex min-h-0 flex-1 items-center justify-center overflow-auto p-6 ${
          isDragOverFile ? 'ring-2 ring-inset ring-bolinus' : ''
        }`}
        style={{
          backgroundImage:
            'radial-gradient(rgba(165, 122, 255, 0.14) 1px, transparent 1px)',
          backgroundSize: '20px 20px',
        }}
      >
        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onDoubleClick={handleDoubleClick}
          title={
            dragTarget === 'glow'
              ? 'Arrastra para mover el resplandor · Doble clic para centrar'
              : dragTarget === 'text'
              ? 'Arrastra para mover el texto · Doble clic para centrar'
              : dragTarget === 'resource'
              ? 'Arrastra para mover el recurso o haz clic en el texto · Doble clic para centrar'
              : undefined
          }
          className={`relative shrink-0 border border-bolinus/40 shadow-2xl shadow-ostrum/60 transition-[width,height] duration-200 ease-out motion-reduce:transition-none ${
            canDragResource
              ? isDraggingResource
                ? 'cursor-grabbing'
                : 'cursor-grab'
              : ''
          }`}
          style={{
            width: `${displayWidth}px`,
            height: `${displayHeight}px`,
            touchAction: 'none',
          }}
        >
          <canvas
            ref={canvasRef}
            className="block h-full w-full"
            aria-label={`Lienzo ${preset.name} (${preset.width}x${preset.height})`}
          />
        </div>
      </div>

      {/* Motion Transport Bar (D2) */}
      {activeTab === 'motion' && (
        <div className="flex flex-wrap items-center gap-3 border-t border-bolinus/30 bg-ostrum/40 px-4 py-2 font-mono text-[11px]">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              aria-pressed={isPlaying}
              onClick={() => dispatch({ type: 'SET_PLAYING', playing: !isPlaying })}
              aria-label={isPlaying ? 'Pausar reproducción' : 'Reproducir animación'}
              className="inline-flex items-center gap-1 rounded border border-bolinus bg-ostrum px-2.5 py-1 font-bold text-denario hover:bg-bolinus hover:text-atrum"
            >
              {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              {isPlaying ? 'Pausa' : 'Reproducir'}
            </button>
            <button
              type="button"
              onClick={() => {
                dispatch({ type: 'SET_PLAYING', playing: false });
                dispatch({ type: 'SET_FRAME', frame: 0 });
              }}
              title="Reiniciar al cuadro 0"
              aria-label="Reiniciar reproducción"
              className="rounded border border-bolinus/20 bg-atrum p-1 text-denario/80 hover:border-bolinus hover:text-denario"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>

          <label className="flex min-w-[140px] flex-1 items-center gap-2">
            <span className="sr-only">Línea de tiempo</span>
            <input
              type="range"
              min={0}
              max={totalFrames - 1}
              value={Math.min(currentFrame, totalFrames - 1)}
              onChange={(e) => {
                dispatch({ type: 'SET_PLAYING', playing: false });
                dispatch({ type: 'SET_FRAME', frame: Number(e.target.value) });
              }}
              className="w-full"
            />
          </label>

          <div className="flex items-center gap-2.5">
            <span className="text-denario">
              {formatTimecode(elapsedSec)}{' '}
              <span className="text-denario/50">/ {formatTimecode(state.motion.durationSec)}</span>
            </span>
            <button
              type="button"
              aria-pressed={state.motion.loop}
              onClick={() =>
                dispatch({ type: 'UPDATE_MOTION', patch: { loop: !state.motion.loop } })
              }
              className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11px] transition-colors ${
                state.motion.loop
                  ? 'border-bolinus bg-ostrum font-bold text-bolinus'
                  : 'border-bolinus/20 text-denario/60'
              }`}
            >
              <Repeat className="h-3 w-3" />
              Bucle {state.motion.loop ? 'ON' : 'OFF'}
            </button>
          </div>
        </div>
      )}

      {/* Bottom Viewport Telemetry Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-bolinus/20 bg-atrum px-4 py-1.5 font-mono text-[11px] text-denario/80">
        <div className="flex flex-wrap items-center gap-3">
          <span>
            FORMATO: <strong className="text-denario">{preset.name}</strong>
          </span>
          <span className="text-bolinus/40">|</span>
          <span>
            <strong className="text-denario">{preset.width}×{preset.height}px</strong>
          </span>
          <span className="text-bolinus/40">|</span>
          <span>
            PLANTILLA: <strong className="text-bolinus">{tpl.name}</strong>
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span>
            ESCALA: <strong className="text-bolinus">{Math.round(activeScale * 100)}%</strong>
          </span>
          <span className="text-bolinus/40">|</span>
          <span className={showGuides ? 'text-aureo' : 'text-denario/60'}>
            GUÍAS: {showGuides ? 'ACTIVAS' : 'OCULTAS'}
          </span>
        </div>
      </div>
    </main>
  );
};
