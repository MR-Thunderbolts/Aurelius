import type { MotionConfig } from '@/types/studio';

export function easeInOutSine(t: number): number {
  return -(Math.cos(Math.PI * t) - 1) / 2;
}

export function easeInOutQuad(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

export function easeOutExpo(t: number): number {
  return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t);
}

export interface MotionSample {
  isAnimated: boolean;
  progress: number; // 0..1 within loop
  elapsedSec: number;
  sweepPos: number; // -0.32..1.32 continuous seamless sweep across canvas bounds
  sweepEnvelope: number; // 0..1 smooth fade-in/fade-out at sweep cycle boundaries
  pulsePhase: number; // 0..2PI seamless
  cursorVisible: boolean; // 530ms terminal blink
  textRevealProgress: number; // 0..1 during entrance window
  metricProgress: number; // easeOutExpo 0..1 during entrance window
}

export function computeMotionSample(
  frameIndex: number,
  totalFrames: number,
  motion: MotionConfig,
  isAnimated: boolean
): MotionSample {
  if (!isAnimated || totalFrames <= 1) {
    return {
      isAnimated: false,
      progress: 0,
      elapsedSec: 0,
      sweepPos: -1,
      sweepEnvelope: 0,
      pulsePhase: 0,
      cursorVisible: false,
      textRevealProgress: 1,
      metricProgress: 1,
    };
  }

  const safeTotal = Math.max(1, totalFrames);
  const progress = (frameIndex % safeTotal) / safeTotal;
  const elapsedSec = progress * motion.durationSec;

  const cycleSec = Math.max(1.0, motion.effectCycleSec || 4.0);
  const rawEffectCycles = elapsedSec / cycleSec;
  const effectLoop = motion.effectLoop ?? true;
  const textLoop = motion.textLoop ?? false;

  let sweepPos: number;
  let sweepEnvelope: number;
  let pulsePhase: number;
  if (effectLoop) {
    // Quantize cycle counts to integers across durationSec so progress 1 -> 0 is 100% seamless
    const pulseCycles = Math.max(1, Math.round(motion.durationSec / cycleSec));
    const sweepCycles = Math.max(
      1,
      Math.round((motion.durationSec / cycleSec) * motion.sweepSpeed)
    );
    const rawSweep = (progress * sweepCycles) % 1;
    const easedSweep = 0.35 * rawSweep + 0.65 * easeInOutSine(rawSweep);
    sweepPos = -0.32 + 1.64 * easedSweep;
    sweepEnvelope =
      Math.min(1, rawSweep / 0.14) * Math.min(1, (1 - rawSweep) / 0.16);
    pulsePhase = progress * pulseCycles * Math.PI * 2;
  } else {
    const clampedCycle = Math.min(1, rawEffectCycles);
    const rawSweep = Math.min(1, clampedCycle * motion.sweepSpeed);
    const easedSweep = 0.35 * rawSweep + 0.65 * easeInOutSine(rawSweep);
    sweepPos = -0.32 + 1.64 * easedSweep;
    sweepEnvelope =
      Math.min(1, rawSweep / 0.14) * Math.min(1, (1 - rawSweep) / 0.16);
    pulsePhase = clampedCycle * Math.PI * 2;
  }

  const cursorVisible = Math.floor((elapsedSec * 1000) / 530) % 2 === 0;

  // Reveal text & metric over a configurable entrance window, either once or per cycle
  const targetRevealSec = Math.max(0.4, motion.textRevealSec || 1.8);
  const revealWindowSec = Math.max(
    0.25,
    Math.min(targetRevealSec, textLoop ? cycleSec * 0.9 : motion.durationSec)
  );
  const textElapsed = textLoop ? elapsedSec % cycleSec : elapsedSec;
  const textRevealProgress = Math.min(1, textElapsed / revealWindowSec);
  const metricProgress = easeOutExpo(
    Math.min(1, textElapsed / Math.max(0.2, revealWindowSec * 0.92))
  );

  return {
    isAnimated: true,
    progress,
    elapsedSec,
    sweepPos,
    sweepEnvelope,
    pulsePhase,
    cursorVisible,
    textRevealProgress,
    metricProgress,
  };
}

export function formatTimecode(seconds: number): string {
  const clamped = Math.max(0, seconds);
  const mins = Math.floor(clamped / 60);
  const secs = Math.floor(clamped % 60);
  const centis = Math.floor((clamped - Math.floor(clamped)) * 100);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(centis).padStart(2, '0')}`;
}

export function animateMetricString(targetText: string, easedProgress: number): string {
  const match = targetText.match(/(-?\d+(?:[.,]\d+)?)/);
  if (!match || match.index === undefined) return targetText;

  const rawNumStr = match[1];
  const usesComma = rawNumStr.includes(',');
  const numericVal = parseFloat(rawNumStr.replace(',', '.'));
  if (!Number.isFinite(numericVal)) return targetText;

  const decimalMatch = rawNumStr.match(/[.,](\d+)/);
  const decimals = decimalMatch ? decimalMatch[1].length : 0;

  const currentVal = numericVal * easedProgress;
  let formatted = currentVal.toFixed(decimals);
  if (usesComma) formatted = formatted.replace('.', ',');

  const prefix = targetText.slice(0, match.index);
  const suffix = targetText.slice(match.index + rawNumStr.length);
  return `${prefix}${formatted}${suffix}`;
}

