import { WebSocketServer, WebSocket } from 'ws';
import type {
  ClientMessage,
  ServerMessage,
  SystemState,
  PhotoMetadata,
  ActiveSessionSummary,
  DeviceType,
} from './types';

interface ClientSocket extends WebSocket {
  isAlive: boolean;
  deviceType?: DeviceType;
  isPaired?: boolean;
}

export interface BoothServerOptions {
  wsPort: number;
  httpPort: number;
  lanIp: string;
  pairCode: string;
}

export class BoothWebSocketServer {
  private wss: WebSocketServer;
  private state: SystemState;
  private pairCode: string;
  private heartbeatInterval: NodeJS.Timeout | null = null;

  constructor(options: BoothServerOptions) {
    this.pairCode = options.pairCode;

    this.state = {
      boothStatus: 'ready',
      cameraReady: true,
      activeSession: null,
      devices: {
        boothConnected: false,
        adminCount: 0,
      },
      lanUrl: `http://${options.lanIp}:${options.httpPort}`,
      pairCode: options.pairCode,
    };

    this.wss = new WebSocketServer({
      port: options.wsPort,
      host: '0.0.0.0', // Bind to LAN interface
    });

    this.init();
  }

  private init(): void {
    this.wss.on('connection', (ws: ClientSocket) => {
      ws.isAlive = true;

      ws.on('pong', () => {
        ws.isAlive = true;
      });

      ws.on('message', (raw: string) => {
        try {
          const msg = JSON.parse(raw.toString()) as ClientMessage;
          this.handleClientMessage(ws, msg);
        } catch (err) {
          console.error('[WebSocketServer] Error parsing client message:', err);
          this.send(ws, { type: 'ERROR', message: 'Malformed JSON message payload.' });
        }
      });

      ws.on('close', () => {
        this.handleClientDisconnect(ws);
      });

      ws.on('error', (err) => {
        console.warn('[WebSocketServer] Socket error:', err);
      });
    });

    // Heartbeat every 15 seconds to detect lost Wi-Fi connections
    this.heartbeatInterval = setInterval(() => {
      this.wss.clients.forEach((client) => {
        const ws = client as ClientSocket;
        if (!ws.isAlive) {
          ws.terminate();
          return;
        }
        ws.isAlive = false;
        ws.ping();
      });
    }, 15000);

    console.log(`[WebSocketServer] Running on ws://0.0.0.0:${this.wss.options.port}`);
  }

