import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CanvasViewport } from '@/components/CanvasViewport';
import { InspectorPanel } from '@/components/InspectorPanel';
import { PresetJsonModal } from '@/components/PresetJsonModal';
import { TemplatePanel } from '@/components/TemplatePanel';
import { Toaster } from '@/components/Toaster';
import { TopBar } from '@/components/TopBar';
import { VideoExportModal } from '@/components/VideoExportModal';
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts';
import { exportPng2x } from '@/lib/canvasEngine';
import { loadImageFile } from '@/lib/loadImageFile';
import { parseAndValidatePreset, serializePreset } from '@/lib/presetJson';
import { CANVAS_PRESETS } from '@/lib/presets';
import { readAutosave, writeAutosave } from '@/lib/savedDesigns';
import { exportMotionVideo, type VideoExportProgress } from '@/lib/videoExporter';
import { StudioProvider, useStudio } from '@/store/StudioContext';

const StudioWorkspace: React.FC = () => {
  const { state, fontsReady, loadedImage, isExporting, dispatch, logEvent } = useStudio();
  const [jsonModalOpen, setJsonModalOpen] = useState(false);
  const [videoModalOpen, setVideoModalOpen] = useState(false);
  const [videoProgress, setVideoProgress] = useState<VideoExportProgress | null>(null);
  const [videoError, setVideoError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const hydratedRef = useRef(false);

  // Hydrate autosaved design on mount
  useEffect(() => {
    if (hydratedRef.current) return;
    hydratedRef.current = true;
    const raw = readAutosave();
    if (!raw) return;
    const res = parseAndValidatePreset(raw);
    if (res.ok) {
      dispatch({ type: 'HYDRATE', data: res.data });
    }
  }, [dispatch]);

  // Debounced autosave (500ms)
  useEffect(() => {
    const timer = window.setTimeout(() => {
      writeAutosave(serializePreset(state));
    }, 500);
    return () => window.clearTimeout(timer);
  }, [state]);

  // Paste image from clipboard anywhere outside text inputs
  useEffect(() => {
    const handlePaste = async (e: ClipboardEvent) => {
      const active = document.activeElement;
      if (
        active instanceof HTMLInputElement ||
        active instanceof HTMLTextAreaElement ||
        active instanceof HTMLSelectElement
      ) {
        return;
      }
      const items = e.clipboardData?.items;
      if (!items) return;
      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (!file) continue;
          try {
            const img = await loadImageFile(file);
            dispatch({
              type: 'SET_LOADED_IMAGE',
              image: img,
              fileName: file.name || 'imagen-pegada.png',
            });
          } catch (err) {
            logEvent(
              'MEDIA',
              err instanceof Error ? err.message : 'Error al pegar imagen',
              'warn'
            );
          }
          break;
        }
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [dispatch, logEvent]);

  const handleExportPng = useCallback(async () => {
    if (!fontsReady || isExporting) return;
    const preset = CANVAS_PRESETS[state.presetId];
    dispatch({ type: 'SET_EXPORTING', exporting: true });
    try {
      const blob = await exportPng2x(state, loadedImage);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `aurelius-${state.presetId}-${state.layout.templateId}-${state.mode}-2x.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      logEvent(
        'EXPORT',
        `PNG @2x generado (${preset.width * 2}×${preset.height * 2}px)`,
        'ok'
      );
    } catch (err) {
      logEvent(
        'EXPORT',
        err instanceof Error ? err.message : 'Error al exportar PNG',
        'warn'
      );
    } finally {
      dispatch({ type: 'SET_EXPORTING', exporting: false });
    }
  }, [fontsReady, isExporting, state, loadedImage, dispatch, logEvent]);

  const handleStartVideoExport = useCallback(async () => {
    if (!fontsReady || isExporting) return;
    const controller = new AbortController();
    abortRef.current = controller;

    setVideoError(null);
    setVideoProgress({
      frameIndex: 0,
      totalFrames: Math.round(state.motion.durationSec * state.motion.fps),
      percent: 0,
      elapsedSec: 0,
      etaSec: 0,
    });
    setVideoModalOpen(true);
    dispatch({ type: 'SET_PLAYING', playing: false });
    dispatch({ type: 'SET_EXPORTING', exporting: true });

    try {
      const result = await exportMotionVideo(
        state,
        loadedImage,
        (prog) => setVideoProgress(prog),
        controller.signal
      );

      const url = URL.createObjectURL(result.blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = result.fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      logEvent(
        'VIDEO',
        `Video exportado: ${result.fileName}${result.usedFallbackCodec ? ' (codec compatible)' : ''}`,
        'ok'
      );
      setVideoModalOpen(false);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        logEvent('VIDEO', 'Exportación de video cancelada', 'warn');
        setVideoModalOpen(false);
      } else {
        const msg = err instanceof Error ? err.message : 'No se pudo completar el render de video.';
        setVideoError(msg);
        logEvent('VIDEO', msg, 'warn');
      }
    } finally {
      abortRef.current = null;
      dispatch({ type: 'SET_EXPORTING', exporting: false });
    }
  }, [fontsReady, isExporting, state, loadedImage, dispatch, logEvent]);

  useKeyboardShortcuts({
    onExportPng: handleExportPng,
    onExportVideo: handleStartVideoExport,
  });

  const handleCancelVideoExport = () => {
    abortRef.current?.abort();
  };

  return (
    <div className="flex min-h-screen flex-col bg-atrum text-denario lg:fixed lg:inset-0 lg:min-h-0 lg:overflow-hidden">
      <div className="border-b border-aureo/40 bg-aureo/20 px-4 py-1.5 text-center font-mono text-[11px] text-denario lg:hidden">
        Aurelius Studio está optimizado para escritorio (≥1024px).
      </div>
      <TopBar
        onOpenLoadModal={() => setJsonModalOpen(true)}
        onExportPng={handleExportPng}
        onStartVideoExport={handleStartVideoExport}
      />
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <TemplatePanel />
        <CanvasViewport />
        <InspectorPanel onStartVideoExport={handleStartVideoExport} />
      </div>
      <PresetJsonModal open={jsonModalOpen} onClose={() => setJsonModalOpen(false)} />
      <VideoExportModal
        open={videoModalOpen}
        progress={videoProgress}
        errorMsg={videoError}
        onCancel={handleCancelVideoExport}
        onClose={() => setVideoModalOpen(false)}
      />
      <Toaster />
    </div>
  );
};

export const StudioApp: React.FC = () => (
  <StudioProvider>
    <StudioWorkspace />
  </StudioProvider>
);
