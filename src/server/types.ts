/**
 * Typed WebSocket protocol for Fotoku local device communication.
 * Phase 3C: Real-time Customer Session & Photo Delivery metadata.
 */

export type DeviceType = 'booth' | 'admin';

export type BoothStatusState = 'ready' | 'busy' | 'completed' | 'error' | 'starting';

export interface PhotoMetadata {
  photoId: string;
  sessionId: string;
  sessionCode: string;
  index: number;
  width: number;
  height: number;
  createdAt: number;
  filename: string;
  thumbnailUrl: string;
  fullUrl: string;
}

export interface ActiveSessionSummary {
  id: string;
  code: string;
  customerName: string;
  whatsappNumber?: string;
  photoCount: number;
  status: string;
  photos: PhotoMetadata[];
}

export interface SystemState {
  boothStatus: BoothStatusState;
  cameraReady: boolean;
  activeSession: ActiveSessionSummary | null;
  devices: {
    boothConnected: boolean;
    adminCount: number;
  };
  lanUrl: string;
  pairCode: string;
}

// Client -> Server messages
export type ClientMessage =
  | {
      type: 'REGISTER';
      device: DeviceType;
      pairCode?: string;
    }
  | {
      type: 'PING';
    }
  | {
      type: 'BOOTH_UPDATE';
      status?: BoothStatusState;
      cameraReady?: boolean;
      activeSession?: ActiveSessionSummary | null;
    }
  | {
      type: 'PHOTO_CAPTURED';
      photo: PhotoMetadata;
    }
  | {
      type: 'SESSION_CREATED';
      session: ActiveSessionSummary;
    }
  | {
      type: 'SESSION_UPDATED';
      session: ActiveSessionSummary;
    }
  | {
      type: 'SESSION_COMPLETED';
      sessionId: string;
      sessionCode: string;
    }
  | {
      type: 'REQUEST_STATE';
    }
  | {
      type: 'RESET_BOOTH';
    };

// Server -> Client messages
export type ServerMessage =
  | {
      type: 'REGISTER_RESULT';
      success: boolean;
      device: DeviceType;
      error?: string;
      state?: SystemState;
    }
  | {
      type: 'PONG';
    }
  | {
      type: 'STATE_BROADCAST';
      state: SystemState;
    }
  | {
      type: 'PHOTO_CAPTURED';
      photo: PhotoMetadata;
    }
  | {
      type: 'SESSION_COMPLETED';
      sessionId: string;
      sessionCode: string;
    }
  | {
      type: 'SERVER_STATE';
      state: SystemState;
    }
  | {
      type: 'RESET_BOOTH';
    }
  | {
      type: 'ERROR';
      message: string;
    };