  private handleClientMessage(ws: ClientSocket, msg: ClientMessage): void {
    switch (msg.type) {
      case 'REGISTER': {
        if (msg.device === 'booth') {
          // Booth auto-registers
          ws.deviceType = 'booth';
          ws.isPaired = true;
          this.state.devices.boothConnected = true;

          this.send(ws, {
            type: 'REGISTER_RESULT',
            success: true,
            device: 'booth',
            state: this.state,
          });

          this.broadcastState();
        } else if (msg.device === 'admin') {
          // Admin (phone) must supply matching 6-digit pair code
          if (msg.pairCode === this.pairCode) {
            ws.deviceType = 'admin';
            ws.isPaired = true;
            this.state.devices.adminCount = this.getPairedAdminCount();

            this.send(ws, {
              type: 'REGISTER_RESULT',
              success: true,
              device: 'admin',
              state: this.state,
            });

            this.broadcastState();
          } else {
            this.send(ws, {
              type: 'REGISTER_RESULT',
              success: false,
              device: 'admin',
              error: 'Invalid pairing code. Please check the code on the booth.',
            });
          }
        }
        break;
      }

      case 'REQUEST_STATE': {
        if (ws.isPaired) {
          this.send(ws, {
            type: 'SERVER_STATE',
            state: this.state,
          });
        }
        break;
      }

      case 'PING': {
        this.send(ws, { type: 'PONG' });
        break;
      }

      case 'BOOTH_UPDATE': {
        if (ws.deviceType === 'booth' && ws.isPaired) {
          if (msg.status) this.state.boothStatus = msg.status;
          if (typeof msg.cameraReady === 'boolean') this.state.cameraReady = msg.cameraReady;
          if (msg.activeSession !== undefined) this.state.activeSession = msg.activeSession;

          this.broadcastState();
        }
        break;
      }

      case 'SESSION_CREATED': {
        if (ws.deviceType === 'booth' && ws.isPaired) {
          this.state.activeSession = msg.session;
          this.state.boothStatus = 'busy';
          this.broadcastState();
        }
        break;
      }

      case 'SESSION_UPDATED': {
        if (ws.isPaired && this.state.activeSession) {
          this.state.activeSession = {
            ...this.state.activeSession,
            ...msg.session,
          };
          this.broadcastState();
        }
        break;
      }

      case 'PHOTO_CAPTURED': {
        if (ws.deviceType === 'booth' && ws.isPaired) {
          this.recordPhoto(msg.photo);
        }
        break;
      }

      case 'SESSION_COMPLETED': {
        if (ws.deviceType === 'booth' && ws.isPaired) {
          this.state.boothStatus = 'completed';
          if (this.state.activeSession) {
            this.state.activeSession.status = 'completed';
          }
          this.broadcastMessage({
            type: 'SESSION_COMPLETED',
            sessionId: msg.sessionId,
            sessionCode: msg.sessionCode,
          });
          this.broadcastState();
        }
        break;
      }

      case 'RESET_BOOTH': {
        if (ws.deviceType === 'admin' && ws.isPaired) {
          this.state.activeSession = null;
          this.state.boothStatus = 'ready';
          this.broadcastMessage({ type: 'RESET_BOOTH' });
          this.broadcastState();
        }
        break;
      }
    }
  }

  public recordPhoto(photo: PhotoMetadata): void {
    if (this.state.activeSession && this.state.activeSession.id === photo.sessionId) {
      const existing = this.state.activeSession.photos || [];
      // Prevent duplicates
      if (!existing.some((p) => p.photoId === photo.photoId)) {
        this.state.activeSession.photos = [...existing, photo];
        this.state.activeSession.photoCount = this.state.activeSession.photos.length;
      }
    }

    // Broadcast PHOTO_CAPTURED event to all paired devices (especially admin phone)
    this.broadcastMessage({
      type: 'PHOTO_CAPTURED',
      photo,
    });

    this.broadcastState();
  }

  private handleClientDisconnect(ws: ClientSocket): void {
    if (ws.deviceType === 'booth') {
      const anyBooth = Array.from(this.wss.clients).some(
        (c) => (c as ClientSocket).deviceType === 'booth' && (c as ClientSocket).isPaired && c !== ws
      );
      this.state.devices.boothConnected = anyBooth;
    } else if (ws.deviceType === 'admin') {
      this.state.devices.adminCount = this.getPairedAdminCount();
    }

    this.broadcastState();
  }

  private getPairedAdminCount(): number {
    let count = 0;
    this.wss.clients.forEach((c) => {
      const socket = c as ClientSocket;
      if (socket.deviceType === 'admin' && socket.isPaired && socket.readyState === WebSocket.OPEN) {
        count++;
      }
    });
    return count;
  }

  private send(ws: WebSocket, message: ServerMessage): void {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(message));
    }
  }

  public broadcastMessage(message: ServerMessage): void {
    const payload = JSON.stringify(message);
    this.wss.clients.forEach((client) => {
      const ws = client as ClientSocket;
      if (ws.isPaired && ws.readyState === WebSocket.OPEN) {
        ws.send(payload);
      }
    });
  }

  public broadcastState(): void {
    this.broadcastMessage({
      type: 'STATE_BROADCAST',
      state: this.state,
    });
  }

  public updateSystemState(updates: Partial<SystemState>): void {
    this.state = { ...this.state, ...updates };
    this.broadcastState();
  }

  public getState(): SystemState {
    return this.state;
  }

  public close(): void {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
    }
    this.wss.close();
  }
}
