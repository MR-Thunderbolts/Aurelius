import wordmarkSvgRaw from '@/assets/brand/Vector.svg?raw';
import solidIsotipoSvgRaw from '@/assets/brand/Ellipse 35.svg?raw';
import mosaicIsotipoSvgRaw from '@/assets/brand/Vector-1.svg?raw';
import type { BrandMarkVariant } from '@/types/studio';

export interface BrandMarkMetadata {
  variant: Exclude<BrandMarkVariant, 'none'>;
  label: string;
  fileName: string;
  naturalWidth: number;
  naturalHeight: number;
  minDigitalWidthPx: number;
  safeAreaRule: string;
}

export const BRAND_MARK_SPECS: Record<Exclude<BrandMarkVariant, 'none'>, BrandMarkMetadata> = {
  wordmark: {
    variant: 'wordmark',
    label: 'Wordmark (Vector.svg)',
    fileName: 'Vector.svg',
    naturalWidth: 1320,
    naturalHeight: 308,
    minDigitalWidthPx: 150,
    safeAreaRule: 'Área segura perimetral = X (altura de la letra "l")',
  },
  'isotipo-solid': {
    variant: 'isotipo-solid',
    label: 'Isotipo Sólido (Ellipse 35.svg)',
    fileName: 'Ellipse 35.svg',
    naturalWidth: 278,
    naturalHeight: 278,
    minDigitalWidthPx: 48,
    safeAreaRule: 'Área segura perimetral = 2/3 de su altura',
  },
  'isotipo-mosaic': {
    variant: 'isotipo-mosaic',
    label: 'Isotipo Mosaico (Vector-1.svg)',
    fileName: 'Vector-1.svg',
    naturalWidth: 278,
    naturalHeight: 278,
    minDigitalWidthPx: 48,
    safeAreaRule: 'Área segura perimetral = 2/3 de su altura',
  },
};

const RAW_MAP: Record<Exclude<BrandMarkVariant, 'none'>, string> = {
  wordmark: wordmarkSvgRaw,
  'isotipo-solid': solidIsotipoSvgRaw,
  'isotipo-mosaic': mosaicIsotipoSvgRaw,
};

const imageCache = new Map<string, HTMLImageElement>();
const inflightCache = new Map<string, Promise<HTMLImageElement | null>>();

export function getBrandMarkSafePadding(
  variant: Exclude<BrandMarkVariant, 'none'>,
  renderedHeight: number
): number {
  if (variant === 'wordmark') {
    // La altura de la letra "l" en Vector.svg equivale a 301.8/308 ≈ 0.98 de la altura total; usamos X ≈ 0.32 * altura para marco práctico o altura de X.
    // Específicamente: X = altura de la "l" / proporción escalada. Para evitar recortes excesivos en banners, garantizamos al menos 1/3 de altura y en guías mostramos X = altura "l" * 0.35.
    return Math.round(renderedHeight * 0.38);
  }
  // Isotipo sólido y mosaico: área segura mínima = 2/3 de su altura
  return Math.round((renderedHeight * 2) / 3);
}

export async function getBrandMarkImage(
  variant: BrandMarkVariant,
  hexColor: string
): Promise<HTMLImageElement | null> {
  if (variant === 'none') return null;

  const cacheKey = `${variant}:${hexColor.toUpperCase()}`;
  const cached = imageCache.get(cacheKey);
  if (cached) return cached;

  const inflight = inflightCache.get(cacheKey);
  if (inflight) return inflight;

  const promise = new Promise<HTMLImageElement | null>((resolve) => {
    const rawSvg = RAW_MAP[variant];
    const recolored = rawSvg.replaceAll('#351B59', hexColor);
    const dataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(recolored)}`;

    const img = new Image();
    img.onload = () => {
      imageCache.set(cacheKey, img);
      inflightCache.delete(cacheKey);
      resolve(img);
    };
    img.onerror = () => {
      inflightCache.delete(cacheKey);
      resolve(null);
    };
    img.src = dataUrl;
  });

  inflightCache.set(cacheKey, promise);
  return promise;
}

