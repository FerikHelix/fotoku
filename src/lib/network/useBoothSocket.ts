import { useEffect, useRef, useCallback } from 'react';
import type {
  ClientMessage,
  ServerMessage,
  BoothStatusState,
  ActiveSessionSummary,
} from '../../server/types';

const WS_PORT = 4322;

interface UseBoothSocketOptions {
  onRemoteReset?: () => void;
}

export function useBoothSocket(options?: UseBoothSocketOptions) {
  const socketRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isMountedRef = useRef<boolean>(true);
  const onRemoteResetRef = useRef(options?.onRemoteReset);

  useEffect(() => {
    onRemoteResetRef.current = options?.onRemoteReset;
  }, [options?.onRemoteReset]);

  const connect = useCallback(() => {
    if (typeof window === 'undefined') return;

    // Clean up existing socket
    if (socketRef.current) {
      socketRef.current.close();
      socketRef.current = null;
    }

    try {
      const host = window.location.hostname || 'localhost';
      const ws = new WebSocket(`ws://${host}:${WS_PORT}`);
      socketRef.current = ws;

      ws.onopen = () => {
        const registerMsg: ClientMessage = {
          type: 'REGISTER',
          device: 'booth',
        };
        ws.send(JSON.stringify(registerMsg));
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data) as ServerMessage;
          if (msg.type === 'PING') {
            ws.send(JSON.stringify({ type: 'PONG' } satisfies ClientMessage));
          } else if (msg.type === 'RESET_BOOTH') {
            onRemoteResetRef.current?.();
          }
        } catch {
          // Ignore
        }
      };

      ws.onclose = () => {
        socketRef.current = null;
        // Silent auto-reconnect in 3s if component is still mounted
        if (isMountedRef.current) {
          reconnectTimeoutRef.current = setTimeout(connect, 3000);
        }
      };

      ws.onerror = () => {
        ws.close();
      };
    } catch (err) {
      console.warn('[useBoothSocket] Connection attempt failed (offline mode active):', err);
      if (isMountedRef.current) {
        reconnectTimeoutRef.current = setTimeout(connect, 5000);
      }
    }
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    connect();

    return () => {
      isMountedRef.current = false;
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      if (socketRef.current) {
        socketRef.current.close();
        socketRef.current = null;
      }
    };
  }, [connect]);

  const updateBoothStatus = useCallback(
    (status?: BoothStatusState, cameraReady?: boolean, activeSession?: ActiveSessionSummary | null) => {
      if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
        const updateMsg: ClientMessage = {
          type: 'BOOTH_UPDATE',
          status,
          cameraReady,
          activeSession,
        };
        socketRef.current.send(JSON.stringify(updateMsg));
      }
    },
    []
  );

  const notifySessionCreated = useCallback((session: ActiveSessionSummary) => {
    if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
      const msg: ClientMessage = {
        type: 'SESSION_CREATED',
        session,
      };
      socketRef.current.send(JSON.stringify(msg));
    }
  }, []);

  const notifyPhotoCaptured = useCallback((photo: any) => {
    if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
      const msg: ClientMessage = {
        type: 'PHOTO_CAPTURED',
        photo,
      };
      socketRef.current.send(JSON.stringify(msg));
    }
  }, []);

  const notifySessionCompleted = useCallback((sessionId: string, sessionCode: string) => {
    if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
      const msg: ClientMessage = {
        type: 'SESSION_COMPLETED',
        sessionId,
        sessionCode,
      };
      socketRef.current.send(JSON.stringify(msg));
    }
  }, []);

  return {
    updateBoothStatus,
    notifySessionCreated,
    notifyPhotoCaptured,
    notifySessionCompleted,
  };
}
