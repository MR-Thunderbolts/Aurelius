import type { GraphicResourceId } from '@/types/studio';

export interface ResourceSpec {
  id: GraphicResourceId;
  label: string;
  subtitle: string;
  imagePath: string | null;
}

export const GRAPHIC_RESOURCES: Record<GraphicResourceId, ResourceSpec> = {
  'roman-column': {
    id: 'roman-column',
    label: 'Columnas Romanas',
    subtitle: 'Capitel corintio + fuste estriado',
    imagePath: '/resources/roman-column.png',
  },
  'roman-arch': {
    id: 'roman-arch',
    label: 'Arco Triunfal',
    subtitle: 'Bóveda artesonada y dovelas',
    imagePath: '/resources/roman-arch.png',
  },
  'roman-bust': {
    id: 'roman-bust',
    label: 'Busto Clásico',
    subtitle: 'Escultura mármol claroscuro',
    imagePath: '/resources/roman-bust.png',
  },
  'pantheon-dome': {
    id: 'pantheon-dome',
    label: 'Cúpula Panteón',
    subtitle: 'Bóveda y casetones en perspectiva',
    imagePath: '/resources/pantheon-dome.png',
  },
  'roman-coin': {
    id: 'roman-coin',
    label: 'Moneda Denario',
    subtitle: 'Relieve clásico de plata',
    imagePath: '/resources/roman-coin.png',
  },
  'laurel-wreath': {
    id: 'laurel-wreath',
    label: 'Corona de Laurel',
    subtitle: 'Emblema escultórico simétrico',
    imagePath: '/resources/laurel-wreath.png',
  },
  'digital-wave': {
    id: 'digital-wave',
    label: 'Trama Halftone',
    subtitle: 'Bandas orgánicas Aurelius',
    imagePath: null,
  },
};

export const RESOURCE_LIST: readonly ResourceSpec[] = [
  GRAPHIC_RESOURCES['roman-column'],
  GRAPHIC_RESOURCES['roman-arch'],
  GRAPHIC_RESOURCES['roman-bust'],
  GRAPHIC_RESOURCES['pantheon-dome'],
  GRAPHIC_RESOURCES['roman-coin'],
  GRAPHIC_RESOURCES['laurel-wreath'],
  GRAPHIC_RESOURCES['digital-wave'],
] as const;

export interface ResourceLuminanceMap {
  id: GraphicResourceId;
  width: number;
  height: number;
  data: Float32Array;
}

const lumaCache = new Map<GraphicResourceId, ResourceLuminanceMap>();
const inflightLoads = new Map<GraphicResourceId, Promise<ResourceLuminanceMap | null>>();

