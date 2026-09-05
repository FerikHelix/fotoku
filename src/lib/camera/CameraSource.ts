/**
 * Camera source abstraction layer for Fotoku.
 * Supports current Webcam implementation and future DSLR / external capture hardware.
 */

export type CameraSourceType = 'webcam' | 'dslr';

export interface CameraDeviceInfo {
  deviceId: string;
  label: string;
  groupId?: string;
}

export interface CameraSourceOptions {
  deviceId?: string;
  aspectRatio?: number; // default 4/3
  idealWidth?: number;
  idealHeight?: number;
}

export interface CameraSource {
  /**
   * The identifier of this camera source type
   */
  readonly type: CameraSourceType;

  /**
   * Start the camera stream or connection
   */
  start(options?: CameraSourceOptions): Promise<void>;

  /**
   * Stop all camera activity and release hardware tracks
   */
  stop(): void;

  /**
   * Capture a single frame from the camera as an image Blob
   * @param mirror Whether to flip the captured image horizontally
   */
  capture(mirror?: boolean): Promise<Blob>;

  /**
   * Returns the underlying HTMLVideoElement used for the live preview,
   * or null if preview is not ready/not supported.
   */
  getVideoElement(): HTMLVideoElement | null;

  /**
   * Check if the camera is currently actively streaming
   */
  isActive(): boolean;
}
