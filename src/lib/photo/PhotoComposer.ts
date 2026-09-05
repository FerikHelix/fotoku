/**
 * PhotoComposer handles pure Canvas-based composition of:
 * Layer 1: Background
 * Layer 2: Camera Image (with optional filter)
 * Layer 3: Frame Overlay
 * Layer 4: Event Branding
 *
 * It also supports conceptual output engines including 2x6 Photo Strip composition.
 * It is completely decoupled from UI and camera hardware.
 */

import type { PhotoFilter } from '../../data/assets';

export type OutputMode = 'digital' | 'strip';

export interface ComposeOptions {
  canvasWidth?: number;  // default 1600
  canvasHeight?: number; // default 1200 (4:3)
  backgroundColor?: string;
  backgroundImageUrl?: string;
  frameImageUrl?: string;
  mirrorCamera?: boolean;
  filter?: PhotoFilter;
  eventTitle?: string;
}

export interface StripComposeOptions {
  stripWidth?: number;   // default 600
  stripHeight?: number;  // default 1800 (2:6 aspect)
  backgroundColor?: string;
  eventTitle?: string;
  sessionCode?: string;
}

function getCanvasFilterString(filter?: PhotoFilter): string {
  switch (filter) {
    case 'warm':
      return 'sepia(25%) saturate(115%) brightness(102%)';
    case 'vintage':
      return 'sepia(38%) contrast(92%) brightness(104%) saturate(85%)';
    case 'bw':
      return 'grayscale(100%) contrast(112%)';
    case 'soft':
      return 'brightness(104%) contrast(96%)';
    case 'original':
    default:
      return 'none';
  }
}

export class PhotoComposer {
  private width: number;
  private height: number;

  constructor(width = 1600, height = 1200) {
    this.width = width;
    this.height = height;
  }

  /**
   * Helper to load an image source (URL or Blob) into an HTMLImageElement
   */
  public static loadImage(src: string | Blob): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      let objectUrl: string | null = null;

      img.crossOrigin = 'anonymous';

      img.onload = () => {
        if (objectUrl) {
          URL.revokeObjectURL(objectUrl);
        }
        resolve(img);
      };

      img.onerror = (err) => {
        if (objectUrl) {
          URL.revokeObjectURL(objectUrl);
        }
        reject(new Error(`Failed to load image: ${err}`));
      };

