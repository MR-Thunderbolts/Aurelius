import React, { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { BrandMarkSection } from '@/components/controls/BrandMarkSection';
import { EditorialGridSection } from '@/components/controls/EditorialGridSection';
import { GlowSection } from '@/components/controls/GlowSection';
import { LayoutSection } from '@/components/controls/LayoutSection';
import { MediaSlotSection } from '@/components/controls/MediaSlotSection';
import { MosaicSection } from '@/components/controls/MosaicSection';
import { MotionSection } from '@/components/controls/MotionSection';
import { PaletteSection } from '@/components/controls/PaletteSection';
import { TextEngineSection } from '@/components/controls/TextEngineSection';
import { TEMPLATES } from '@/lib/templates';
import { withViewTransition } from '@/lib/viewTransition';
import { useStudio } from '@/store/StudioContext';
import type { InspectorTarget } from '@/types/studio';

interface InspectorPanelProps {
  onStartVideoExport: () => void;
}

type MotionSubTab = 'animation' | 'palette' | 'resource' | 'glow';

const CONTEXT_TARGETS: Array<{ id: InspectorTarget; label: string }> = [
  { id: 'canvas', label: 'Plantilla' },
  { id: 'resource', label: 'Recurso' },
  { id: 'glow', label: 'Glow' },
  { id: 'text', label: 'Texto' },
  { id: 'brandMark', label: 'Marca' },
  { id: 'media', label: 'Imagen' },
  { id: 'background', label: 'Fondo' },
];

const MOTION_TABS: Array<{ id: MotionSubTab; label: string }> = [
  { id: 'animation', label: 'Animación' },
  { id: 'palette', label: 'Paleta' },
  { id: 'resource', label: 'Recurso' },
  { id: 'glow', label: 'Glow' },
];

const TARGET_TITLES: Record<InspectorTarget, string> = {
  canvas: 'Plantilla y paleta',
  resource: 'Recurso gráfico y posición',
  glow: 'Resplandor independiente',
  text: 'Texto y tipografía',
  brandMark: 'Logotipo e isotipo',
  media: 'Imagen y marco',
  background: 'Paleta y color de fondo',
};

export const InspectorPanel: React.FC<InspectorPanelProps> = ({
  onStartVideoExport,
}) => {
  const { state, activeTab, selectedLayer, dispatch } = useStudio();
  const [motionSubTab, setMotionSubTab] = useState<MotionSubTab>('animation');
  const activeTemplate = TEMPLATES[state.layout.templateId];

  return (
    <aside className="flex w-full flex-col border-t border-bolinus/20 bg-atrum lg:min-h-0 lg:w-[320px] lg:shrink-0 lg:border-l lg:border-t-0 xl:w-[340px]">
      {/* Header + Reset */}
      <div className="flex shrink-0 items-center justify-between border-b border-bolinus/20 px-4 py-2">
        <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-denario/80">
          Inspector
        </span>
        <button
          type="button"
          onClick={() => withViewTransition(() => dispatch({ type: 'RESET_STUDIO' }))}
          className="inline-flex items-center gap-1 rounded border border-bolinus/20 px-2 py-0.5 font-mono text-[11px] text-denario/70 transition-colors hover:border-bolinus hover:text-denario"
        >
          <RotateCcw className="h-3 w-3" />
          Reiniciar
        </button>
      </div>

      {/* D1 / D2 Mode Switcher Tabs */}
      <div className="grid shrink-0 grid-cols-2 gap-1 border-b border-bolinus/20 bg-atrum px-3 py-2">
        <button
          type="button"
          aria-pressed={activeTab === 'static'}
          onClick={() => dispatch({ type: 'SET_TAB', tab: 'static' })}
          className={`rounded border py-1.5 font-mono text-[11px] transition-colors ${
            activeTab === 'static'
              ? 'border-bolinus bg-ostrum font-bold text-denario'
              : 'border-bolinus/20 text-denario/70 hover:text-denario'
          }`}
        >
          Estático (D1)
        </button>
        <button
          type="button"
          aria-pressed={activeTab === 'motion'}
          onClick={() => dispatch({ type: 'SET_TAB', tab: 'motion' })}
          className={`rounded border py-1.5 font-mono text-[11px] transition-colors ${
            activeTab === 'motion'
              ? 'border-bolinus bg-ostrum font-bold text-denario'
              : 'border-bolinus/20 text-denario/70 hover:text-denario'
          }`}
        >
          Motion (D2)
        </button>
      </div>

      {/* Contextual Target Selector Bar */}
      {activeTab === 'static' ? (
        <div className="shrink-0 border-b border-bolinus/20 bg-atrum px-3 py-2">
          <div className="flex flex-wrap gap-1">
            {CONTEXT_TARGETS.map((item) => {
              const active = selectedLayer === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => dispatch({ type: 'SELECT_LAYER', layer: item.id })}
                  className={`rounded border px-2 py-1 font-mono text-[11px] transition-colors ${
                    active
                      ? 'border-bolinus bg-ostrum font-bold text-denario'
                      : 'border-bolinus/20 bg-atrum text-denario/70 hover:border-bolinus/40 hover:text-denario'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
          <p className="mt-1.5 font-mono text-[11px] text-bolinus">
            {TARGET_TITLES[selectedLayer]}
            {selectedLayer === 'canvas' ? ` · ${activeTemplate.name}` : ''}
          </p>
        </div>
      ) : (
        <div className="grid shrink-0 grid-cols-4 gap-1 border-b border-bolinus/20 bg-atrum px-3 py-2">
          {MOTION_TABS.map((tab) => {
            const active = motionSubTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-pressed={active}
                onClick={() => setMotionSubTab(tab.id)}
                className={`rounded border py-1 font-mono text-[11px] transition-colors ${
                  active
                    ? 'border-bolinus bg-ostrum font-bold text-denario'
                    : 'border-bolinus/20 text-denario/70 hover:text-denario'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      )}

      {/* Contextual Inspector Body */}
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-3">
        {activeTab === 'static' ? (
          <>
            {selectedLayer === 'canvas' && (
              <div className="space-y-4">
                <section className="space-y-2 border-b border-bolinus/20 pb-4">
                  <h3 className="font-mono text-[11px] font-bold uppercase tracking-wider text-denario/80">
                    Paleta cromática
                  </h3>
                  <PaletteSection />
                </section>
                <section className="space-y-2 border-b border-bolinus/20 pb-4">
                  <h3 className="font-mono text-[11px] font-bold uppercase tracking-wider text-denario/80">
                    Ajustes de texto de plantilla
                  </h3>
                  <LayoutSection mode="text" />
                </section>
                <section className="space-y-2">
                  <h3 className="font-mono text-[11px] font-bold uppercase tracking-wider text-denario/80">
                    Diagramación y retículas
                  </h3>
                  <EditorialGridSection />
                </section>
              </div>
            )}

            {selectedLayer === 'resource' && (
              <div className="space-y-4">
                <section className="space-y-2 border-b border-bolinus/20 pb-4">
                  <h3 className="font-mono text-[11px] font-bold uppercase tracking-wider text-denario/80">
                    Recurso y estilo
                  </h3>
                  <MosaicSection />
                </section>
                <section className="space-y-2">
                  <h3 className="font-mono text-[11px] font-bold uppercase tracking-wider text-denario/80">
                    Tamaño y posición del recurso
                  </h3>
                  <LayoutSection mode="resource" />
                </section>
              </div>
            )}

            {selectedLayer === 'glow' && <GlowSection />}

            {selectedLayer === 'text' && (
              <div className="space-y-4">
                <section className="space-y-2 border-b border-bolinus/20 pb-4">
                  <h3 className="font-mono text-[11px] font-bold uppercase tracking-wider text-denario/80">
                    Contenido de texto
                  </h3>
                  <TextEngineSection />
                </section>
                <section className="space-y-2 border-b border-bolinus/20 pb-4">
                  <h3 className="font-mono text-[11px] font-bold uppercase tracking-wider text-denario/80">
                    Alineación vertical, ancho y tamaño
                  </h3>
                  <LayoutSection mode="text" />
                </section>
                <section className="space-y-2">
                  <h3 className="font-mono text-[11px] font-bold uppercase tracking-wider text-denario/80">
                    Retícula de apoyo
                  </h3>
                  <EditorialGridSection />
                </section>
              </div>
            )}

            {selectedLayer === 'brandMark' && <BrandMarkSection />}

            {selectedLayer === 'media' && <MediaSlotSection />}

            {selectedLayer === 'background' && <PaletteSection />}
          </>
        ) : (
          <>
            {motionSubTab === 'animation' && (
              <MotionSection onStartVideoExport={onStartVideoExport} />
            )}
            {motionSubTab === 'palette' && <PaletteSection />}
            {motionSubTab === 'resource' && (
              <div className="space-y-4">
                <MosaicSection />
                <div className="border-t border-bolinus/20 pt-3">
                  <LayoutSection mode="resource" />
                </div>
              </div>
            )}
            {motionSubTab === 'glow' && <GlowSection />}
          </>
        )}
      </div>
    </aside>
  );
};
