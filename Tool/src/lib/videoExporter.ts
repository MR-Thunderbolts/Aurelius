import { getBrandMarkImage } from '@/lib/brandAssets';
import { BRAND_COLORS } from '@/lib/brandTokens';
import { canvasEngine } from '@/lib/canvasEngine';
import { evaluateAccentContrast } from '@/lib/contrast';
import { ensureBrandFontsReady } from '@/lib/fonts';
import { CANVAS_PRESETS } from '@/lib/presets';
import { loadResourceLuminance } from '@/lib/resourceLoader';
import type { StudioState, VideoFormat } from '@/types/studio';

export interface VideoExportProgress {
  frameIndex: number;
  totalFrames: number;
  percent: number;
  elapsedSec: number;
  etaSec: number;
}

export interface VideoExportResult {
  blob: Blob;
  mimeType: string;
  extension: 'mp4' | 'webm';
  fileName: string;
  usedFallbackCodec: boolean;
}

function selectSupportedMimeType(preferred: VideoFormat): {
  mimeType: string;
  extension: 'mp4' | 'webm';
  usedFallback: boolean;
} {
  if (typeof MediaRecorder === 'undefined') {
    throw new Error('MediaRecorder no está soportado en este navegador.');
  }

  const mp4Candidates = [
    'video/mp4;codecs=avc1.42E01E',
    'video/mp4;codecs=avc1',
    'video/mp4',
  ];
  const webmCandidates = [
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm',
  ];

  const primary = preferred === 'mp4' ? mp4Candidates : webmCandidates;
  const secondary = preferred === 'mp4' ? webmCandidates : mp4Candidates;

  for (const mime of primary) {
    if (MediaRecorder.isTypeSupported(mime)) {
      return {
        mimeType: mime,
        extension: mime.startsWith('video/mp4') ? 'mp4' : 'webm',
        usedFallback: false,
      };
    }
  }

  for (const mime of secondary) {
    if (MediaRecorder.isTypeSupported(mime)) {
      return {
        mimeType: mime,
        extension: mime.startsWith('video/mp4') ? 'mp4' : 'webm',
        usedFallback: true,
      };
    }
  }

  return {
    mimeType: '',
    extension: preferred,
    usedFallback: true,
  };
}

export async function exportMotionVideo(
  state: StudioState,
  loadedImage: HTMLImageElement | null,
  onProgress: (progress: VideoExportProgress) => void,
  signal?: AbortSignal
): Promise<VideoExportResult> {
  await ensureBrandFontsReady();

  const preset = CANVAS_PRESETS[state.presetId];
  const { fps, durationSec, format, exportScale } = state.motion;
  const totalFrames = Math.max(2, Math.round(durationSec * fps));

  const contrast = evaluateAccentContrast(state.mode, state.accent);
  const markHex = BRAND_COLORS[contrast.brandMarkToken].hex;
  const [brandMarkImg, resourceLuma] = await Promise.all([
    getBrandMarkImage(state.brandMark.variant, markHex),
    loadResourceLuminance(state.mosaic.resource),
  ]);

  const offscreen = document.createElement('canvas');
  offscreen.width = preset.width * exportScale;
  offscreen.height = preset.height * exportScale;

  const ctx = offscreen.getContext('2d');
  if (!ctx) {
    throw new Error('No se pudo inicializar el contexto 2D para exportación de video.');
  }

  const { mimeType, extension, usedFallback } = selectSupportedMimeType(format);

  // Capture stream with explicit manual frame mode (0 FPS) when supported
  const captureFn = (offscreen as HTMLCanvasElement & {
    captureStream?: (fps?: number) => MediaStream;
  }).captureStream;
  if (!captureFn) {
    throw new Error('canvas.captureStream no está disponible en este navegador.');
  }

  const stream = captureFn.call(offscreen, 0);
  const videoTrack = stream.getVideoTracks()[0] as MediaStreamTrack & {
    requestFrame?: () => void;
  };

  const recorderOptions: MediaRecorderOptions = {
    videoBitsPerSecond: exportScale === 2 ? 14_000_000 : 8_000_000,
  };
  if (mimeType) {
    recorderOptions.mimeType = mimeType;
  }

  const recorder = new MediaRecorder(stream, recorderOptions);
  const chunks: BlobPart[] = [];

  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) {
      chunks.push(ev.data);
    }
  };

  const stoppedPromise = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => {
      const finalType = mimeType || recorder.mimeType || `video/${extension}`;
      resolve(new Blob(chunks, { type: finalType }));
    };
    recorder.onerror = () => {
      reject(new Error('Error durante la codificación de video en MediaRecorder.'));
    };
  });

  const frameDelayMs = Math.max(8, Math.round(1000 / fps));
  const startTime = performance.now();

  recorder.start(250);

  try {
    for (let frame = 0; frame < totalFrames; frame++) {
      if (signal?.aborted) {
        recorder.stop();
        stream.getTracks().forEach((t) => t.stop());
        throw new DOMException('Exportación cancelada por el usuario.', 'AbortError');
      }

      canvasEngine.renderFrame(
        ctx,
        state,
        frame,
        totalFrames,
        loadedImage,
        brandMarkImg,
        resourceLuma,
        {
          scale: exportScale,
          includeGuides: false,
          isAnimated: true,
        }
      );

      if (typeof videoTrack?.requestFrame === 'function') {
        videoTrack.requestFrame();
      }

      const elapsedSec = (performance.now() - startTime) / 1000;
      const doneFraction = (frame + 1) / totalFrames;
      const etaSec = doneFraction > 0.02 ? (elapsedSec / doneFraction) * (1 - doneFraction) : 0;

      onProgress({
        frameIndex: frame + 1,
        totalFrames,
        percent: Math.round(doneFraction * 100),
        elapsedSec,
        etaSec,
      });

      await new Promise((r) => setTimeout(r, frameDelayMs));
    }

    recorder.stop();
    const blob = await stoppedPromise;
    stream.getTracks().forEach((t) => t.stop());

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    return {
      blob,
      mimeType: blob.type,
      extension,
      fileName: `aurelius-${state.presetId}-${timestamp}.${extension}`,
      usedFallbackCodec: usedFallback,
    };
  } catch (err) {
    stream.getTracks().forEach((t) => t.stop());
    if (recorder.state !== 'inactive') {
      try {
        recorder.stop();
      } catch {
        // ignore stop error during abort
      }
    }
    throw err;
  }
}

