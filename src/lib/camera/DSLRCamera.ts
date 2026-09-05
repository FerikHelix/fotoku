import type { CameraSource, CameraSourceOptions } from './CameraSource';

/**
 * Architectural stub for future DSLR Camera integration.
 *
 * Future Implementation Roadmap:
 * - WebUSB API: Direct connection to supported Canon, Nikon, Sony bodies using PTP/IP or MTP protocols.
 * - Local sidecar websocket bridge (e.g. gphoto2-based daemon running on localhost).
 * - Tethered shooting pipeline where shutter release returns a high-resolution RAW/JPEG buffer.
 */
export class DSLRCamera implements CameraSource {
  readonly type = 'dslr' as const;

  public async start(_options?: CameraSourceOptions): Promise<void> {
    throw new Error(
      'DSLR Camera integration is an upcoming feature in Fotoku. Please select the Webcam source to take photos now.'
    );
  }

  public stop(): void {
    // Teardown WebUSB or PTP tethered session when implemented
  }

  public async capture(_mirror = false): Promise<Blob> {
    throw new Error('DSLR Capture not implemented yet.');
  }

  public getVideoElement(): HTMLVideoElement | null {
    // In DSLR mode, preview is either a simulated MJPEG stream over Canvas/Video
    // or live-view frames piped via WebUSB.
    return null;
  }

  public isActive(): boolean {
    return false;
  }
}
