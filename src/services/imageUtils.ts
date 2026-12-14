export interface CompressedImageResult {
  dataUrl: string;
  blob: Blob;
  sizeKB: number;
  width: number;
  height: number;
}

interface CompressOptions {
  maxWidth?: number;
  maxHeight?: number;
  maxDataUrlChars?: number;
  preserveTransparency?: boolean;
}

function loadImageElement(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Unable to decode image file.'));
    };
    img.src = objectUrl;
  });
}

function dataUrlToBlob(dataUrl: string): Blob {
  const [header, base64] = dataUrl.split(',');
  const mimeMatch = header.match(/data:([^;]+)/);
  const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg';
  const binary = atob(base64 || '');
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

/**
 * Resizes and compresses an uploaded image in-browser so it stays compact
 * for fast page loads, localStorage caching, and Firestore document limits.
 */
export async function compressImageFile(
  file: File,
  options: CompressOptions = {}
): Promise<CompressedImageResult> {
  const maxWidth = options.maxWidth ?? 1280;
  const maxHeight = options.maxHeight ?? 900;
  const maxDataUrlChars = options.maxDataUrlChars ?? 220_000; // ~165 KB binary
  const preserveTransparency = Boolean(options.preserveTransparency && file.type === 'image/png');

  const img = await loadImageElement(file);
  const naturalW = img.naturalWidth || img.width || 1;
  const naturalH = img.naturalHeight || img.height || 1;

  let scale = Math.min(1, maxWidth / naturalW, maxHeight / naturalH);
  let targetW = Math.max(1, Math.round(naturalW * scale));
  let targetH = Math.max(1, Math.round(naturalH * scale));

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Browser canvas is unavailable for image processing.');
  }

  const drawAtSize = (w: number, h: number, fillWhite: boolean) => {
    canvas.width = w;
    canvas.height = h;
    ctx.clearRect(0, 0, w, h);
    if (fillWhite) {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, w, h);
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, w, h);
  };

  // Try PNG first only for small transparent logos
  if (preserveTransparency) {
    drawAtSize(targetW, targetH, false);
    const pngUrl = canvas.toDataURL('image/png');
    if (pngUrl.length <= maxDataUrlChars) {
      const blob = dataUrlToBlob(pngUrl);
      return {
        dataUrl: pngUrl,
        blob,
        sizeKB: Math.max(1, Math.round(blob.size / 1024)),
        width: targetW,
        height: targetH
      };
    }
  }

  // Progressive quality & dimension scaling for compact JPEG output
  const qualities = [0.8, 0.68, 0.56, 0.45];
  let bestDataUrl = '';

  for (let pass = 0; pass < 3; pass++) {
    drawAtSize(targetW, targetH, true);
    for (const q of qualities) {
      const candidate = canvas.toDataURL('image/jpeg', q);
      bestDataUrl = candidate;
      if (candidate.length <= maxDataUrlChars) {
        const blob = dataUrlToBlob(candidate);
        return {
          dataUrl: candidate,
          blob,
          sizeKB: Math.max(1, Math.round(blob.size / 1024)),
          width: targetW,
          height: targetH
        };
      }
    }
    // Still larger than budget — scale dimensions down 25% and retry
    scale *= 0.75;
    targetW = Math.max(240, Math.round(naturalW * scale));
    targetH = Math.max(160, Math.round(naturalH * scale));
  }

  const blob = dataUrlToBlob(bestDataUrl);
  return {
    dataUrl: bestDataUrl,
    blob,
    sizeKB: Math.max(1, Math.round(blob.size / 1024)),
    width: targetW,
    height: targetH
  };
}

export const CLIENT_LOGO_ALLOWED_TYPES = [
  'image/png',
  'image/svg+xml',
  'image/webp',
  'image/jpeg'
] as const;

export const CLIENT_LOGO_MAX_BYTES = 5 * 1024 * 1024; // 5 MB

/**
 * Strips script tags, foreignObject elements, and inline event handlers from uploaded SVG markup
 * before encoding as a safe data URL / Blob.
 */
function sanitizeSvgMarkup(rawSvg: string): string {
  const trimmed = rawSvg.trim();
  if (!/<svg[\s>]/i.test(trimmed)) {
    throw new Error('Invalid SVG file. The file must contain a valid <svg> root element.');
  }
  return trimmed
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/javascript:/gi, '');
}

/**
 * Prepares an official client logo file (PNG, SVG, WebP, or JPG) for storage & display:
 * - Preserves crisp vector quality & original colors for SVG files
 * - Preserves alpha transparency & original colors for PNG/WebP files
 * - Optimizes dimensions and payload size for fast rendering & Firestore/Storage reliability
 */
export async function prepareClientLogoFile(file: File): Promise<CompressedImageResult> {
  const fileExt = file.name.split('.').pop()?.toLowerCase() || '';
  const isSvg = file.type === 'image/svg+xml' || fileExt === 'svg';
  const isAllowed =
    isSvg ||
    CLIENT_LOGO_ALLOWED_TYPES.includes(file.type as (typeof CLIENT_LOGO_ALLOWED_TYPES)[number]) ||
    ['png', 'webp', 'jpg', 'jpeg'].includes(fileExt);

  if (!isAllowed) {
    throw new Error('Unsupported logo format. Please upload a PNG, SVG, WebP, or JPG file.');
  }
  if (file.size > CLIENT_LOGO_MAX_BYTES) {
    throw new Error('Logo file exceeds 5 MB limit. Please select a smaller file.');
  }

  if (isSvg) {
    const rawText = await file.text();
    const safeSvg = sanitizeSvgMarkup(rawText);
    const encoded = btoa(unescape(encodeURIComponent(safeSvg)));
    const dataUrl = `data:image/svg+xml;base64,${encoded}`;
    if (dataUrl.length > 420_000) {
      throw new Error('SVG file is too large after encoding. Please simplify or optimize the SVG under 300 KB.');
    }
    const blob = new Blob([safeSvg], { type: 'image/svg+xml' });
    return {
      dataUrl,
      blob,
      sizeKB: Math.max(1, Math.round(blob.size / 1024)),
      width: 480,
      height: 160
    };
  }

  const preserveAlpha = file.type === 'image/png' || file.type === 'image/webp' || fileExt === 'png' || fileExt === 'webp';
  return compressImageFile(file, {
    maxWidth: 720,
    maxHeight: 360,
    maxDataUrlChars: 240_000,
    preserveTransparency: preserveAlpha
  });
}

