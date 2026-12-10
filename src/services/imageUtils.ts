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
