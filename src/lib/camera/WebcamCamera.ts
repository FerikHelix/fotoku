import type { CameraSource, CameraSourceOptions, CameraDeviceInfo } from './CameraSource';

export class WebcamCamera implements CameraSource {
  readonly type = 'webcam' as const;
  private stream: MediaStream | null = null;
  private videoElement: HTMLVideoElement | null = null;
  private activeDeviceId?: string;

  constructor() {
    // Check if running in browser
    if (typeof window !== 'undefined') {
      this.videoElement = document.createElement('video');
      this.videoElement.setAttribute('autoplay', '');
      this.videoElement.setAttribute('playsinline', '');
      this.videoElement.muted = true;
    }
  }

  /**
   * Bind an external video element (e.g. from a React ref) for direct display
   */
  public attachVideoElement(el: HTMLVideoElement | null): void {
    if (el) {
      this.videoElement = el;
      if (this.stream) {
        this.videoElement.srcObject = this.stream;
        this.videoElement.play().catch((err) => {
          console.warn('[WebcamCamera] Auto-play was interrupted:', err);
        });
      }
    }
  }

  /**
   * Enumerate all available video input devices
   */
  public static async getAvailableDevices(): Promise<CameraDeviceInfo[]> {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.enumerateDevices) {
      return [];
    }

    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      return devices
        .filter((device) => device.kind === 'videoinput')
        .map((device, index) => ({
          deviceId: device.deviceId,
          label: device.label || `Camera ${index + 1}`,
          groupId: device.groupId,
        }));
    } catch (err) {
      console.error('[WebcamCamera] Failed to enumerate devices:', err);
      return [];
    }
  }

  /**
   * Start webcam streaming with optional constraints
   */
  public async start(options?: CameraSourceOptions): Promise<void> {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      throw new Error('Your browser does not support camera access (getUserMedia API is missing). Please use a modern browser (Chrome, Edge, Safari, Firefox).');
    }

    // Stop existing stream if any
    this.stop();

    this.activeDeviceId = options?.deviceId;

    const videoConstraints: MediaTrackConstraints = {
      aspectRatio: options?.aspectRatio ?? (4 / 3),
      width: { ideal: options?.idealWidth ?? 1280 },
      height: { ideal: options?.idealHeight ?? 960 },
    };

    if (this.activeDeviceId) {
      videoConstraints.deviceId = { exact: this.activeDeviceId };
    } else {
      videoConstraints.facingMode = 'user';
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: videoConstraints,
        audio: false,
      });

      this.stream = stream;

      if (this.videoElement) {
        this.videoElement.srcObject = stream;
        await this.videoElement.play();
      }
    } catch (error: unknown) {
      this.stop();
      throw this.formatCameraError(error);
    }
  }

  /**
   * Stop all camera tracks and detach video stream
   */
  public stop(): void {
    if (this.stream) {
      this.stream.getTracks().forEach((track) => {
        track.stop();
      });
      this.stream = null;
    }

    if (this.videoElement) {
      this.videoElement.srcObject = null;
    }
  }

  /**
   * Capture a single frame from the live stream as a PNG Blob
   */
  public async capture(mirror = false): Promise<Blob> {
    if (!this.videoElement || !this.isActive()) {
      throw new Error('Cannot capture photo: Camera stream is not active.');
    }

    const video = this.videoElement;
    const width = video.videoWidth || 1280;
    const height = video.videoHeight || 960;

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');

    if (!ctx) {
      throw new Error('Failed to create canvas 2D rendering context for photo capture.');
    }

    // Handle horizontal flip if mirror is enabled for the capture
    if (mirror) {
      ctx.translate(width, 0);
      ctx.scale(-1, 1);
    }

    ctx.drawImage(video, 0, 0, width, height);

    return new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error('Failed to convert canvas frame to Blob.'));
        }
      }, 'image/png');
    });
  }

  public getVideoElement(): HTMLVideoElement | null {
    return this.videoElement;
  }

  public isActive(): boolean {
    if (!this.stream) return false;
    return this.stream.getVideoTracks().some((track) => track.readyState === 'live');
  }

  /**
   * Translate browser DOMExceptions to user-friendly messages
   */
  private formatCameraError(error: unknown): Error {
    if (error instanceof DOMException) {
      switch (error.name) {
        case 'NotAllowedError':
        case 'PermissionDeniedError':
          return new Error('Camera access was denied. Please allow camera permissions in your browser address bar.');
        case 'NotFoundError':
        case 'DevicesNotFoundError':
          return new Error('No camera device was found on this computer. Please connect a webcam.');
        case 'NotReadableError':
        case 'TrackStartError':
          return new Error('Camera is currently in use by another application (e.g. Zoom, Teams) or hardware error occurred.');
        case 'OverconstrainedError':
          return new Error('The requested camera resolution or settings are not supported by your camera.');
        case 'SecurityError':
          return new Error('Camera access requires a secure context (HTTPS or localhost).');
        default:
          return new Error(`Camera error: ${error.message || error.name}`);
      }
    }
    if (error instanceof Error) {
      return error;
    }
    return new Error('An unexpected error occurred while accessing the camera.');
  }
}
