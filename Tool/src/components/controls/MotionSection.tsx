import React from 'react';
import { Film, Sparkles } from 'lucide-react';
import { useStudio } from '@/store/StudioContext';
import type {
  MotionEffect,
  SweepDirection,
  TextMotionMode,
  VideoFormat,
  VideoFps,
  VideoScale,
} from '@/types/studio';

interface MotionSectionProps {
  onStartVideoExport: () => void;
}

const EFFECTS: Array<{ value: MotionEffect; label: string; desc: string }> = [
  { value: 'marble-scan', label: 'Barrido lumínico', desc: 'Escáner sobre relieves' },
  { value: 'matrix-pulse', label: 'Pulso atómico', desc: 'Respiración de nodos' },
  { value: 'cosmic-dissolve', label: 'Disolución', desc: 'Ondas radiales cinéticas' },
];

const TEXT_MODES: Array<{ value: TextMotionMode; label: string }> = [
  { value: 'typewriter', label: 'Terminal _' },
  { value: 'fade-stagger', label: 'Aparición' },
  { value: 'static', label: 'Estático' },
];

export const MotionSection: React.FC<MotionSectionProps> = ({ onStartVideoExport }) => {
  const { state, fontsReady, isExporting, dispatch } = useStudio();
  const {
    effect,
    durationSec,
    effectCycleSec,
    effectLoop,
    textRevealSec,
    textLoop,
    sweepSpeed,
    sweepDirection,
    glowIntensity,
    silverSparkle,
    textMotion,
    fps,
    format,
    exportScale,
  } = state.motion;

  return (
    <div className="space-y-4">
      {/* Effect Selector */}
      <section className="space-y-2.5 border-b border-bolinus/20 pb-4">
        <div className="flex items-center justify-between">
          <h2 className="font-mono text-[11px] font-bold uppercase tracking-wider text-denario/80">
            Efecto de movimiento
          </h2>
          <Sparkles className="h-3.5 w-3.5 text-aureo" />
        </div>

        <div className="space-y-1.5">
          {EFFECTS.map((item) => {
            const active = effect === item.value;
            return (
              <button
                key={item.value}
                type="button"
                aria-pressed={active}
                onClick={() => dispatch({ type: 'UPDATE_MOTION', patch: { effect: item.value } })}
                className={`flex w-full items-center justify-between rounded border px-2.5 py-2 text-left transition-colors ${
                  active
                    ? 'border-bolinus bg-ostrum text-denario'
                    : 'border-bolinus/20 bg-atrum text-denario/80 hover:border-bolinus/40'
                }`}
              >
                <span className="font-sans text-xs font-bold">{item.label}</span>
                <span className="font-mono text-[11px] text-denario/60">{item.desc}</span>
              </button>
            );
          })}
        </div>

        {effect === 'marble-scan' && (
          <div className="space-y-1 pt-1">
            <span className="block font-mono text-[11px] text-denario/60">Dirección de barrido</span>
            <div className="grid grid-cols-2 gap-1.5">
              {(['vertical', 'horizontal'] as SweepDirection[]).map((dir) => {
                const active = sweepDirection === dir;
                return (
                  <button
                    key={dir}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      dispatch({ type: 'UPDATE_MOTION', patch: { sweepDirection: dir } })
                    }
                    className={`rounded border py-1 font-mono text-[11px] capitalize transition-colors ${
                      active
                        ? 'border-bolinus bg-ostrum font-bold text-denario'
                        : 'border-bolinus/20 bg-atrum text-denario/60 hover:text-denario'
                    }`}
                  >
                    {dir === 'vertical' ? 'Vertical' : 'Horizontal'}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Parametric Timing & Glow Sliders */}
      <section className="space-y-3 border-b border-bolinus/20 pb-4">
        <h2 className="font-mono text-[11px] font-bold uppercase tracking-wider text-denario/80">
          Ritmo y luminancia
        </h2>

        <div className="space-y-1.5">
          <div className="space-y-1">
            <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
              <span className="text-denario/80">Duración total</span>
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  min={1}
                  max={60}
                  step={0.5}
                  value={durationSec}
                  aria-label="Duración total en segundos"
                  onChange={(e) => {
                    const val = parseFloat(e.target.value);
                    if (Number.isFinite(val)) {
                      dispatch({ type: 'UPDATE_MOTION', patch: { durationSec: val } });
                    }
                  }}
                  className="w-14 rounded border border-bolinus/30 bg-atrum px-1.5 py-0.5 text-right font-mono text-[11px] font-bold text-bolinus focus:border-bolinus focus:outline-none"
                />
                <span className="font-bold text-bolinus">s</span>
              </div>
            </div>
            <input
              type="range"
              min={1.0}
              max={60.0}
              step={0.5}
              value={durationSec}
              aria-label="Control deslizante de duración total"
              onChange={(e) =>
                dispatch({ type: 'UPDATE_MOTION', patch: { durationSec: Number(e.target.value) } })
              }
              className="w-full"
            />
          </div>
          <div className="grid grid-cols-5 gap-1">
            {[4, 8, 15, 20, 30].map((sec) => {
              const active = Math.abs(durationSec - sec) < 0.05;
              return (
                <button
                  key={sec}
                  type="button"
                  aria-pressed={active}
                  onClick={() =>
                    dispatch({ type: 'UPDATE_MOTION', patch: { durationSec: sec } })
                  }
                  className={`rounded border py-1 font-mono text-[11px] transition-colors ${
                    active
                      ? 'border-bolinus bg-ostrum font-bold text-denario'
                      : 'border-bolinus/20 bg-atrum text-denario/70 hover:text-denario'
                  }`}
                >
                  {sec}s
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2 rounded border border-bolinus/20 bg-atrum/60 p-2.5">
          <label className="block space-y-1">
            <div className="flex justify-between font-mono text-[11px]">
              <span className="text-denario/80">Ciclo del efecto</span>
              <span className="font-bold text-bolinus">{effectCycleSec.toFixed(1)}s</span>
            </div>
            <input
              type="range"
              min={1.0}
              max={15.0}
              step={0.5}
              value={effectCycleSec}
              onChange={(e) =>
                dispatch({
                  type: 'UPDATE_MOTION',
                  patch: { effectCycleSec: Number(e.target.value) },
                })
              }
              className="w-full"
            />
          </label>

          <div className="space-y-1">
            <span className="block font-mono text-[11px] text-denario/60">
              Repetición del efecto
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              {[
                { value: true, label: 'En loop' },
                { value: false, label: 'Una vez' },
              ].map((opt) => {
                const active = effectLoop === opt.value;
                return (
                  <button
                    key={String(opt.value)}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      dispatch({
                        type: 'UPDATE_MOTION',
                        patch: { effectLoop: opt.value },
                      })
                    }
                    className={`rounded border py-1 font-mono text-[11px] transition-colors ${
                      active
                        ? 'border-bolinus bg-ostrum font-bold text-denario'
                        : 'border-bolinus/20 bg-atrum text-denario/70 hover:text-denario'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <label className="block space-y-1">
          <div className="flex justify-between font-mono text-[11px]">
            <span className="text-denario/80">Velocidad de barrido</span>
            <span className="font-bold text-bolinus">{sweepSpeed.toFixed(1)}×</span>
          </div>
          <input
            type="range"
            min={0.5}
            max={2.5}
            step={0.5}
            value={sweepSpeed}
            onChange={(e) =>
              dispatch({ type: 'UPDATE_MOTION', patch: { sweepSpeed: Number(e.target.value) } })
            }
            className="w-full"
          />
        </label>

        <label className="block space-y-1">
          <div className="flex justify-between font-mono text-[11px]">
            <span className="text-denario/80">Resplandor</span>
            <span className="font-bold text-bolinus">{glowIntensity}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={glowIntensity}
            onChange={(e) =>
              dispatch({ type: 'UPDATE_MOTION', patch: { glowIntensity: Number(e.target.value) } })
            }
            className="w-full"
          />
        </label>

        <label className="block space-y-1">
          <div className="flex justify-between font-mono text-[11px]">
            <span className="text-denario/80">Destellos plateados</span>
            <span className="font-bold text-denario">{silverSparkle}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={50}
            value={silverSparkle}
            onChange={(e) =>
              dispatch({ type: 'UPDATE_MOTION', patch: { silverSparkle: Number(e.target.value) } })
            }
            className="w-full"
          />
        </label>
      </section>

      {/* Text Animation Mode */}
      <section className="space-y-2 border-b border-bolinus/20 pb-4">
        <h2 className="font-mono text-[11px] font-bold uppercase tracking-wider text-denario/80">
          Animación de texto
        </h2>
        <div className="grid grid-cols-3 gap-1.5">
          {TEXT_MODES.map((m) => {
            const active = textMotion === m.value;
            return (
              <button
                key={m.value}
                type="button"
                aria-pressed={active}
                onClick={() => dispatch({ type: 'UPDATE_MOTION', patch: { textMotion: m.value } })}
                className={`rounded border px-1.5 py-1.5 font-mono text-[11px] transition-colors ${
                  active
                    ? 'border-bolinus bg-ostrum font-bold text-denario'
                    : 'border-bolinus/20 bg-atrum text-denario/70 hover:text-denario'
                }`}
              >
                {m.label}
              </button>
            );
          })}
        </div>

        {textMotion !== 'static' && (
          <div className="space-y-2.5 pt-1">
            <label className="block space-y-1">
              <div className="flex justify-between font-mono text-[11px]">
                <span className="text-denario/80">Duración de entrada</span>
                <span className="font-bold text-bolinus">{textRevealSec.toFixed(1)}s</span>
              </div>
              <input
                type="range"
                min={0.4}
                max={6.0}
                step={0.2}
                value={textRevealSec}
                onChange={(e) =>
                  dispatch({
                    type: 'UPDATE_MOTION',
                    patch: { textRevealSec: Number(e.target.value) },
                  })
                }
                className="w-full"
              />
            </label>

            <div className="space-y-1.5">
              <span className="block font-mono text-[11px] text-denario/60">
                Repetición del texto
              </span>
            <div className="grid grid-cols-2 gap-1.5">
              {[
                { value: false, label: 'Una vez (fijo)' },
                { value: true, label: 'Repetir en ciclo' },
              ].map((opt) => {
                const active = textLoop === opt.value;
                return (
                  <button
                    key={String(opt.value)}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      dispatch({
                        type: 'UPDATE_MOTION',
                        patch: { textLoop: opt.value },
                      })
                    }
                    className={`rounded border py-1 font-mono text-[11px] transition-colors ${
                      active
                        ? 'border-bolinus bg-ostrum font-bold text-denario'
                        : 'border-bolinus/20 bg-atrum text-denario/70 hover:text-denario'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
            <p className="font-mono text-[11px] text-denario/60">
              {textLoop
                ? 'El texto vuelve a aparecer en cada ciclo del efecto.'
                : 'El texto entra una vez y se mantiene fijo mientras el fondo sigue en loop.'}
            </p>
            </div>
          </div>
        )}
      </section>

      {/* Export Video Settings */}
      <section className="space-y-3">
        <h2 className="font-mono text-[11px] font-bold uppercase tracking-wider text-denario/80">
          Salida de video
        </h2>

        <div className="grid grid-cols-2 gap-1.5">
          {(['mp4', 'webm'] as VideoFormat[]).map((fmt) => {
            const active = format === fmt;
            return (
              <button
                key={fmt}
                type="button"
                aria-pressed={active}
                onClick={() => dispatch({ type: 'UPDATE_MOTION', patch: { format: fmt } })}
                className={`rounded border py-1.5 font-mono text-xs uppercase transition-colors ${
                  active
                    ? 'border-bolinus bg-ostrum font-bold text-denario'
                    : 'border-bolinus/20 bg-atrum text-denario/70 hover:text-denario'
                }`}
              >
                {fmt === 'mp4' ? 'MP4 (H.264)' : 'WebM (VP9)'}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="grid grid-cols-2 gap-1">
            {([30, 60] as VideoFps[]).map((f) => {
              const active = fps === f;
              return (
                <button
                  key={f}
                  type="button"
                  aria-pressed={active}
                  onClick={() => dispatch({ type: 'UPDATE_MOTION', patch: { fps: f } })}
                  className={`rounded border py-1 font-mono text-[11px] transition-colors ${
                    active
                      ? 'border-bolinus bg-ostrum font-bold text-denario'
                      : 'border-bolinus/20 bg-atrum text-denario/70'
                  }`}
                >
                  {f} FPS
                </button>
              );
            })}
          </div>
          <div className="grid grid-cols-2 gap-1">
            {([1, 2] as VideoScale[]).map((s) => {
              const active = exportScale === s;
              return (
                <button
                  key={s}
                  type="button"
                  aria-pressed={active}
                  onClick={() => dispatch({ type: 'UPDATE_MOTION', patch: { exportScale: s } })}
                  className={`rounded border py-1 font-mono text-[11px] transition-colors ${
                    active
                      ? 'border-bolinus bg-ostrum font-bold text-denario'
                      : 'border-bolinus/20 bg-atrum text-denario/70'
                  }`}
                >
                  @{s}x
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          disabled={!fontsReady || isExporting}
          onClick={onStartVideoExport}
          className="flex w-full items-center justify-center gap-2 rounded border border-bolinus bg-ostrum px-3 py-2.5 font-mono text-xs font-bold text-denario transition-colors hover:bg-bolinus hover:text-atrum disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Film className="h-4 w-4" />
          {!fontsReady
            ? 'Cargando fuentes…'
            : isExporting
            ? 'Renderizando video…'
            : 'Exportar video'}
        </button>
      </section>
    </div>
  );
};
