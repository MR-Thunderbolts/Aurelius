import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { getBrandMarkImage } from '@/lib/brandAssets';
import { BRAND_COLORS } from '@/lib/brandTokens';
import { canvasEngine } from '@/lib/canvasEngine';
import { evaluateAccentContrast } from '@/lib/contrast';
import { ensureBrandFontsReady } from '@/lib/fonts';
import { CANVAS_PRESETS } from '@/lib/presets';
import {
  loadResourceLuminance,
  type ResourceLuminanceMap,
} from '@/lib/resourceLoader';
import { useStudio } from '@/store/StudioContext';

const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;

export function useAureliusMotionEngine(
  canvasRef: React.RefObject<HTMLCanvasElement | null>
): void {
  const {
    state,
    activeTab,
    isPlaying,
    currentFrame,
    showGuides,
    editorialGrid,
    loadedImage,
    fontsReady,
    dispatch,
  } = useStudio();

  const [resourceLuma, setResourceLuma] = useState<ResourceLuminanceMap | null>(null);
  const [brandMarkImg, setBrandMarkImg] = useState<HTMLImageElement | null>(null);
  const frameRef = useRef(currentFrame);
  frameRef.current = currentFrame;

  const totalFrames = Math.max(
    2,
    Math.round(state.motion.durationSec * state.motion.fps)
  );

  // 1. Preload Google Fonts once
  useEffect(() => {
    let active = true;
    ensureBrandFontsReady().then((ready) => {
      if (active) {
        dispatch({ type: 'SET_FONTS_READY', ready });
      }
    });
    return () => {
      active = false;
    };
  }, [dispatch]);

  // 2. Preload Architectural Luminance Map whenever selected resource changes
  useEffect(() => {
    let active = true;
    loadResourceLuminance(state.mosaic.resource).then((map) => {
      if (active) setResourceLuma(map);
    });
    return () => {
      active = false;
    };
  }, [state.mosaic.resource]);

  // 3. Preload Official Brand Mark SVG whenever variant or palette changes
  useEffect(() => {
    let active = true;
    const contrast = evaluateAccentContrast(state.mode, state.accent);
    const markHex = BRAND_COLORS[contrast.brandMarkToken].hex;
    getBrandMarkImage(state.brandMark.variant, markHex).then((img) => {
      if (active) setBrandMarkImg(img);
    });
    return () => {
      active = false;
    };
  }, [state.brandMark.variant, state.mode, state.accent]);

  // 4. Synchronous paint before browser captures View Transition snapshots
  useIsomorphicLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const preset = CANVAS_PRESETS[state.presetId];
    const dpr = Math.min(2, Math.max(1, typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1));
    const targetW = preset.width * dpr;
    const targetH = preset.height * dpr;

    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    if (activeTab === 'motion' && isPlaying) {
      return;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvasEngine.renderFrame(
      ctx,
      state,
      activeTab === 'motion' ? currentFrame : 0,
      activeTab === 'motion' ? totalFrames : 1,
      loadedImage,
      brandMarkImg,
      resourceLuma,
      {
        scale: dpr,
        includeGuides: showGuides,
        editorialGrid,
        isAnimated: activeTab === 'motion',
      }
    );
  }, [
    canvasRef,
    state,
    activeTab,
    isPlaying,
    currentFrame,
    totalFrames,
    showGuides,
    editorialGrid,
    loadedImage,
    brandMarkImg,
    resourceLuma,
    fontsReady,
  ]);

  // 5. Real-time 60/30 FPS Animation Loop in Motion Mode
  useEffect(() => {
    if (activeTab !== 'motion' || !isPlaying) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(2, Math.max(1, typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1));
    let rafId = 0;
    let lastTime = performance.now();
    let localFrame = frameRef.current;
    let accumulatorMs = 0;
    const stepMs = 1000 / state.motion.fps;

    const tick = (now: number) => {
      const dt = Math.min(100, now - lastTime);
      lastTime = now;
      accumulatorMs += dt;

      if (accumulatorMs >= stepMs) {
        const steps = Math.floor(accumulatorMs / stepMs);
        accumulatorMs -= steps * stepMs;
        localFrame += steps;

        if (localFrame >= totalFrames) {
          if (state.motion.loop) {
            localFrame = localFrame % totalFrames;
          } else {
            localFrame = totalFrames - 1;
            dispatch({ type: 'SET_FRAME', frame: localFrame });
            dispatch({ type: 'SET_PLAYING', playing: false });
            return;
          }
        }
        dispatch({ type: 'SET_FRAME', frame: localFrame });
      }

      canvasEngine.renderFrame(
        ctx,
        state,
        localFrame,
        totalFrames,
        loadedImage,
        brandMarkImg,
        resourceLuma,
        {
          scale: dpr,
          includeGuides: showGuides,
          editorialGrid,
          isAnimated: true,
        }
      );

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [
    activeTab,
    isPlaying,
    canvasRef,
    state,
    totalFrames,
    loadedImage,
    brandMarkImg,
    resourceLuma,
    showGuides,
    editorialGrid,
    dispatch,
  ]);
}
