import React, { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { parseAndValidatePreset } from '@/lib/presetJson';
import { withViewTransition } from '@/lib/viewTransition';
import { useStudio } from '@/store/StudioContext';

interface PresetJsonModalProps {
  open: boolean;
  onClose: () => void;
}

export const PresetJsonModal: React.FC<PresetJsonModalProps> = ({ open, onClose }) => {
  const { dispatch, logEvent } = useStudio();
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [rawJson, setRawJson] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      setErrorMsg(null);
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = parseAndValidatePreset(rawJson);
    if (!res.ok) {
      setErrorMsg(res.error);
      logEvent('JSON', res.error, 'warn');
      return;
    }
    withViewTransition(() => {
      dispatch({ type: 'LOAD_PRESET_DATA', data: res.data });
    });
    setRawJson('');
    onClose();
  };

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      className="w-full max-w-lg rounded border border-bolinus/40 bg-atrum p-0 text-denario shadow-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4 p-5">
        <div className="flex items-center justify-between border-b border-bolinus/20 pb-3">
          <div>
            <h3 className="font-sans text-sm font-bold text-denario">
              Cargar diseño JSON
            </h3>
            <p className="font-mono text-[11px] text-denario/60">
              Se validan todos los tokens de marca y límites de caracteres.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar diálogo"
            className="rounded border border-bolinus/20 p-1 text-denario/60 hover:border-bolinus hover:text-denario"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <label className="block space-y-1.5">
          <span className="font-mono text-[11px] text-denario/80">
            Pega el JSON exportado desde Aurelius Studio:
          </span>
          <textarea
            rows={10}
            value={rawJson}
            onChange={(e) => {
              setRawJson(e.target.value);
              if (errorMsg) setErrorMsg(null);
            }}
            placeholder='{"schema": "aurelius-studio-v3", ...}'
            className="w-full resize-y rounded border border-bolinus/20 bg-atrum p-3 font-mono text-xs text-denario placeholder:text-denario/40 focus:border-bolinus focus:outline-none"
          />
        </label>

        {errorMsg && (
          <div className="rounded border border-aureo/60 bg-aureo/20 p-2.5 font-mono text-xs text-denario">
            {errorMsg}
          </div>
        )}

        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="rounded border border-bolinus/20 px-3 py-1.5 font-mono text-xs text-denario/80 hover:border-bolinus"
          >
            Cancelar
          </button>
          <button
            type="submit"
            className="rounded border border-bolinus bg-ostrum px-4 py-1.5 font-mono text-xs font-bold text-denario hover:bg-ostrum/80"
          >
            Validar y Aplicar
          </button>
        </div>
      </form>
    </dialog>
  );
};

