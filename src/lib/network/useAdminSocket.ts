import { useState, useEffect, useRef, useCallback } from 'react';
import type { ClientMessage, ServerMessage, SystemState, PhotoMetadata } from '../../server/types';

const WS_PORT = 4322;
const PAIR_CODE_STORAGE_KEY = 'fotoku_admin_pair_code';

export type AdminConnectionStatus = 'connected' | 'connecting' | 'disconnected' | 'unpaired';

export function useAdminSocket() {
  const [status, setStatus] = useState<AdminConnectionStatus>('connecting');
  const [systemState, setSystemState] = useState<SystemState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [lastCapturedPhoto, setLastCapturedPhoto] = useState<PhotoMetadata | null>(null);

  const socketRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<NodeJS.Timeout | null>(null);
  const pairCodeRef = useRef<string>('');
  const isMountedRef = useRef<boolean>(true);

  // Load initial pair code from URL query (?code=...) or localStorage
  const getStoredPairCode = useCallback((): string => {
    if (typeof window === 'undefined') return '';
    const urlCode = new URLSearchParams(window.location.search).get('code');
    if (urlCode && urlCode.length === 6) {
      localStorage.setItem(PAIR_CODE_STORAGE_KEY, urlCode);
      return urlCode;
    }
    return localStorage.getItem(PAIR_CODE_STORAGE_KEY) || '';
  }, []);

  const requestState = useCallback(() => {
    if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
      socketRef.current.send(JSON.stringify({ type: 'REQUEST_STATE' } satisfies ClientMessage));
    }
  }, []);

  const connectWithCode = useCallback((code: string) => {
    if (typeof window === 'undefined') return;

    if (socketRef.current) {
      socketRef.current.close();
      socketRef.current = null;
    }

    pairCodeRef.current = code;
    setStatus('connecting');
    setError(null);

    try {
      const host = window.location.hostname || 'localhost';
      const ws = new WebSocket(`ws://${host}:${WS_PORT}`);
      socketRef.current = ws;

      ws.onopen = () => {
        const regMsg: ClientMessage = {
          type: 'REGISTER',
          device: 'admin',
          pairCode: code,
        };
        ws.send(JSON.stringify(regMsg));
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data) as ServerMessage;

          if (msg.type === 'REGISTER_RESULT') {
            if (msg.success) {
              setStatus('connected');
              setError(null);
              localStorage.setItem(PAIR_CODE_STORAGE_KEY, code);
              if (msg.state) setSystemState(msg.state);

              // Immediately request authoritative current server state
              ws.send(JSON.stringify({ type: 'REQUEST_STATE' } satisfies ClientMessage));
            } else {
              setStatus('unpaired');
              setError(msg.error || 'Incorrect pairing code.');
              localStorage.removeItem(PAIR_CODE_STORAGE_KEY);
            }
          } else if (msg.type === 'STATE_BROADCAST') {
            setSystemState(msg.state);
          } else if (msg.type === 'SERVER_STATE') {
            setSystemState(msg.state);
          } else if (msg.type === 'PHOTO_CAPTURED') {
            setLastCapturedPhoto(msg.photo);
            setSystemState((prev) => {
              if (!prev) return prev;
              const activeSession = prev.activeSession;
              if (!activeSession) return prev;

              const existing = activeSession.photos || [];
              const exists = existing.some((p) => p.photoId === msg.photo.photoId);
              const updatedPhotos = exists ? existing : [...existing, msg.photo];

              return {
                ...prev,
                activeSession: {
                  ...activeSession,
                  photos: updatedPhotos,
                  photoCount: updatedPhotos.length,
                },
              };
            });
          } else if (msg.type === 'SESSION_COMPLETED') {
            setSystemState((prev) => {
              if (!prev) return prev;
              return {
                ...prev,
                boothStatus: 'completed',
                activeSession: prev.activeSession
                  ? { ...prev.activeSession, status: 'completed' }
                  : null,
              };
            });
          } else if (msg.type === 'PING') {
            ws.send(JSON.stringify({ type: 'PONG' } satisfies ClientMessage));
          } else if (msg.type === 'ERROR') {
            setError(msg.message);
          }
        } catch {
          // Ignore parse errors
        }
      };

      ws.onclose = () => {
        socketRef.current = null;
        if (!isMountedRef.current) return;

        // If we had a valid code and were connected, mark as disconnected and attempt auto-reconnect
        if (pairCodeRef.current && status !== 'unpaired') {
          setStatus('disconnected');
          reconnectTimerRef.current = setTimeout(() => {
            if (isMountedRef.current && pairCodeRef.current) {
              connectWithCode(pairCodeRef.current);
            }
          }, 3000);
        } else {
          setStatus('unpaired');
        }
      };

      ws.onerror = () => {
        ws.close();
      };
    } catch {
      setStatus('disconnected');
      if (isMountedRef.current && pairCodeRef.current) {
        reconnectTimerRef.current = setTimeout(() => {
          if (isMountedRef.current) connectWithCode(pairCodeRef.current);
        }, 4000);
      }
    }
  }, [status]);

  useEffect(() => {
    isMountedRef.current = true;
    const initialCode = getStoredPairCode();

    if (initialCode) {
      pairCodeRef.current = initialCode;
      connectWithCode(initialCode);
    } else {
      setStatus('unpaired');
    }

    return () => {
      isMountedRef.current = false;
      if (reconnectTimerRef.current) {
        clearTimeout(reconnectTimerRef.current);
      }
      if (socketRef.current) {
        socketRef.current.close();
        socketRef.current = null;
      }
    };
  }, [getStoredPairCode, connectWithCode]);

  const pair = (code: string) => {
    pairCodeRef.current = code.trim();
    connectWithCode(code.trim());
  };

  const unpair = () => {
    pairCodeRef.current = '';
    if (typeof window !== 'undefined') {
      localStorage.removeItem(PAIR_CODE_STORAGE_KEY);
    }
    if (socketRef.current) {
      socketRef.current.close();
      socketRef.current = null;
    }
    setStatus('unpaired');
    setSystemState(null);
  };

  const resetBooth = useCallback(() => {
    if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
      socketRef.current.send(JSON.stringify({ type: 'RESET_BOOTH' } satisfies ClientMessage));
    }
  }, []);

  return {
    status,
    systemState,
    error,
    lastCapturedPhoto,
    pair,
    unpair,
    requestState,
    resetBooth,
    retry: () => connectWithCode(pairCodeRef.current || getStoredPairCode()),
  };
}
