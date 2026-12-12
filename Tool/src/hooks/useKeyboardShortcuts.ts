import { useEffect } from 'react';
import { PRESET_LIST } from '@/lib/presets';
import { withViewTransition } from '@/lib/viewTransition';
import { useStudio } from '@/store/StudioContext';

interface KeyboardShortcutsOptions {
  onExportPng: () => void;
  onExportVideo: () => void;
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    target.isContentEditable
  );
}

export function useKeyboardShortcuts({
  onExportPng,
  onExportVideo,
}: KeyboardShortcutsOptions): void {
  const { activeTab, isPlaying, dispatch } = useStudio();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const hasMeta = e.metaKey || e.ctrlKey;
      const key = e.key.toLowerCase();

      if (hasMeta) {
        if (key === 'z' && !e.shiftKey) {
          e.preventDefault();
          dispatch({ type: 'UNDO' });
          return;
        }
        if ((key === 'z' && e.shiftKey) || key === 'y') {
          e.preventDefault();
          dispatch({ type: 'REDO' });
          return;
        }
        if (key === 'e') {
          e.preventDefault();
          if (activeTab === 'motion') onExportVideo();
          else onExportPng();
          return;
        }
        return;
      }

      if (e.altKey || isEditableElement(e.target)) return;

      if (e.code === 'Space' && activeTab === 'motion') {
        e.preventDefault();
        dispatch({ type: 'SET_PLAYING', playing: !isPlaying });
        return;
      }

      if (key === 'g') {
        e.preventDefault();
        dispatch({ type: 'TOGGLE_GUIDES' });
        return;
      }

      if (key === '0') {
        e.preventDefault();
        dispatch({ type: 'SET_ZOOM', zoom: 'fit' });
        return;
      }

      if (['1', '2', '3', '4', '5'].includes(key)) {
        const preset = PRESET_LIST[Number(key) - 1];
        if (preset) {
          e.preventDefault();
          withViewTransition(() =>
            dispatch({ type: 'SET_PRESET', presetId: preset.id })
          );
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeTab, isPlaying, dispatch, onExportPng, onExportVideo]);
}

