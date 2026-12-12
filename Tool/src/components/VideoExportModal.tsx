import React, { useEffect, useRef } from 'react';
import { Film, X } from 'lucide-react';
import type { VideoExportProgress } from '@/lib/videoExporter';

interface VideoExportModalProps {
  open: boolean;
  progress: VideoExportProgress | null;
  errorMsg: string | null;
  onCancel: () => void;
  onClose: () => void;
}

export const VideoExportModal: React.FC<VideoExportModalProps> = ({
  open,
  progress,
  errorMsg,
  onCancel,
  onClose,
}) => {
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const pct = progress?.percent ?? 0;

  return (
    <dialog
      ref={dialogRef}
      onCancel={(e) => {
        e.preventDefault();
        if (errorMsg) onClose();
        else onCancel();
      }}
      className="w-full max-w-md rounded border border-bolinus/40 bg-atrum p-0 text-denario shadow-2xl"
    >
      <div className="space-y-4 p-5">
        <div className="flex items-center justify-between border-b border-bolinus/20 pb-3">
          <div className="flex items-center gap-2">
            <Film className="h-4 w-4 text-bolinus" />
            <h3 className="font-sans text-sm font-bold text-denario">
              Renderizado Determinista D2
            </h3>
          </div>
          {errorMsg && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar"
              className="rounded border border-bolinus/20 p-1 text-denario/60 hover:border-bolinus hover:text-denario"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {errorMsg ? (
          <div className="space-y-3">
            <div className="rounded border border-aureo/60 bg-aureo/20 p-3 font-mono text-xs text-denario">
              {errorMsg}
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={onClose}
                className="rounded border border-bolinus bg-ostrum px-4 py-1.5 font-mono text-xs font-bold text-denario"
              >
                Cerrar
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-3 font-mono text-xs">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-bolinus">
                [ RENDERING FRAME {progress?.frameIndex ?? 0}/{progress?.totalFrames ?? '—'} ]
              </span>
              <span className="font-bold text-denario">{pct}%</span>
            </div>

            <div className="h-2.5 w-full overflow-hidden rounded border border-bolinus/30 bg-ostrum/40">
              <div
                className="h-full bg-bolinus transition-[width] duration-100"
                style={{ width: `${pct}%` }}
              />
            </div>

            <div className="flex items-center justify-between text-[11px] text-denario/60">
              <span>Transcurrido: {(progress?.elapsedSec ?? 0).toFixed(1)}s</span>
              <span>Restante est.: {(progress?.etaSec ?? 0).toFixed(1)}s</span>
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={onCancel}
                className="rounded border border-bolinus/30 px-3 py-1.5 font-mono text-xs text-denario/80 hover:border-aureo hover:text-aureo"
              >
                Cancelar
              </button>
            </div>
          </div>
        )}
      </div>
    </dialog>
  );
};