      if (src instanceof Blob) {
        objectUrl = URL.createObjectURL(src);
        img.src = objectUrl;
      } else {
        img.src = src;
      }
    });
  }

  /**
   * Compose the final photo booth image.
   *
   * @param cameraImage Blob or ImageSource of the captured frame
   * @param options Background, frame, mirror, filter, and eventTitle settings
   * @returns Composed image as a PNG Blob
   */
  public async compose(
    cameraImage: Blob | HTMLImageElement,
    options: ComposeOptions = {}
  ): Promise<Blob> {
    const width = options.canvasWidth ?? this.width;
    const height = options.canvasHeight ?? this.height;

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');

    if (!ctx) {
      throw new Error('Failed to create Canvas 2D rendering context.');
    }

    // High quality image smoothing
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    // ----------------------------------------------------
    // LAYER 1: Background
    // ----------------------------------------------------
    if (options.backgroundImageUrl) {
      try {
        const bgImg = await PhotoComposer.loadImage(options.backgroundImageUrl);
        ctx.drawImage(bgImg, 0, 0, width, height);
      } catch (err) {
        console.warn('[PhotoComposer] Could not load background image, falling back to color:', err);
        ctx.fillStyle = options.backgroundColor || '#0c0d12';
        ctx.fillRect(0, 0, width, height);
      }
    } else {
      ctx.fillStyle = options.backgroundColor || '#0c0d12';
      ctx.fillRect(0, 0, width, height);
    }

    // ----------------------------------------------------
    // LAYER 2: Camera Image
    // ----------------------------------------------------
    const photoImg =
      cameraImage instanceof Blob
        ? await PhotoComposer.loadImage(cameraImage)
        : cameraImage;

    ctx.save();

    // Center & cover crop camera image to maintain aspect ratio
    const imgAspect = photoImg.naturalWidth / photoImg.naturalHeight || 4 / 3;
    const canvasAspect = width / height;

    let drawW = width;
    let drawH = height;
    let drawX = 0;
    let drawY = 0;

    if (imgAspect > canvasAspect) {
      drawH = height;
      drawW = height * imgAspect;
      drawX = (width - drawW) / 2;
    } else {
      drawW = width;
      drawH = width / imgAspect;
      drawY = (height - drawH) / 2;
    }

    // Apply Filter per Requirement 18
    if (options.filter && options.filter !== 'original') {
      ctx.filter = getCanvasFilterString(options.filter);
    }

    if (options.mirrorCamera) {
      ctx.translate(width, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(photoImg, width - (drawX + drawW), drawY, drawW, drawH);
    } else {
      ctx.drawImage(photoImg, drawX, drawY, drawW, drawH);
    }

    ctx.restore();

    // ----------------------------------------------------
    // LAYER 3: Frame Overlay
    // ----------------------------------------------------
    if (options.frameImageUrl) {
      try {
        const frameImg = await PhotoComposer.loadImage(options.frameImageUrl);
        ctx.drawImage(frameImg, 0, 0, width, height);
      } catch (err) {
        console.warn('[PhotoComposer] Could not load frame overlay:', err);
      }
    }

    // ----------------------------------------------------
    // LAYER 4: Event Title Branding per Requirement 20
    // ----------------------------------------------------
    if (options.eventTitle && options.eventTitle.trim()) {
      ctx.save();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.font = '600 22px Outfit, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
      ctx.shadowBlur = 10;
      ctx.fillText(options.eventTitle.trim(), width / 2, height - 20);
      ctx.restore();
    }

    // ----------------------------------------------------
    // EXPORT: Convert to Blob (image/png)
    // ----------------------------------------------------
    return new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          if (blob) {
            resolve(blob);
          } else {
            reject(new Error('Canvas export to PNG Blob failed.'));
          }
        },
        'image/png',
        1.0
      );
    });
  }

  /**
   * Compose a classic 2x6 vertical photo strip from 3 or 4 captured photos.
   * Requirement 22: Local photo strip composition.
   */
  public static async composePhotoStrip(
    photoBlobs: Blob[],
    options: StripComposeOptions = {}
  ): Promise<Blob> {
    if (photoBlobs.length === 0) {
      throw new Error('At least one photo is required to create a photo strip.');
    }

    const width = options.stripWidth ?? 600;
    const height = options.stripHeight ?? 1800;

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');

    if (!ctx) {
      throw new Error('Failed to create Canvas context for photo strip.');
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    // Strip background
    ctx.fillStyle = options.backgroundColor || '#0e0f14';
    ctx.fillRect(0, 0, width, height);

    // Subtle outer border
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, width - 4, height - 4);

    const count = Math.min(photoBlobs.length, 4);
    const sideMargin = 36;
    const topMargin = 40;
    const bottomReserved = 160; // Space for branding & session info
    const availableHeight = height - topMargin - bottomReserved;
    const gap = 20;

    const photoWidth = width - sideMargin * 2;
    const totalGaps = (count - 1) * gap;
    const photoHeight = (availableHeight - totalGaps) / count;

    // Render individual photos
    for (let i = 0; i < count; i++) {
      const img = await PhotoComposer.loadImage(photoBlobs[i]);
      const photoY = topMargin + i * (photoHeight + gap);

      // Photo frame card
      ctx.save();
      ctx.fillStyle = '#161822';
      ctx.fillRect(sideMargin, photoY, photoWidth, photoHeight);

      // Center crop image to fit
      const imgAspect = img.naturalWidth / img.naturalHeight;
      const slotAspect = photoWidth / photoHeight;

      let sX = 0, sY = 0, sW = img.naturalWidth, sH = img.naturalHeight;
      if (imgAspect > slotAspect) {
        sW = img.naturalHeight * slotAspect;
        sX = (img.naturalWidth - sW) / 2;
      } else {
        sH = img.naturalWidth / slotAspect;
        sY = (img.naturalHeight - sH) / 2;
      }

      ctx.drawImage(img, sX, sY, sW, sH, sideMargin, photoY, photoWidth, photoHeight);

      // Subtle border on each photo
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
      ctx.lineWidth = 2;
      ctx.strokeRect(sideMargin, photoY, photoWidth, photoHeight);

      ctx.restore();
    }

    // ----------------------------------------------------
    // Strip Footer: Branding & Event Title
    // ----------------------------------------------------
    ctx.save();
    ctx.textAlign = 'center';

    // Event title if provided
    const footerY = height - 110;
    if (options.eventTitle && options.eventTitle.trim()) {
      ctx.fillStyle = '#f43f5e';
      ctx.font = 'bold 20px Outfit, sans-serif';
      ctx.fillText(options.eventTitle.trim().toUpperCase(), width / 2, footerY);
    }

    // Fotoku Brand
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 28px Outfit, sans-serif';
    ctx.fillText('FOTOKU', width / 2, footerY + 36);

    // Tagline & Session Code
    ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.font = '500 13px Outfit, sans-serif';
    const tag = options.sessionCode
      ? `Take a photo. Make it yours. • ${options.sessionCode}`
      : 'Take a photo. Make it yours. — by FerikHelix';
    ctx.fillText(tag, width / 2, footerY + 62);

    ctx.restore();

    return new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else reject(new Error('Canvas export to PNG strip failed.'));
        },
        'image/png',
        1.0
      );
    });
  }

  /**
   * Format timestamp in format: photo-booth-YYYY-MM-DD-HH-mm-ss.png
   */
  public static generateFilename(date = new Date()): string {
    const pad = (n: number) => String(n).padStart(2, '0');
    const year = date.getFullYear();
    const month = pad(date.getMonth() + 1);
    const day = pad(date.getDate());
    const hours = pad(date.getHours());
    const minutes = pad(date.getMinutes());
    const seconds = pad(date.getSeconds());

    return `photo-booth-${year}-${month}-${day}-${hours}-${minutes}-${seconds}.png`;
  }

  /**
   * Trigger local browser file download with the generated filename
   */
  public static downloadPhoto(blob: Blob, filename?: string): void {
    const targetFilename = filename || PhotoComposer.generateFilename();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = targetFilename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);

    setTimeout(() => {
      URL.revokeObjectURL(url);
    }, 1500);
  }
}
