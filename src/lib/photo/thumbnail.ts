/**
 * High-performance, client-side thumbnail generation using HTML5 Canvas.
 * Resizes 1600x1200 originals down to ~320x240 JPEG for rapid local network transmission.
 */

export async function createThumbnailBlob(
  photoBlob: Blob,
  targetWidth = 320,
  quality = 0.8
): Promise<Blob> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return photoBlob;
  }

  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(photoBlob);

    img.onload = () => {
      URL.revokeObjectURL(url);

      const aspect = img.width > 0 && img.height > 0 ? img.width / img.height : 4 / 3;
      const targetHeight = Math.round(targetWidth / aspect);

      const canvas = document.createElement('canvas');
      canvas.width = targetWidth;
      canvas.height = targetHeight;

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(photoBlob);
        return;
      }

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'medium';
      ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

      canvas.toBlob(
        (thumbBlob) => {
          if (thumbBlob) {
            resolve(thumbBlob);
          } else {
            resolve(photoBlob);
          }
        },
        'image/jpeg',
        quality
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('[createThumbnailBlob] Could not decode image Blob'));
    };

    img.src = url;
  });
}
