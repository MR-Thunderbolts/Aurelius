import React from 'react';
import { TEXT_LIMITS } from '@/lib/brandTokens';
import { useStudio } from '@/store/StudioContext';

export const TextEngineSection: React.FC = () => {
  const { state, dispatch } = useStudio();
  const { enabled, preTitle, headline, lead, statusChip, metricValue, metricLabel } = state.text;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="font-mono text-[11px] text-denario/70">Mostrar capa de texto</span>
        <label className="inline-flex cursor-pointer items-center gap-1.5 font-mono text-[11px] text-denario/80">
          <input
            type="checkbox"
            checked={enabled}
            onChange={(e) =>
              dispatch({ type: 'UPDATE_TEXT', patch: { enabled: e.target.checked } })
            }
          />
          <span>{enabled ? 'Activo' : 'Oculto'}</span>
        </label>
      </div>

      <fieldset disabled={!enabled} className="space-y-2.5 disabled:opacity-40">
        {/* Tag / Eyebrow */}
        <label className="block space-y-1">
          <div className="flex justify-between font-mono text-[11px]">
            <span className="text-denario/80">Etiqueta superior</span>
            <span className="text-bolinus">
              {preTitle.length}/{TEXT_LIMITS.preTitle}
            </span>
          </div>
          <input
            type="text"
            maxLength={TEXT_LIMITS.preTitle}
            value={preTitle}
            onChange={(e) =>
              dispatch({ type: 'UPDATE_TEXT', patch: { preTitle: e.target.value } })
            }
            placeholder="AURELIUS // ENGINEERING"
            className="w-full rounded border border-bolinus/20 bg-atrum px-2.5 py-1.5 font-mono text-xs uppercase text-denario placeholder:text-denario/40 focus:border-bolinus focus:outline-none"
          />
        </label>

        {/* Headline */}
        <label className="block space-y-1">
          <div className="flex justify-between font-mono text-[11px]">
            <span className="text-denario/80">Titular principal</span>
            <span className="text-bolinus">
              {headline.length}/{TEXT_LIMITS.headline}
            </span>
          </div>
          <textarea
            rows={2}
            maxLength={TEXT_LIMITS.headline}
            value={headline}
            onChange={(e) =>
              dispatch({ type: 'UPDATE_TEXT', patch: { headline: e.target.value } })
            }
            placeholder="Titular principal alineado a la izquierda..."
            className="w-full resize-y rounded border border-bolinus/20 bg-atrum px-2.5 py-1.5 font-sans text-xs font-bold text-denario placeholder:text-denario/40 focus:border-bolinus focus:outline-none"
          />
        </label>

        {/* Lead / Bajada */}
        <label className="block space-y-1">
          <div className="flex justify-between font-mono text-[11px]">
            <span className="text-denario/80">Bajada / Descripción</span>
            <span className="text-bolinus">
              {lead.length}/{TEXT_LIMITS.lead}
            </span>
          </div>
          <textarea
            rows={2}
            maxLength={TEXT_LIMITS.lead}
            value={lead}
            onChange={(e) =>
              dispatch({ type: 'UPDATE_TEXT', patch: { lead: e.target.value } })
            }
            placeholder="Bajada técnica clara y sin justificación..."
            className="w-full resize-y rounded border border-bolinus/20 bg-atrum px-2.5 py-1.5 font-sans text-xs text-denario placeholder:text-denario/40 focus:border-bolinus focus:outline-none"
          />
        </label>

        {/* Optional Metric */}
        <div className="grid grid-cols-2 gap-2">
          <label className="block space-y-1">
            <span className="block font-mono text-[11px] text-denario/70">
              Métrica (opcional)
            </span>
            <input
              type="text"
              maxLength={TEXT_LIMITS.metricValue}
              value={metricValue}
              onChange={(e) =>
                dispatch({ type: 'UPDATE_TEXT', patch: { metricValue: e.target.value } })
              }
              placeholder="+45.2%"
              className="w-full rounded border border-bolinus/20 bg-atrum px-2 py-1 font-mono text-xs text-bolinus placeholder:text-denario/35 focus:border-bolinus focus:outline-none"
            />
          </label>
          <label className="block space-y-1">
            <span className="block font-mono text-[11px] text-denario/70">
              Etiqueta métrica
            </span>
            <input
              type="text"
              maxLength={TEXT_LIMITS.metricLabel}
              value={metricLabel}
              onChange={(e) =>
                dispatch({ type: 'UPDATE_TEXT', patch: { metricLabel: e.target.value } })
              }
              placeholder="LATENCY_DROP"
              className="w-full rounded border border-bolinus/20 bg-atrum px-2 py-1 font-mono text-xs uppercase text-denario placeholder:text-denario/35 focus:border-bolinus focus:outline-none"
            />
          </label>
        </div>

        {/* Status Chip */}
        <label className="block space-y-1">
          <div className="flex justify-between font-mono text-[11px]">
            <span className="text-denario/80">Insignia de estado</span>
            <span className="text-bolinus">
              {statusChip.length}/{TEXT_LIMITS.statusChip}
            </span>
          </div>
          <input
            type="text"
            maxLength={TEXT_LIMITS.statusChip}
            value={statusChip}
            onChange={(e) =>
              dispatch({ type: 'UPDATE_TEXT', patch: { statusChip: e.target.value } })
            }
            placeholder="[ STATUS: READY ]"
            className="w-full rounded border border-bolinus/20 bg-atrum px-2.5 py-1.5 font-mono text-xs text-denario placeholder:text-denario/40 focus:border-bolinus focus:outline-none"
          />
        </label>
      </fieldset>
    </div>
  );
};
