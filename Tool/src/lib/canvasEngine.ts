import {
  BRAND_MARK_SPECS,
  getBrandMarkImage,
  getBrandMarkSafePadding,
} from '@/lib/brandAssets';
import {
  BRAND_COLORS,
  quantizeTonalOpacity,
  rgbaToken,
} from '@/lib/brandTokens';
import { evaluateAccentContrast } from '@/lib/contrast';
import { ensureBrandFontsReady } from '@/lib/fonts';
import {
  animateMetricString,
  computeMotionSample,
  type MotionSample,
} from '@/lib/motionEngine';
import {
  CANVAS_PRESETS,
  LINKEDIN_AVATAR_ZONES,
  STORY_UI_ZONES,
} from '@/lib/presets';
import {
  loadResourceLuminance,
  sampleLuminance,
  type ResourceLuminanceMap,
} from '@/lib/resourceLoader';
import {
  computeTemplateLayout,
  getContentBox,
  type Rect,
  type TemplateLayout,
} from '@/lib/templates';
import type {
  BrandColorToken,
  BrandMarkPosition,
  BrandMarkVariant,
  EditorialGridId,
  FadeDirection,
  PresetId,
  StudioState,
  TextSize,
} from '@/types/studio';

export interface RenderOptions {
  scale: number;
  includeGuides: boolean;
  editorialGrid?: EditorialGridId;
  isAnimated?: boolean;
}

function hash2D(gx: number, gy: number, seed: number): number {
  let h = (gx * 374761393 + gy * 668265263 + seed * 1442695041) | 0;
  h = (h ^ (h >>> 13)) * 1274126177;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function rectsOverlap(a: Rect, b: Rect): boolean {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

function computeFadeFactor(
  nx: number,
  ny: number,
  fadingPct: number,
  direction: FadeDirection
): number {
  const strength = fadingPct / 100;
  if (strength <= 0.001) return 1;

  let positional = 1;
  switch (direction) {
    case 'left':
      positional = nx;
      break;
    case 'right':
      positional = 1 - nx;
      break;
    case 'bottom':
      positional = 1 - ny;
      break;
    case 'radial': {
      const dx = nx - 0.5;
      const dy = ny - 0.5;
      const dist = Math.sqrt(dx * dx + dy * dy) / 0.7071;
      positional = 1 - clamp01(dist);
      break;
    }
  }

  const eased = Math.pow(clamp01(positional), 1.15);
  return 1 - strength + strength * eased;
}

function computeProceduralColumnFallback(
  u: number,
  v: number,
  flutes = 12
): number {
  if (u < 0 || u > 1 || v < 0 || v > 1) return 0;
  const cx = Math.abs(u - 0.5) * 2;
  const isCapital = v < 0.14;
  const isBase = v > 0.9;
  const halfW = isCapital ? 0.88 - v * 1.6 : isBase ? 0.66 + (v - 0.9) * 2.2 : 0.6;
  if (cx > halfW) return 0;
  const norm = cx / halfW;
  const flute = isCapital || isBase ? 0.95 : 0.55 + 0.45 * Math.cos(norm * Math.PI * flutes);
  const cyl = Math.sqrt(Math.max(0, 1 - norm * norm * 0.72));
  return clamp01(flute * cyl);
}

function measureTrackedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  trackingEm: number
): number {
  if (!text) return 0;
  const fontSizeMatch = ctx.font.match(/(\d+(?:\.\d+)?)px/);
  const fontSize = fontSizeMatch ? parseFloat(fontSizeMatch[1]) : 16;
  const letterSpacingPx = fontSize * trackingEm;

  if (Math.abs(letterSpacingPx) < 0.01) {
    return ctx.measureText(text).width;
  }

  let total = 0;
  for (let i = 0; i < text.length; i++) {
    total += ctx.measureText(text[i]).width;
    if (i < text.length - 1) total += letterSpacingPx;
  }
  return total;
}

function drawTrackedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  trackingEm: number
): void {
  if (!text) return;
  const fontSizeMatch = ctx.font.match(/(\d+(?:\.\d+)?)px/);
  const fontSize = fontSizeMatch ? parseFloat(fontSizeMatch[1]) : 16;
  const letterSpacingPx = fontSize * trackingEm;

  if (Math.abs(letterSpacingPx) < 0.01) {
    ctx.fillText(text, x, y);
    return;
  }

  let cursorX = x;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    ctx.fillText(ch, cursorX, y);
    cursorX += ctx.measureText(ch).width + letterSpacingPx;
  }
}

function wrapTrackedLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  trackingEm: number
): string[] {
  const cleaned = text.trim();
  if (!cleaned) return [];

  const paragraphs = cleaned.split(/\n+/);
  const lines: string[] = [];

  for (const para of paragraphs) {
    const words = para.trim().split(/\s+/);
    let currentLine = '';

    for (const word of words) {
      const candidate = currentLine ? `${currentLine} ${word}` : word;
      if (measureTrackedText(ctx, candidate, trackingEm) <= maxWidth) {
        currentLine = candidate;
      } else {
        if (currentLine) {
          lines.push(currentLine);
          currentLine = word;
        } else {
          lines.push(word);
          currentLine = '';
        }
      }
    }
    if (currentLine) lines.push(currentLine);
  }

  return lines;
}

const TEXT_SIZE_FACTOR: Record<TextSize, number> = {
  S: 0.85,
  M: 1.0,
  L: 1.18,
};

interface ResourceSlot {
  x: number;
  y: number;
  width: number;
  height: number;
  opacityMul: number;
}

export class AureliusCanvasEngine {
  public async renderWithAssets(
    ctx: CanvasRenderingContext2D,
    state: StudioState,
    loadedImage: HTMLImageElement | null,
    options: RenderOptions,
    frameIndex = 0,
    totalFrames = 1
  ): Promise<void> {
    const contrast = evaluateAccentContrast(state.mode, state.accent);
    const markHex = BRAND_COLORS[contrast.brandMarkToken].hex;
    const [brandMarkImg, resourceLuma] = await Promise.all([
      getBrandMarkImage(state.brandMark.variant, markHex),
      loadResourceLuminance(state.mosaic.resource),
    ]);
    this.renderFrame(
      ctx,
      state,
      frameIndex,
      totalFrames,
      loadedImage,
      brandMarkImg,
      resourceLuma,
      options
    );
  }

