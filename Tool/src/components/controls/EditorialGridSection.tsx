import React from 'react';
import { Grid3X3 } from 'lucide-react';
import { useStudio } from '@/store/StudioContext';
import type { EditorialGridId } from '@/types/studio';

export const EDITORIAL_GRID_OPTIONS: Array<{
  id: EditorialGridId;
  label: string;
  desc: string;
}> = [
  { id: 'none', label: 'Solo márgenes', desc: 'Zonas seguras base' },
  { id: 'thirds', label: 'Tercios 3×3', desc: 'Puntos focales clásicos' },
  { id: 'columns-12', label: '12 Columnas', desc: 'Retícula suiza con calles' },
  { id: 'modular', label: 'Modular', desc: 'Celdas para diagramación' },
  { id: 'golden', label: 'Áurea φ', desc: 'Proporción 0.382 / 0.618' },
  { id: 'baseline', label: 'Líneas base', desc: 'Ritmo vertical y ejes' },
];

export const EditorialGridSection: React.FC = () => {
  const { editorialGrid, dispatch } = useStudio();

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-denario/80">
          <Grid3X3 className="h-3.5 w-3.5 text-bolinus" />
          Retículas de diagramación
        </span>
        <span className="font-mono text-[11px] text-denario/60">No exportable</span>
      </div>

      <div className="grid grid-cols-2 gap-1.5">
        {EDITORIAL_GRID_OPTIONS.map((opt) => {
          const active = editorialGrid === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              aria-pressed={active}
              onClick={() => dispatch({ type: 'SET_EDITORIAL_GRID', grid: opt.id })}
              className={`flex flex-col items-start rounded border px-2.5 py-2 text-left transition-colors ${
                active
                  ? 'border-bolinus bg-ostrum text-denario'
                  : 'border-bolinus/20 bg-atrum text-denario/80 hover:border-bolinus/40'
              }`}
            >
              <span className="font-sans text-xs font-bold leading-tight">{opt.label}</span>
              <span className="font-mono text-[11px] text-denario/60">{opt.desc}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