function extractLuminanceMap(
  id: GraphicResourceId,
  img: HTMLImageElement
): ResourceLuminanceMap {
  const natW = Math.max(1, img.naturalWidth);
  const natH = Math.max(1, img.naturalHeight);

  // 1. Scan downsampled plate to find tight bounding box of non-black architectural pixels
  const scanMax = 240;
  const scanW = natW >= natH ? scanMax : Math.max(48, Math.round((scanMax * natW) / natH));
  const scanH = natW >= natH ? Math.max(48, Math.round((scanMax * natH) / natW)) : scanMax;

  const scanCanvas = document.createElement('canvas');
  scanCanvas.width = scanW;
  scanCanvas.height = scanH;
  const scanCtx = scanCanvas.getContext('2d');

  let sx = 0;
  let sy = 0;
  let sw = natW;
  let sh = natH;

  if (scanCtx) {
    scanCtx.drawImage(img, 0, 0, scanW, scanH);
    const scanPx = scanCtx.getImageData(0, 0, scanW, scanH).data;
    let minX = scanW;
    let maxX = 0;
    let minY = scanH;
    let maxY = 0;

    for (let y = 0; y < scanH; y++) {
      for (let x = 0; x < scanW; x++) {
        const idx = (y * scanW + x) * 4;
        const lum =
          (0.2126 * scanPx[idx] + 0.7152 * scanPx[idx + 1] + 0.0722 * scanPx[idx + 2]) / 255;
        if (lum >= 0.08) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }

    if (maxX > minX && maxY > minY) {
      const marginX = Math.max(1, Math.round((maxX - minX) * 0.02));
      const marginY = Math.max(1, Math.round((maxY - minY) * 0.02));
      const cMinX = Math.max(0, minX - marginX);
      const cMaxX = Math.min(scanW - 1, maxX + marginX);
      const cMinY = Math.max(0, minY - marginY);
      const cMaxY = Math.min(scanH - 1, maxY + marginY);

      sx = Math.floor((cMinX / scanW) * natW);
      sy = Math.floor((cMinY / scanH) * natH);
      sw = Math.max(16, Math.ceil(((cMaxX - cMinX + 1) / scanW) * natW));
      sh = Math.max(16, Math.ceil(((cMaxY - cMinY + 1) / scanH) * natH));
    }
  }

  // 2. Sample only the tight cropped region into the cached luminance map
  const targetMaxDim = 320;
  const aspect = sw / Math.max(1, sh);
  const width =
    aspect >= 1 ? targetMaxDim : Math.max(80, Math.round(targetMaxDim * aspect));
  const height =
    aspect >= 1 ? Math.max(80, Math.round(targetMaxDim / aspect)) : targetMaxDim;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  const data = new Float32Array(width * height);
  if (!ctx) {
    return { id, width, height, data };
  }

  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, width, height);
  const pixels = ctx.getImageData(0, 0, width, height).data;

  for (let i = 0; i < width * height; i++) {
    const idx = i * 4;
    const lum = (0.2126 * pixels[idx] + 0.7152 * pixels[idx + 1] + 0.0722 * pixels[idx + 2]) / 255;
    const normalized = lum < 0.07 ? 0 : Math.min(1, (lum - 0.07) / 0.88);
    data[i] = Math.pow(normalized, 0.8);
  }

  return { id, width, height, data };
}

export async function loadResourceLuminance(
  id: GraphicResourceId
): Promise<ResourceLuminanceMap | null> {
  if (id === 'digital-wave') return null;

  const cached = lumaCache.get(id);
  if (cached) return cached;

  const inflight = inflightLoads.get(id);
  if (inflight) return inflight;

  const spec = GRAPHIC_RESOURCES[id];
  const imagePath = spec.imagePath;
  if (!imagePath || typeof Image === 'undefined') return null;

  const promise = new Promise<ResourceLuminanceMap | null>((resolve) => {
    const img = new Image();
    img.onload = () => {
      const map = extractLuminanceMap(id, img);
      lumaCache.set(id, map);
      inflightLoads.delete(id);
      resolve(map);
    };
    img.onerror = () => {
      inflightLoads.delete(id);
      resolve(null);
    };
    img.src = imagePath;
  });

  inflightLoads.set(id, promise);
  return promise;
}

export function sampleLuminance(
  map: ResourceLuminanceMap,
  u: number,
  v: number
): number {
  if (u < 0 || u > 1 || v < 0 || v > 1) return 0;
  const fx = u * (map.width - 1);
  const fy = v * (map.height - 1);
  const x0 = Math.floor(fx);
  const y0 = Math.floor(fy);
  const x1 = Math.min(map.width - 1, x0 + 1);
  const y1 = Math.min(map.height - 1, y0 + 1);
  const tx = fx - x0;
  const ty = fy - y0;

  const v00 = map.data[y0 * map.width + x0];
  const v10 = map.data[y0 * map.width + x1];
  const v01 = map.data[y1 * map.width + x0];
  const v11 = map.data[y1 * map.width + x1];

  const top = v00 + (v10 - v00) * tx;
  const bottom = v01 + (v11 - v01) * tx;
  return top + (bottom - top) * ty;
}