  public renderFrame(
    ctx: CanvasRenderingContext2D,
    state: StudioState,
    frameIndex: number,
    totalFrames: number,
    loadedImage: HTMLImageElement | null,
    brandMarkImg: HTMLImageElement | null,
    resourceLuma: ResourceLuminanceMap | null,
    options: RenderOptions
  ): void {
    const preset = CANVAS_PRESETS[state.presetId];
    const { width, height, safeMargin } = preset;
    const contrast = evaluateAccentContrast(state.mode, state.accent);
    const motionSample = computeMotionSample(
      frameIndex,
      totalFrames,
      state.motion,
      Boolean(options.isAnimated)
    );
    const tpl = computeTemplateLayout(state, preset);

    ctx.save();
    ctx.scale(options.scale, options.scale);

    // 1. Base Fill (canonical Background layer)
    ctx.fillStyle = BRAND_COLORS[contrast.baseToken].hex;
    ctx.fillRect(0, 0, width, height);

    // Precompute Brand Mark Rect and collision-adjusted Text Box
    const markBox = state.layers.visibility.brandMark
      ? this.computeBrandMarkRect(
          state.brandMark.variant,
          state.brandMark.position,
          state.brandMark.scale,
          brandMarkImg,
          width,
          height,
          safeMargin,
          state.presetId
        )
      : null;

    const adjustedTextBox: Rect = { ...tpl.textBox };
    if (markBox && rectsOverlap(markBox, adjustedTextBox)) {
      if (markBox.y < adjustedTextBox.y + adjustedTextBox.height / 2) {
        const nextY = markBox.y + markBox.height + 24;
        const delta = nextY - adjustedTextBox.y;
        adjustedTextBox.y = nextY;
        adjustedTextBox.height = Math.max(120, adjustedTextBox.height - delta);
      } else {
        adjustedTextBox.height = Math.max(120, markBox.y - 24 - adjustedTextBox.y);
      }
    }

    // 2. Render movable layers from bottommost to topmost
    const renderOrder = [...state.layers.order].reverse();
    for (let i = 0; i < renderOrder.length; i++) {
      const layerId = renderOrder[i];
      if (!state.layers.visibility[layerId]) continue;

      switch (layerId) {
        case 'glow': {
          const activeGlow = motionSample.isAnimated
            ? state.motion.glowIntensity
            : state.glow.intensity;
          if (state.glow.enabled && activeGlow > 0) {
            this.drawAmbientGlow(
              ctx,
              state,
              tpl.resourceBox,
              width,
              height,
              activeGlow,
              contrast.glowToken,
              motionSample
            );
          }
          break;
        }
        case 'resource': {
          this.drawArchitecturalResourceLayer(
            ctx,
            state,
            tpl,
            width,
            height,
            contrast,
            resourceLuma,
            motionSample
          );
          const resIdx = state.layers.order.indexOf('resource');
          const txtIdx = state.layers.order.indexOf('text');
          const resourceBelowText = resIdx === -1 || txtIdx === -1 || resIdx > txtIdx;
          if (tpl.scrim !== 'none' && resourceBelowText) {
            this.drawScrim(ctx, tpl, width, height, contrast.baseToken);
          }
          break;
        }
        case 'media': {
          if (state.media.hasImage && loadedImage) {
            this.drawMediaSlot(
              ctx,
              state,
              loadedImage,
              tpl.mediaBox,
              contrast.graphicAccentToken
            );
          } else if (state.layout.templateId === 'foto' && options.includeGuides) {
            this.drawFotoPlaceholder(ctx, tpl.mediaBox);
          }
          break;
        }
        case 'text': {
          if (state.text.enabled) {
            this.drawTypographyLayer(
              ctx,
              state,
              adjustedTextBox,
              contrast,
              motionSample,
              tpl
            );
          }
          break;
        }
        case 'brandMark': {
          if (markBox && brandMarkImg) {
            ctx.drawImage(
              brandMarkImg,
              markBox.x,
              markBox.y,
              markBox.width,
              markBox.height
            );
          }
          break;
        }
      }
    }

    // 3. Non-exportable Context Guides Overlay
    if (options.includeGuides) {
      this.drawGuidesOverlay(
        ctx,
        state,
        width,
        height,
        safeMargin,
        markBox,
        tpl.resourceBox,
        adjustedTextBox,
        options.editorialGrid ?? 'none'
      );
    }

    ctx.restore();
  }

  private drawAmbientGlow(
    ctx: CanvasRenderingContext2D,
    state: StudioState,
    resourceBox: Rect,
    width: number,
    height: number,
    glowIntensity: number,
    defaultGlowToken: BrandColorToken,
    motionSample: MotionSample
  ): void {
    const cx = state.glow.followResource
      ? resourceBox.x + resourceBox.width / 2
      : width / 2 + (state.glow.offsetX * width) / 100;
    const cy = state.glow.followResource
      ? resourceBox.y + resourceBox.height / 2
      : height / 2 + (state.glow.offsetY * height) / 100;

    const pulseMod = motionSample.isAnimated
      ? 0.88 + 0.12 * Math.sin(motionSample.pulsePhase)
      : 1;
    const radius = Math.max(width, height) * (state.glow.size / 100) * pulseMod;
    const alpha = (glowIntensity / 100) * (state.mode === 'dark' ? 0.38 : 0.18);

    const token: BrandColorToken =
      state.glow.colorToken === 'auto' ? defaultGlowToken : state.glow.colorToken;
    const [r, g, b] = BRAND_COLORS[token].rgb;
    const grad = ctx.createRadialGradient(cx, cy, radius * 0.05, cx, cy, radius);
    grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`);
    grad.addColorStop(0.55, `rgba(${r}, ${g}, ${b}, ${(alpha * 0.38).toFixed(3)})`);
    grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);

    ctx.save();
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  private getAspectPreservingSlots(
    state: StudioState,
    B: Rect,
    resourceLuma: ResourceLuminanceMap | null
  ): ResourceSlot[] {
    const { resource, columns } = state.mosaic;
    const flip = state.layout.resourceFlip;
    const a = resourceLuma ? resourceLuma.width / Math.max(1, resourceLuma.height) : 0.36;

    if (resource === 'roman-column') {
      const n = columns;
      const spread = n === 1 ? 1 : 0.28 + (state.mosaic.columnGap / 100) * 0.72;
      const span = B.width * spread;
      const groupCenterX = B.x + B.width / 2;
      const startX = groupCenterX - span / 2;
      const slots: ResourceSlot[] = [];
      for (let i = 0; i < n; i++) {
        const depthIdx = flip ? n - 1 - i : i;
        const depth = n === 1 ? 1 : 0.7 + (0.3 * depthIdx) / (n - 1);
        let h = B.height * depth;
        let w = h * a;
        const maxColW = (B.width / n) * 1.15;
        if (w > maxColW) {
          w = maxColW;
          h = w / a;
        }
        const cx = n === 1 ? groupCenterX : startX + (span * (i + 0.5)) / n;
        const x = cx - w / 2;
        const y = B.y + B.height - h;
        const opacityMul = n === 1 ? 1 : 0.62 + (0.38 * depthIdx) / (n - 1);
        slots.push({ x, y, width: w, height: h, opacityMul });
      }
      return slots;
    }

    // Contain-fit for arch or bust
    const h = Math.min(B.height, B.width / a);
    const w = h * a;
    return [
      {
        x: B.x + (B.width - w) / 2,
        y: B.y + B.height - h,
        width: w,
        height: h,
        opacityMul: 1,
      },
    ];
  }

  private drawArchitecturalResourceLayer(
    ctx: CanvasRenderingContext2D,
    state: StudioState,
    tpl: TemplateLayout,
    width: number,
    height: number,
    contrast: ReturnType<typeof evaluateAccentContrast>,
    resourceLuma: ResourceLuminanceMap | null,
    motionSample: MotionSample
  ): void {
    const { resource, density, mosaicTone, fading, fadeDirection, seed } = state.mosaic;
    if (density <= 0) return;

    const densityNorm = density / 100;
    const baseStep = Math.round(28 - densityNorm * 20);
    const step =
      state.presetId === 'linkedin-banner'
        ? Math.max(6, Math.round(baseStep * 0.75))
        : Math.max(7, baseStep);
    const maxRadius = resource === 'digital-wave' ? step * 0.54 : step * 0.48;

    const glowActive = state.glow.enabled && state.layers.visibility.glow;
    const glowPct = glowActive
      ? motionSample.isAnimated
        ? state.motion.glowIntensity
        : state.glow.intensity
      : 0;
    const sparklePct = motionSample.isAnimated
      ? state.motion.silverSparkle
      : state.mosaic.silverSparkle;

    const resIdx = state.layers.order.indexOf('resource');
    const txtIdx = state.layers.order.indexOf('text');
    const markIdx = state.layers.order.indexOf('brandMark');
    const isSuperimposed =
      (txtIdx !== -1 && resIdx < txtIdx) || (markIdx !== -1 && resIdx < markIdx);

    const colsCount = Math.ceil(width / step) + 1;
    const rowsCount = Math.ceil(height / step) + 1;

    const toneScale = isSuperimposed
      ? Math.max(0.85, mosaicTone / 100)
      : (mosaicTone / 100) * tpl.toneMul;
    const slots =
      resource === 'digital-wave'
        ? []
        : this.getAspectPreservingSlots(state, tpl.resourceBox, resourceLuma);

    const accentToken = contrast.graphicAccentToken;
    const shadowToken: BrandColorToken =
      state.mode === 'dark' ? 'ostrum' : accentToken;
    const highlightToken: BrandColorToken =
      state.mode === 'dark'
        ? 'denario'
        : accentToken === 'atrum'
        ? 'atrum'
        : 'ostrum';
    const flip = state.layout.resourceFlip;

    const shadowDots: Array<{ x: number; y: number; r: number }> = [];
    const regularBuckets: Record<20 | 40 | 60 | 80 | 100, Array<{ x: number; y: number; r: number }>> = {
      20: [],
      40: [],
      60: [],
      80: [],
      100: [],
    };
    const softHighlightDots: Array<{ x: number; y: number; r: number }> = [];
    const highlightDots: Array<{ x: number; y: number; r: number }> = [];
    const silverDots: Array<{ x: number; y: number; r: number }> = [];

    const seedPhase = (seed % 360) * (Math.PI / 180);
    const resCenterNx =
      resource === 'digital-wave'
        ? 0.55
        : (tpl.resourceBox.x + tpl.resourceBox.width * 0.5) / Math.max(1, width);
    const resCenterNy =
      resource === 'digital-wave'
        ? 0.5
        : (tpl.resourceBox.y + tpl.resourceBox.height * 0.5) / Math.max(1, height);
    const maxDim = Math.max(width, height);

    for (let gy = 0; gy < rowsCount; gy++) {
      const py = gy * step + step * 0.5;
      if (py > height + maxRadius) continue;
      const ny = py / height;

      for (let gx = 0; gx < colsCount; gx++) {
        const px = gx * step + step * 0.5;
        if (px > width + maxRadius) continue;
        const nx = px / width;

        const fade = computeFadeFactor(nx, ny, fading, fadeDirection);
        let energy = 0;

        if (resource === 'digital-wave') {
          // Coherent multi-octave organic ribbon waves inspired by Linkedin_Banner_v1.jpg
          const wx = flip ? 1 - nx : nx;
          const band1 = Math.sin(ny * Math.PI * 3.2 + wx * 2.4 + seedPhase);
          const band2 = Math.cos(ny * Math.PI * 5.8 - wx * 1.9 + seedPhase * 0.6);
          const band3 = Math.sin((ny * 0.7 + wx * 0.9) * Math.PI * 4.5 - seedPhase * 0.4);
          const ribbon = 0.52 + 0.26 * band1 + 0.14 * band2 + 0.08 * band3;
          const thresholdGate = clamp01((ribbon - (0.36 - densityNorm * 0.22)) / 0.58);
          energy = clamp01(thresholdGate * fade * (0.45 + 0.55 * densityNorm));
        } else {
          for (let s = 0; s < slots.length; s++) {
            const slot = slots[s];
            if (
              px < slot.x ||
              px > slot.x + slot.width ||
              py < slot.y ||
              py > slot.y + slot.height
            ) {
              continue;
            }
            let u = (px - slot.x) / slot.width;
            const v = (py - slot.y) / slot.height;
            if (flip) u = 1 - u;

            const luma = resourceLuma
              ? sampleLuminance(resourceLuma, u, v)
              : computeProceduralColumnFallback(u, v);

            const edgeFade = Math.min(1, u * 9, (1 - u) * 9, v * 12, (1 - v) * 8);
            const score = luma * slot.opacityMul * edgeFade;
            if (score > energy) energy = score;
          }
          energy *= fade;
        }

        if (energy < 0.04) continue;

        const noise = hash2D(gx, gy, seed);
        const dither = hash2D(gx + 31, gy + 17, seed + 7);

        let scanBoost = 0;
        if (motionSample.isAnimated) {
          if (state.motion.effect === 'marble-scan') {
            const perpPos = state.motion.sweepDirection === 'vertical' ? nx : ny;
            const organicOffset =
              Math.sin(perpPos * Math.PI * 2.2 + seedPhase) * 0.035 + (dither - 0.5) * 0.045;
            const axisPos = (state.motion.sweepDirection === 'vertical' ? ny : nx) + organicOffset;
            const signedDist = axisPos - motionSample.sweepPos;
            const sigma = signedDist < 0 ? 0.22 : 0.12;
            scanBoost =
              Math.exp(-(signedDist * signedDist) / (2 * sigma * sigma)) *
              motionSample.sweepEnvelope;
            energy = clamp01(energy * (1 + scanBoost * 0.2));
          } else if (state.motion.effect === 'matrix-pulse') {
            const wave = Math.sin(motionSample.pulsePhase + nx * 4.5 + ny * 3.5);
            const normWave = 0.5 + 0.5 * wave;
            energy = clamp01(energy * (0.78 + 0.28 * wave));
            scanBoost = Math.pow(normWave, 2.4) * 0.55;
          } else if (state.motion.effect === 'cosmic-dissolve') {
            const dx = ((nx - resCenterNx) * width) / maxDim;
            const dy = ((ny - resCenterNy) * height) / maxDim;
            const warp =
              0.085 * Math.sin(nx * 6.2 + motionSample.pulsePhase) +
              0.07 * Math.cos(ny * 5.4 - motionSample.pulsePhase) +
              (dither - 0.5) * 0.14;
            const rDist = Math.hypot(dx, dy) + warp;
            const wave = 0.5 + 0.5 * Math.sin(motionSample.pulsePhase - rDist * 7.2);
            const dissolve = Math.pow(wave, 1.8);
            energy = clamp01(energy * (0.42 + 0.68 * dissolve));
            scanBoost = Math.pow(wave, 2.6) * 0.85;
          }
        }

        const scanMod = resource === 'digital-wave' ? 1 : clamp01(energy * 2.4);
        scanBoost *= scanMod;

        const shaped = Math.pow(clamp01(energy), 0.72);
        const radius =
          maxRadius *
          (resource === 'digital-wave' ? 0.14 + 0.86 * shaped : 0.26 + 0.74 * shaped) *
          (1 + scanBoost * 0.26);
        if (radius < 0.9) continue;

        const sparkleThreshold = (sparklePct / 100) * (scanBoost > 0.25 ? 0.55 : 0.16);
        if (
          sparklePct > 0 &&
          energy > 0.42 &&
          noise < sparkleThreshold
        ) {
          silverDots.push({ x: px, y: py, r: Math.max(1.25, radius * 1.12) });
          continue;
        }

        const glowThreshold = 1.0 - (glowPct / 100) * 0.28;
        const isStaticPeak = resource !== 'digital-wave' && energy > glowThreshold;
        const coreProb = clamp01((scanBoost - 0.44) / 0.56);
        const softProb = clamp01((scanBoost - 0.12) / 0.68);
        if (isStaticPeak || dither < coreProb * coreProb) {
          highlightDots.push({ x: px, y: py, r: radius });
          continue;
        }
        if (dither < softProb * 0.85) {
          softHighlightDots.push({ x: px, y: py, r: radius });
          continue;
        }

        // Deep shadow tier for 3-tier sculpted relief
        if (resource !== 'digital-wave' && energy < 0.3 && !isSuperimposed) {
          shadowDots.push({ x: px, y: py, r: radius });
          continue;
        }

        // Strong readable midtones (60% / 80% / 100% scaled by mosaicTone)
        const boostedEnergy = clamp01(energy + scanBoost * 0.24);
        const baseMidAlpha =
          boostedEnergy > 0.62 ? 1.0 : boostedEnergy > 0.42 ? 0.85 : 0.65;
        const tonalAlpha = clamp01(baseMidAlpha * toneScale);
        const bucket = quantizeTonalOpacity(tonalAlpha);
        regularBuckets[bucket].push({ x: px, y: py, r: radius });
      }
    }

    // Shadow tier (Ostrum on dark, softer accent on light)
    if (shadowDots.length > 0) {
      const shadowOpacity = quantizeTonalOpacity(
        (state.mode === 'dark' ? 0.8 : 0.45) * toneScale
      );
      ctx.fillStyle = rgbaToken(shadowToken, shadowOpacity);
      ctx.beginPath();
      for (let i = 0; i < shadowDots.length; i++) {
        const d = shadowDots[i];
        ctx.moveTo(d.x + d.r, d.y);
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      }
      ctx.fill();
    }

    // Regular quantized buckets
    const tonalKeys: Array<20 | 40 | 60 | 80 | 100> = [20, 40, 60, 80, 100];
    for (const opacity of tonalKeys) {
      const dots = regularBuckets[opacity];
      if (dots.length === 0) continue;
      ctx.fillStyle = rgbaToken(accentToken, opacity);
      ctx.beginPath();
      for (let i = 0; i < dots.length; i++) {
        const d = dots[i];
        ctx.moveTo(d.x + d.r, d.y);
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      }
      ctx.fill();
    }

    // Feathered mid-highlight transition tier
    if (softHighlightDots.length > 0) {
      if (glowPct > 10 && state.mode === 'dark') {
        ctx.save();
        ctx.globalAlpha = (glowPct / 100) * 0.35;
        ctx.fillStyle = rgbaToken(contrast.glowToken, 20);
        ctx.beginPath();
        for (let i = 0; i < softHighlightDots.length; i++) {
          const d = softHighlightDots[i];
          const hr = d.r * 2.6;
          ctx.moveTo(d.x + hr, d.y);
          ctx.arc(d.x, d.y, hr, 0, Math.PI * 2);
        }
        ctx.fill();
        ctx.restore();
      }

      const softTone = quantizeTonalOpacity(
        isSuperimposed ? 0.8 : Math.max(0.4, toneScale * 0.72)
      );
      ctx.fillStyle = rgbaToken(highlightToken, softTone);
      ctx.beginPath();
      for (let i = 0; i < softHighlightDots.length; i++) {
        const d = softHighlightDots[i];
        ctx.moveTo(d.x + d.r, d.y);
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      }
      ctx.fill();
    }

    // Highlight dots with two-pass concentric diffused halo
    if (highlightDots.length > 0) {
      if (glowPct > 10 && state.mode === 'dark') {
        ctx.save();
        ctx.globalAlpha = (glowPct / 100) * 0.35;
        ctx.fillStyle = rgbaToken(contrast.glowToken, 20);
        ctx.beginPath();
        for (let i = 0; i < highlightDots.length; i++) {
          const d = highlightDots[i];
          const hr = d.r * 2.8;
          ctx.moveTo(d.x + hr, d.y);
          ctx.arc(d.x, d.y, hr, 0, Math.PI * 2);
        }
        ctx.fill();

        ctx.globalAlpha = (glowPct / 100) * 0.7;
        ctx.beginPath();
        for (let i = 0; i < highlightDots.length; i++) {
          const d = highlightDots[i];
          const hr = d.r * 1.75;
          ctx.moveTo(d.x + hr, d.y);
          ctx.arc(d.x, d.y, hr, 0, Math.PI * 2);
        }
        ctx.fill();
        ctx.restore();
      }

      const highlightTone = quantizeTonalOpacity(
        isSuperimposed ? 1.0 : Math.max(0.8, toneScale)
      );
      ctx.fillStyle = rgbaToken(highlightToken, highlightTone);
      ctx.beginPath();
      for (let i = 0; i < highlightDots.length; i++) {
        const d = highlightDots[i];
        ctx.moveTo(d.x + d.r, d.y);
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      }
      ctx.fill();
    }

    // Silver crystalline micro-sparkles with soft concentric halo pass
    if (silverDots.length > 0) {
      if (glowPct > 10) {
        ctx.save();
        ctx.globalAlpha = (glowPct / 100) * 0.75;
        ctx.fillStyle =
          state.mode === 'dark'
            ? 'rgba(220, 211, 255, 0.25)'
            : rgbaToken('bolinus', 20);
        ctx.beginPath();
        for (let i = 0; i < silverDots.length; i++) {
          const d = silverDots[i];
          const hr = d.r * 2.1;
          ctx.moveTo(d.x + hr, d.y);
          ctx.arc(d.x, d.y, hr, 0, Math.PI * 2);
        }
        ctx.fill();
        ctx.restore();
      }

      ctx.fillStyle =
        state.mode === 'dark'
          ? '#F4F0FF'
          : rgbaToken('bolinus', 80);
      ctx.beginPath();
      for (let i = 0; i < silverDots.length; i++) {
        const d = silverDots[i];
        ctx.moveTo(d.x + d.r, d.y);
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      }
      ctx.fill();
    }

    // Subtle feathered optical light wash for motion diffusion
    if (motionSample.isAnimated && glowPct > 5) {
      const [gr, gg, gb] = BRAND_COLORS[contrast.glowToken].rgb;
      if (state.motion.effect === 'marble-scan') {
        const softAlpha =
          (glowPct / 100) *
          (state.mode === 'dark' ? 0.13 : 0.06) *
          motionSample.sweepEnvelope;
        if (softAlpha > 0.002) {
          const span = 0.28;
          ctx.save();
          if (resource !== 'digital-wave') {
            ctx.beginPath();
            ctx.rect(
              tpl.resourceBox.x,
              tpl.resourceBox.y,
              tpl.resourceBox.width,
              tpl.resourceBox.height
            );
            ctx.clip();
          }
          const isVert = state.motion.sweepDirection === 'vertical';
          const p0 = isVert
            ? (motionSample.sweepPos - span) * height
            : (motionSample.sweepPos - span) * width;
          const p1 = isVert
            ? (motionSample.sweepPos + span) * height
            : (motionSample.sweepPos + span) * width;
          const grad = isVert
            ? ctx.createLinearGradient(0, p0, 0, p1)
            : ctx.createLinearGradient(p0, 0, p1, 0);
          grad.addColorStop(0, `rgba(${gr}, ${gg}, ${gb}, 0)`);
          grad.addColorStop(0.38, `rgba(${gr}, ${gg}, ${gb}, ${(softAlpha * 0.55).toFixed(3)})`);
          grad.addColorStop(0.5, `rgba(${gr}, ${gg}, ${gb}, ${softAlpha.toFixed(3)})`);
          grad.addColorStop(0.62, `rgba(${gr}, ${gg}, ${gb}, ${(softAlpha * 0.55).toFixed(3)})`);
          grad.addColorStop(1, `rgba(${gr}, ${gg}, ${gb}, 0)`);
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, width, height);
          ctx.restore();
        }
      } else if (state.motion.effect === 'cosmic-dissolve') {
        const softAlpha = (glowPct / 100) * (state.mode === 'dark' ? 0.1 : 0.05);
        const cx = resCenterNx * width;
        const cy = resCenterNy * height;
        const baseR =
          resource === 'digital-wave'
            ? maxDim * 0.48
            : Math.max(tpl.resourceBox.width, tpl.resourceBox.height) * 0.65;
        const rad = Math.max(20, baseR * (0.86 + 0.14 * Math.sin(motionSample.pulsePhase)));
        ctx.save();
        const grad = ctx.createRadialGradient(cx, cy, rad * 0.04, cx, cy, rad);
        grad.addColorStop(0, `rgba(${gr}, ${gg}, ${gb}, ${softAlpha.toFixed(3)})`);
        grad.addColorStop(0.45, `rgba(${gr}, ${gg}, ${gb}, ${(softAlpha * 0.42).toFixed(3)})`);
        grad.addColorStop(1, `rgba(${gr}, ${gg}, ${gb}, 0)`);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);
        ctx.restore();
      }
    }
  }

  private drawScrim(
    ctx: CanvasRenderingContext2D,
    tpl: TemplateLayout,
    width: number,
    height: number,
    baseToken: BrandColorToken
  ): void {
    const [r, g, b] = BRAND_COLORS[baseToken].rgb;
    const edgeColor = rgbaToken(baseToken, 80);
    const clearColor = `rgba(${r}, ${g}, ${b}, 0)`;

    ctx.save();
    if (tpl.scrim === 'bottom') {
      const topY = Math.max(0, tpl.textBox.y - 0.25 * tpl.textBox.height);
      const grad = ctx.createLinearGradient(0, height, 0, topY);
      grad.addColorStop(0, edgeColor);
      grad.addColorStop(1, clearColor);
      ctx.fillStyle = grad;
      ctx.fillRect(0, topY, width, height - topY);
    } else if (tpl.scrim === 'left') {
      const rightX = Math.min(width, tpl.textBox.x + tpl.textBox.width * 1.15);
      const grad = ctx.createLinearGradient(0, 0, rightX, 0);
      grad.addColorStop(0, edgeColor);
      grad.addColorStop(1, clearColor);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, rightX, height);
    }
    ctx.restore();
  }

  private drawFotoPlaceholder(ctx: CanvasRenderingContext2D, rect: Rect): void {
    ctx.save();
    ctx.strokeStyle = rgbaToken('bolinus', 60);
    ctx.lineWidth = 2;
    ctx.setLineDash([10, 8]);
    ctx.strokeRect(rect.x, rect.y, rect.width, rect.height);

    ctx.font = '700 14px "JetBrains Mono", monospace';
    ctx.fillStyle = rgbaToken('bolinus', 80);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('ARRASTRA UNA FOTO AQUÍ', rect.x + rect.width / 2, rect.y + rect.height / 2);
    ctx.restore();
  }

  private drawMediaSlot(
    ctx: CanvasRenderingContext2D,
    state: StudioState,
    img: HTMLImageElement,
    rect: Rect,
    accentToken: BrandColorToken
  ): void {
    const { zoom, panX, panY, vignetteOpacity, frameStyle } = state.media;

    ctx.save();
    ctx.beginPath();
    ctx.rect(rect.x, rect.y, rect.width, rect.height);
    ctx.clip();

    const imgRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
    const boxRatio = rect.width / Math.max(1, rect.height);

    let drawW = rect.width;
    let drawH = rect.height;
    if (imgRatio > boxRatio) {
      drawH = rect.height * zoom;
      drawW = drawH * imgRatio;
    } else {
      drawW = rect.width * zoom;
      drawH = drawW / imgRatio;
    }

    const overflowX = Math.max(0, drawW - rect.width);
    const overflowY = Math.max(0, drawH - rect.height);
    const offsetX = rect.x + (rect.width - drawW) * 0.5 + (panX / 100) * (overflowX * 0.5 + 80);
    const offsetY = rect.y + (rect.height - drawH) * 0.5 + (panY / 100) * (overflowY * 0.5 + 80);

    ctx.drawImage(img, offsetX, offsetY, drawW, drawH);

    if (vignetteOpacity !== 0) {
      const cx = rect.x + rect.width / 2;
      const cy = rect.y + rect.height / 2;
      const outerR = Math.max(rect.width, rect.height) * 0.72;
      const grad = ctx.createRadialGradient(cx, cy, outerR * 0.2, cx, cy, outerR);
      grad.addColorStop(0, 'rgba(38, 38, 38, 0)');
      grad.addColorStop(1, rgbaToken('atrum', vignetteOpacity));
      ctx.fillStyle = grad;
      ctx.fillRect(rect.x, rect.y, rect.width, rect.height);
    }

    ctx.restore();

    ctx.save();
    if (frameStyle === 'minimal') {
      ctx.strokeStyle = rgbaToken(accentToken, 60);
      ctx.lineWidth = 2;
      ctx.strokeRect(rect.x, rect.y, rect.width, rect.height);
    } else if (frameStyle === 'brackets') {
      const len = Math.min(28, Math.round(Math.min(rect.width, rect.height) * 0.14));
      ctx.strokeStyle = BRAND_COLORS[accentToken].hex;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(rect.x, rect.y + len);
      ctx.lineTo(rect.x, rect.y);
      ctx.lineTo(rect.x + len, rect.y);
      ctx.moveTo(rect.x + rect.width - len, rect.y);
      ctx.lineTo(rect.x + rect.width, rect.y);
      ctx.lineTo(rect.x + rect.width, rect.y + len);
      ctx.moveTo(rect.x + rect.width, rect.y + rect.height - len);
      ctx.lineTo(rect.x + rect.width, rect.y + rect.height);
      ctx.lineTo(rect.x + rect.width - len, rect.y + rect.height);
      ctx.moveTo(rect.x + len, rect.y + rect.height);
      ctx.lineTo(rect.x, rect.y + rect.height);
      ctx.lineTo(rect.x, rect.y + rect.height - len);
      ctx.stroke();
    } else if (frameStyle === 'pixels') {
      const dotStep = 16;
      const dotR = 2.4;
      ctx.fillStyle = rgbaToken(accentToken, 80);
      ctx.beginPath();
      for (let x = rect.x; x <= rect.x + rect.width; x += dotStep) {
        ctx.moveTo(x + dotR, rect.y);
        ctx.arc(x, rect.y, dotR, 0, Math.PI * 2);
        ctx.moveTo(x + dotR, rect.y + rect.height);
        ctx.arc(x, rect.y + rect.height, dotR, 0, Math.PI * 2);
      }
      for (let y = rect.y + dotStep; y < rect.y + rect.height; y += dotStep) {
        ctx.moveTo(rect.x + dotR, y);
        ctx.arc(rect.x, y, dotR, 0, Math.PI * 2);
        ctx.moveTo(rect.x + rect.width + dotR, y);
        ctx.arc(rect.x + rect.width, y, dotR, 0, Math.PI * 2);
      }
      ctx.fill();
    }
    ctx.restore();
  }

  private layoutTypography(
    ctx: CanvasRenderingContext2D,
    state: StudioState,
    rect: Rect,
    contrast: ReturnType<typeof evaluateAccentContrast>,
    motionSample: MotionSample,
    tpl: TemplateLayout
  ): { ops: Array<(yOffset: number) => void>; totalHeight: number } {
    const { preTitle, headline, lead, statusChip, metricValue, metricLabel } = state.text;
    const isBanner = state.presetId === 'linkedin-banner';
    const isWallpaper = state.presetId === 'brand-wallpaper';
    const isStory = state.presetId === 'social-story';
    const sizeFactor = TEXT_SIZE_FACTOR[state.layout.textSize] * tpl.typeScale;

    const textMode = motionSample.isAnimated ? state.motion.textMotion : 'static';
    const reveal = motionSample.textRevealProgress;

    const sliceForTypewriter = (str: string, start: number, end: number) => {
      if (textMode !== 'typewriter') return str;
      const local = clamp01((reveal - start) / Math.max(0.01, end - start));
      return str.slice(0, Math.floor(str.length * local));
    };

    const fadeOpacity = (start: number, end: number) => {
      if (textMode !== 'fade-stagger') return 1;
      return clamp01((reveal - start) / Math.max(0.01, end - start));
    };

    const ops: Array<(yOffset: number) => void> = [];
    let relY = 0;

    // 1. Pre-title / Tag
    if (preTitle.trim()) {
      const preSize = Math.round((isBanner ? 16 : isWallpaper ? 24 : 21) * sizeFactor);
      const shownPre = sliceForTypewriter(preTitle.toUpperCase(), 0, 0.3);
      const opY = relY;
      const opAlpha = fadeOpacity(0, 0.25);
      ops.push((yOff) => {
        ctx.save();
        ctx.globalAlpha = opAlpha;
        ctx.font = `700 ${preSize}px "JetBrains Mono", monospace`;
        ctx.fillStyle = BRAND_COLORS[contrast.safeTextAccentToken].hex;
        drawTrackedText(ctx, shownPre, rect.x, rect.y + yOff + opY, 0.06);
        ctx.restore();
      });
      relY += preSize + (isBanner ? 12 : 20);
    }

    const baseHeadline = Math.round(
      (isBanner ? 42 : isWallpaper ? 74 : isStory ? 66 : 60) * sizeFactor
    );
    const hasHeroMetric = tpl.heroMetric && Boolean(metricValue.trim());

    // 2a. Hero Metric (Dato template, drawn before headline)
    if (hasHeroMetric) {
      const displayedVal = motionSample.isAnimated
        ? animateMetricString(metricValue.trim(), motionSample.metricProgress)
        : metricValue.trim();
      const heroSize = Math.round(baseHeadline * 1.9);
      const labelSize = Math.round(heroSize * 0.28);
      const valY = relY;
      const opAlpha = fadeOpacity(0.1, 0.55);

      ops.push((yOff) => {
        ctx.save();
        ctx.globalAlpha = opAlpha;
        ctx.font = `700 ${heroSize}px "JetBrains Mono", monospace`;
        ctx.fillStyle = BRAND_COLORS[contrast.safeTextAccentToken].hex;
        ctx.fillText(displayedVal, rect.x, rect.y + yOff + valY);
        if (metricLabel.trim()) {
          ctx.font = `400 ${labelSize}px "JetBrains Mono", monospace`;
          ctx.fillStyle = rgbaToken(contrast.primaryTextToken, 60);
          ctx.fillText(
            metricLabel.trim().toUpperCase(),
            rect.x,
            rect.y + yOff + valY + heroSize * 1.05
          );
        }
        ctx.restore();
      });

      relY += heroSize + (metricLabel.trim() ? labelSize + 14 : 12);
    }

    // 2b. Quote mark (Cita template, above headline)
    if (tpl.quoteMode && headline.trim()) {
      const quoteSize = Math.round(baseHeadline * 2.2);
      const qY = relY;
      const opAlpha = fadeOpacity(0.1, 0.45);
      ops.push((yOff) => {
        ctx.save();
        ctx.globalAlpha = opAlpha;
        ctx.font = `700 ${quoteSize}px "Oxygen", sans-serif`;
        ctx.fillStyle = BRAND_COLORS[contrast.safeTextAccentToken].hex;
        ctx.fillText('“', rect.x, rect.y + yOff + qY - quoteSize * 0.12);
        ctx.restore();
      });
      relY += Math.round(quoteSize * 0.9);
    }

    // 3. Headline
    if (headline.trim()) {
      let headlineSize = hasHeroMetric ? Math.round(baseHeadline * 0.8) : baseHeadline;
      const minSize = Math.round((isBanner ? 24 : 34) * sizeFactor);
      const maxHeadlineH = Math.max(80, (rect.height - relY) * 0.62);
      let fullLines: string[] = [];

      while (headlineSize >= minSize) {
        ctx.font = `700 ${headlineSize}px "Oxygen", sans-serif`;
        fullLines = wrapTrackedLines(ctx, headline, rect.width, -0.03);
        const lineHeight = headlineSize * 1.12;
        if (fullLines.length * lineHeight <= maxHeadlineH) break;
        headlineSize -= 4;
      }

      const shownHeadline = sliceForTypewriter(headline, 0.15, 0.85);
      const lines =
        textMode === 'typewriter'
          ? wrapTrackedLines(ctx, shownHeadline, rect.width, -0.03)
          : fullLines;

      const hY = relY;
      const opAlpha = fadeOpacity(0.15, 0.55);
      const finalSize = headlineSize;
      const lineHeight = finalSize * 1.12;

      ops.push((yOff) => {
        ctx.save();
        ctx.globalAlpha = opAlpha;
        ctx.font = `700 ${finalSize}px "Oxygen", sans-serif`;
        ctx.fillStyle = BRAND_COLORS[contrast.primaryTextToken].hex;
        let lastLineX = rect.x;
        let lastLineY = rect.y + yOff + hY;

        for (let i = 0; i < lines.length; i++) {
          const line = lines[i];
          const yPos = rect.y + yOff + hY + i * lineHeight;
          drawTrackedText(ctx, line, rect.x, yPos, -0.03);
          lastLineX = rect.x + measureTrackedText(ctx, line, -0.03);
          lastLineY = yPos;
        }

        if (textMode === 'typewriter' && motionSample.cursorVisible) {
          ctx.fillStyle = BRAND_COLORS[contrast.safeTextAccentToken].hex;
          ctx.fillText('_', lastLineX + 6, lastLineY);
        }
        ctx.restore();
      });

      relY += Math.max(fullLines.length, 1) * lineHeight + (isBanner ? 10 : 20);
    }

    // 4. Lead / Bajada (or Attribution in Cita template)
    if (lead.trim()) {
      const leadSize = Math.round((isBanner ? 19 : isWallpaper ? 28 : 25) * sizeFactor);
      const leadText = tpl.quoteMode ? `— ${lead.trim()}` : lead;
      ctx.font = `400 ${leadSize}px "Oxygen", sans-serif`;
      const leadLines = wrapTrackedLines(ctx, leadText, rect.width, 0);
      const lineHeight = leadSize * 1.38;
      const maxLines = isBanner ? 2 : 3;
      const sliced = leadLines.slice(0, maxLines);
      const lY = relY;
      const opAlpha = fadeOpacity(0.35, 0.8);

      ops.push((yOff) => {
        ctx.save();
        ctx.globalAlpha = opAlpha;
        ctx.font = `400 ${leadSize}px "Oxygen", sans-serif`;
        ctx.fillStyle = rgbaToken(contrast.primaryTextToken, 80);
        for (let i = 0; i < sliced.length; i++) {
          ctx.fillText(sliced[i], rect.x, rect.y + yOff + lY + i * lineHeight);
        }
        ctx.restore();
      });

      relY += sliced.length * lineHeight + (isBanner ? 14 : 22);
    }

    // 5. Standard Metric Block (when not heroMetric)
    if (!hasHeroMetric && metricValue.trim()) {
      const displayedVal = motionSample.isAnimated
        ? animateMetricString(metricValue.trim(), motionSample.metricProgress)
        : metricValue.trim();

      const metricFontSize = Math.round((isBanner ? 28 : 40) * sizeFactor);
      const labelFontSize = Math.round((isBanner ? 13 : 16) * sizeFactor);
      const mY = relY;
      const opAlpha = fadeOpacity(0.45, 0.9);

      ops.push((yOff) => {
        ctx.save();
        ctx.globalAlpha = opAlpha;
        ctx.font = `700 ${metricFontSize}px "JetBrains Mono", monospace`;
        ctx.fillStyle = BRAND_COLORS[contrast.safeTextAccentToken].hex;
        ctx.fillText(displayedVal, rect.x, rect.y + yOff + mY);

        if (metricLabel.trim()) {
          const valW = ctx.measureText(displayedVal).width;
          ctx.font = `400 ${labelFontSize}px "JetBrains Mono", monospace`;
          ctx.fillStyle = rgbaToken(contrast.primaryTextToken, 60);
          ctx.fillText(
            metricLabel.trim().toUpperCase(),
            rect.x + valW + 14,
            rect.y + yOff + mY + (isBanner ? 9 : 14)
          );
        }
        ctx.restore();
      });

      relY += metricFontSize + (isBanner ? 10 : 18);
    }

    // 6. Status Chip
    if (statusChip.trim()) {
      const chipText = statusChip.trim();
      const chipFontSize = Math.round((isBanner ? 14 : 18) * sizeFactor);
      ctx.font = `700 ${chipFontSize}px "JetBrains Mono", monospace`;
      const textWidth = ctx.measureText(chipText).width;
      const padX = isBanner ? 12 : 16;
      const padY = isBanner ? 7 : 10;
      const chipW = textWidth + padX * 2;
      const chipH = chipFontSize + padY * 2;
      const cY = relY;
      const opAlpha = fadeOpacity(0.55, 1.0);

      ops.push((yOff) => {
        ctx.save();
        ctx.globalAlpha = opAlpha;
        ctx.font = `700 ${chipFontSize}px "JetBrains Mono", monospace`;
        const drawY = rect.y + yOff + cY;

        ctx.fillStyle = BRAND_COLORS[contrast.chipFillToken].hex;
        ctx.fillRect(rect.x, drawY, chipW, chipH);

        ctx.strokeStyle = rgbaToken(contrast.safeTextAccentToken, 80);
        ctx.lineWidth = 1.5;
        ctx.strokeRect(rect.x, drawY, chipW, chipH);

        ctx.fillStyle = BRAND_COLORS[contrast.chipTextToken].hex;
        ctx.fillText(chipText, rect.x + padX, drawY + padY);
        ctx.restore();
      });

      relY += chipH;
    }

    // 7. Rule hairline (Anuncio template)
    if (tpl.rule) {
      const ruleY = relY + 16;
      ops.push((yOff) => {
        ctx.save();
        ctx.strokeStyle = rgbaToken(contrast.safeTextAccentToken, 40);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(rect.x, rect.y + yOff + ruleY);
        ctx.lineTo(rect.x + rect.width, rect.y + yOff + ruleY);
        ctx.stroke();
        ctx.restore();
      });
      relY = ruleY + 2;
    }

    return { ops, totalHeight: relY };
  }

  private drawTypographyLayer(
    ctx: CanvasRenderingContext2D,
    state: StudioState,
    rect: Rect,
    contrast: ReturnType<typeof evaluateAccentContrast>,
    motionSample: MotionSample,
    tpl: TemplateLayout
  ): void {
    ctx.save();
    ctx.textAlign = 'left'; // Regla innegociable: alineación estricta a la izquierda
    ctx.textBaseline = 'top';

    const { ops, totalHeight } = this.layoutTypography(
      ctx,
      state,
      rect,
      contrast,
      motionSample,
      tpl
    );

    const anchor =
      state.layout.textAnchor === 'auto' ? tpl.defaultAnchor : state.layout.textAnchor;

    let yOffset = 0;
    if (anchor === 'center') {
      yOffset = Math.max(0, (rect.height - totalHeight) / 2);
    } else if (anchor === 'bottom') {
      yOffset = Math.max(0, rect.height - totalHeight);
    }

    for (let i = 0; i < ops.length; i++) {
      ops[i](yOffset);
    }

    ctx.restore();
  }

  private computeBrandMarkRect(
    variant: BrandMarkVariant,
    position: BrandMarkPosition,
    scaleMultiplier: number,
    img: HTMLImageElement | null,
    width: number,
    height: number,
    safeMargin: number,
    presetId: PresetId
  ): Rect | null {
    if (variant === 'none' || !img) return null;

    const spec = BRAND_MARK_SPECS[variant];
    const aspectRatio = spec.naturalWidth / spec.naturalHeight;

    const baseMinW =
      variant === 'wordmark'
        ? Math.max(spec.minDigitalWidthPx, presetId === 'linkedin-banner' ? 190 : 220)
        : presetId === 'linkedin-banner'
        ? 72
        : 92;

    const drawW = Math.round(baseMinW * scaleMultiplier);
    const drawH = Math.round(drawW / aspectRatio);

    const basePad = Math.max(safeMargin, getBrandMarkSafePadding(variant, drawH));
    const rightOpticalPad = basePad + Math.round(drawH * 0.14);

    let x = basePad;
    let y = basePad;

    switch (position) {
      case 'top-left':
        x = basePad;
        y =
          presetId === 'social-story'
            ? Math.max(basePad, STORY_UI_ZONES.topSafeHeight + 16)
            : basePad;
        break;
      case 'top-right':
        x = width - rightOpticalPad - drawW;
        y =
          presetId === 'social-story'
            ? Math.max(basePad, STORY_UI_ZONES.topSafeHeight + 16)
            : basePad;
        break;
      case 'center':
        x = Math.round((width - drawW) / 2);
        y = Math.round((height - drawH) / 2);
        break;
      case 'bottom-right':
        x = width - rightOpticalPad - drawW;
        y =
          presetId === 'social-story'
            ? height - STORY_UI_ZONES.bottomSafeHeight - drawH - 24
            : height - basePad - drawH;
        break;
    }

    return { x, y, width: drawW, height: drawH };
  }

  private drawEditorialGrid(
    ctx: CanvasRenderingContext2D,
    grid: EditorialGridId,
    C: Rect,
    isBanner: boolean,
    isLight: boolean
  ): void {
    if (grid === 'none') return;

    const lineToken: BrandColorToken = isLight ? 'ostrum' : 'bolinus';
    const lineColor = rgbaToken(lineToken, 40);
    const strongColor = rgbaToken(lineToken, 60);
    const tintColor = isLight ? 'rgba(53, 27, 89, 0.06)' : 'rgba(165, 122, 255, 0.08)';

    ctx.save();
    ctx.lineWidth = 1;

    if (grid === 'thirds') {
      ctx.strokeStyle = strongColor;
      ctx.setLineDash([4, 4]);
      const xs = [C.x + C.width / 3, C.x + (C.width * 2) / 3];
      const ys = [C.y + C.height / 3, C.y + (C.height * 2) / 3];
      ctx.beginPath();
      for (const x of xs) {
        ctx.moveTo(x, C.y);
        ctx.lineTo(x, C.y + C.height);
      }
      for (const y of ys) {
        ctx.moveTo(C.x, y);
        ctx.lineTo(C.x + C.width, y);
      }
      ctx.stroke();

      ctx.setLineDash([]);
      ctx.fillStyle = strongColor;
      for (const x of xs) {
        for (const y of ys) {
          ctx.beginPath();
          ctx.arc(x, y, 4.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (grid === 'columns-12') {
      const cols = 12;
      const gutter = Math.max(8, Math.round(C.width * 0.015));
      const colW = (C.width - gutter * (cols - 1)) / cols;
      ctx.fillStyle = tintColor;
      ctx.strokeStyle = lineColor;
      for (let i = 0; i < cols; i++) {
        const cx = C.x + i * (colW + gutter);
        ctx.fillRect(cx, C.y, colW, C.height);
        ctx.strokeRect(cx, C.y, colW, C.height);
      }
    } else if (grid === 'modular') {
      const cols = isBanner ? 6 : 4;
      const rows = isBanner ? 3 : 4;
      const gutter = Math.max(8, Math.round(Math.min(C.width, C.height) * 0.02));
      const modW = (C.width - gutter * (cols - 1)) / cols;
      const modH = (C.height - gutter * (rows - 1)) / rows;
      ctx.fillStyle = tintColor;
      ctx.strokeStyle = lineColor;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const mx = C.x + c * (modW + gutter);
          const my = C.y + r * (modH + gutter);
          ctx.fillRect(mx, my, modW, modH);
          ctx.strokeRect(mx, my, modW, modH);
        }
      }
    } else if (grid === 'golden') {
      const xs = [C.x + C.width * 0.382, C.x + C.width * 0.618];
      const ys = [C.y + C.height * 0.382, C.y + C.height * 0.618];
      ctx.strokeStyle = strongColor;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      for (const x of xs) {
        ctx.moveTo(x, C.y);
        ctx.lineTo(x, C.y + C.height);
      }
      for (const y of ys) {
        ctx.moveTo(C.x, y);
        ctx.lineTo(C.x + C.width, y);
      }
      ctx.stroke();

      ctx.setLineDash([]);
      ctx.font = '700 12px "JetBrains Mono", monospace';
      ctx.fillStyle = strongColor;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      for (const x of xs) {
        for (const y of ys) {
          ctx.beginPath();
          ctx.arc(x, y, 4, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillText('φ', x + 6, y + 4);
        }
      }
    } else if (grid === 'baseline') {
      const step = isBanner ? 24 : 32;
      ctx.strokeStyle = lineColor;
      ctx.beginPath();
      for (let y = C.y + step; y < C.y + C.height; y += step) {
        ctx.moveTo(C.x, y);
        ctx.lineTo(C.x + C.width, y);
      }
      ctx.stroke();

      // Center vertical & horizontal axes
      ctx.strokeStyle = strongColor;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(C.x + C.width / 2, C.y);
      ctx.lineTo(C.x + C.width / 2, C.y + C.height);
      ctx.moveTo(C.x, C.y + C.height / 2);
      ctx.lineTo(C.x + C.width, C.y + C.height / 2);
      ctx.stroke();
    }

    ctx.restore();
  }

  private drawGuidesOverlay(
    ctx: CanvasRenderingContext2D,
    state: StudioState,
    width: number,
    height: number,
    safeMargin: number,
    markBox: Rect | null,
    resourceBox: Rect,
    textBox: Rect,
    editorialGrid: EditorialGridId
  ): void {
    const isLight = state.mode === 'light';
    const warnFill = isLight ? rgbaToken('ostrum', 20) : rgbaToken('aureo', 20);
    const warnStroke = isLight ? rgbaToken('ostrum', 60) : BRAND_COLORS.aureo.hex;
    const warnText = isLight ? BRAND_COLORS.ostrum.hex : BRAND_COLORS.aureo.hex;
    const marginStroke = isLight ? rgbaToken('ostrum', 60) : rgbaToken('bolinus', 80);
    const marginText = isLight ? BRAND_COLORS.ostrum.hex : BRAND_COLORS.bolinus.hex;

    ctx.save();

    // 0. Editorial Layout Grid / Reticle (non-exportable)
    const contentBox = getContentBox(CANVAS_PRESETS[state.presetId]);
    this.drawEditorialGrid(
      ctx,
      editorialGrid,
      contentBox,
      state.presetId === 'linkedin-banner',
      isLight
    );

    // 1. Safe perimeter margin
    ctx.strokeStyle = marginStroke;
    ctx.lineWidth = 2;
    ctx.setLineDash([10, 8]);
    ctx.strokeRect(safeMargin, safeMargin, width - safeMargin * 2, height - safeMargin * 2);

    ctx.font = '700 13px "JetBrains Mono", monospace';
    ctx.fillStyle = marginText;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(`SAFE_MARGIN: ${safeMargin}px`, safeMargin + 8, safeMargin + 8);

    // 2. Resource bounding outline (clamped inside visible canvas bounds)
    if (state.mosaic.resource !== 'digital-wave' && state.layers.visibility.resource) {
      const rx1 = Math.max(2, resourceBox.x);
      const ry1 = Math.max(2, resourceBox.y);
      const rx2 = Math.min(width - 2, resourceBox.x + resourceBox.width);
      const ry2 = Math.min(height - 2, resourceBox.y + resourceBox.height);
      const rw = Math.max(12, rx2 - rx1);
      const rh = Math.max(12, ry2 - ry1);

      ctx.save();
      ctx.strokeStyle = isLight ? rgbaToken('ostrum', 40) : rgbaToken('bolinus', 40);
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 6]);
      ctx.strokeRect(rx1, ry1, rw, rh);
      ctx.fillStyle = isLight ? rgbaToken('ostrum', 80) : rgbaToken('bolinus', 80);
      ctx.fillText(
        'RECURSO',
        Math.min(width - 90, Math.max(8, rx1 + 8)),
        Math.min(height - 24, Math.max(8, ry1 + 8))
      );
      ctx.restore();
    }

    // 2b. Independent Glow center guide when manually positioned
    if (state.glow.enabled && state.layers.visibility.glow && !state.glow.followResource) {
      const gx = width / 2 + (state.glow.offsetX * width) / 100;
      const gy = height / 2 + (state.glow.offsetY * height) / 100;
      const gr = Math.max(40, Math.round(Math.max(width, height) * (state.glow.size / 100) * 0.25));
      ctx.save();
      ctx.strokeStyle = marginStroke;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(gx, gy, gr, 0, Math.PI * 2);
      ctx.moveTo(gx - 12, gy);
      ctx.lineTo(gx + 12, gy);
      ctx.moveTo(gx, gy - 12);
      ctx.lineTo(gx, gy + 12);
      ctx.stroke();
      ctx.fillStyle = marginText;
      ctx.fillText('RESPLANDOR', gx + 14, gy - 6);
      ctx.restore();
    }

    // 2c. Text block bounding outline (clamped inside visible canvas bounds)
    if (state.text.enabled && state.layers.visibility.text) {
      const tx1 = Math.max(2, textBox.x);
      const ty1 = Math.max(2, textBox.y);
      const tx2 = Math.min(width - 2, textBox.x + textBox.width);
      const ty2 = Math.min(height - 2, textBox.y + textBox.height);
      const tw = Math.max(12, tx2 - tx1);
      const th = Math.max(12, ty2 - ty1);

      ctx.save();
      ctx.strokeStyle = isLight ? rgbaToken('ostrum', 40) : rgbaToken('bolinus', 40);
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 6]);
      ctx.strokeRect(tx1, ty1, tw, th);
      ctx.fillStyle = isLight ? rgbaToken('ostrum', 80) : rgbaToken('bolinus', 80);
      ctx.fillText(
        'TEXTO',
        Math.min(width - 70, Math.max(8, tx1 + 8)),
        Math.min(height - 24, Math.max(8, ty1 + 8))
      );
      ctx.restore();
    }

    // 3. LinkedIn Banner Avatar Safe Zones
    if (state.presetId === 'linkedin-banner') {
      const { desktop, mobile } = LINKEDIN_AVATAR_ZONES;

      ctx.fillStyle = warnFill;
      ctx.fillRect(
        desktop.safeBox.x,
        desktop.safeBox.y,
        desktop.safeBox.width,
        desktop.safeBox.height
      );
      ctx.strokeStyle = warnStroke;
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.strokeRect(
        desktop.safeBox.x,
        desktop.safeBox.y,
        desktop.safeBox.width,
        desktop.safeBox.height
      );

      ctx.beginPath();
      ctx.arc(desktop.cx, desktop.cy - 54, desktop.radius * 0.72, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = marginStroke;
      ctx.setLineDash([4, 4]);
      ctx.strokeRect(
        mobile.safeBox.x,
        mobile.safeBox.y,
        mobile.safeBox.width,
        mobile.safeBox.height
      );

      ctx.fillStyle = warnText;
      ctx.fillText('AVATAR_SAFE_DESKTOP', desktop.safeBox.x + 8, desktop.safeBox.y + 8);
      ctx.fillStyle = marginText;
      ctx.fillText('MOBILE_ZONE', mobile.safeBox.x + 8, mobile.safeBox.y + 28);
    }

    // 4. Social Portrait 1:1 feed crop guide
    if (state.presetId === 'social-portrait') {
      const cropY = Math.round((height - width) / 2);
      ctx.strokeStyle = warnStroke;
      ctx.lineWidth = 2;
      ctx.setLineDash([12, 8]);
      ctx.strokeRect(2, cropY, width - 4, width);
      ctx.fillStyle = warnText;
      ctx.fillText('FEED_1:1_CROP_GUIDE (1080×1080)', 16, cropY + 10);
    }

    // 5. Story / Reels 9:16 top & bottom UI exclusion zones
    if (state.presetId === 'social-story') {
      ctx.fillStyle = warnFill;
      ctx.fillRect(0, 0, width, STORY_UI_ZONES.topSafeHeight);
      ctx.fillRect(
        0,
        height - STORY_UI_ZONES.bottomSafeHeight,
        width,
        STORY_UI_ZONES.bottomSafeHeight
      );
      ctx.strokeStyle = warnStroke;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(0, STORY_UI_ZONES.topSafeHeight);
      ctx.lineTo(width, STORY_UI_ZONES.topSafeHeight);
      ctx.moveTo(0, height - STORY_UI_ZONES.bottomSafeHeight);
      ctx.lineTo(width, height - STORY_UI_ZONES.bottomSafeHeight);
      ctx.stroke();
      ctx.fillStyle = warnText;
      ctx.fillText('REELS_UI_TOP_SAFE (250px)', 24, 24);
      ctx.fillText(
        'REELS_UI_BOTTOM_SAFE (320px)',
        24,
        height - STORY_UI_ZONES.bottomSafeHeight + 16
      );
    }

    // 6. Brand Mark safe area box
    if (markBox && state.brandMark.variant !== 'none') {
      const safePad = getBrandMarkSafePadding(state.brandMark.variant, markBox.height);
      const rightPad = safePad + Math.round(markBox.height * 0.14);
      const sx = markBox.x - safePad;
      const sy = markBox.y - safePad;
      const sw = markBox.width + safePad + rightPad;
      const sh = markBox.height + safePad * 2;

      ctx.strokeStyle = warnStroke;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 5]);
      ctx.strokeRect(sx, sy, sw, sh);

      const label =
        state.brandMark.variant === 'wordmark' ? 'SAFE_AREA (X+)' : 'SAFE_AREA (2/3+)';
      ctx.fillStyle = warnText;
      ctx.fillText(label, sx + 4, Math.max(4, sy - 18));
    }

    ctx.restore();
  }
}

export const canvasEngine = new AureliusCanvasEngine();

export async function exportPng2x(
  state: StudioState,
  loadedImage: HTMLImageElement | null
): Promise<Blob> {
  await ensureBrandFontsReady();
  const preset = CANVAS_PRESETS[state.presetId];
  const exportScale = 2;

  const offscreen = document.createElement('canvas');
  offscreen.width = preset.width * exportScale;
  offscreen.height = preset.height * exportScale;

  const ctx = offscreen.getContext('2d');
  if (!ctx) {
    throw new Error('No se pudo inicializar el contexto 2D para exportación.');
  }

  await canvasEngine.renderWithAssets(ctx, state, loadedImage, {
    scale: exportScale,
    includeGuides: false,
    isAnimated: false,
  });

  return new Promise<Blob>((resolve, reject) => {
    offscreen.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Fallo al codificar PNG @2x.'));
          return;
        }
        resolve(blob);
      },
      'image/png',
      1.0
    );
  });
}
