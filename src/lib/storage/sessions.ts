import { STORES, withTransaction, getDb } from './database';
import { deletePhotosBySession } from './photos';
import { getActiveEvent } from './events';

export type SessionStatus = 'waiting' | 'taking_photos' | 'completed' | 'sent' | 'cancelled';

export interface CustomerSession {
  id: string;
  code: string; // Human-friendly code (e.g. FK-7A29)
  customerName: string;
  whatsappNumber?: string;
  createdAt: number;
  updatedAt: number;
  status: SessionStatus;
  photoCount: number;
  eventId?: string;
}

const ACTIVE_SESSION_KEY = 'fotoku_active_session_id';

/**
 * Generate human-friendly 4-character uppercase alphanumeric code (e.g. FK-7A29)
 */
export function generateSessionCode(): string {
  const chars = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  let code = 'FK-';
  for (let i = 0; i < 4; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

export async function createSession(
  customerName?: string,
  whatsappNumber?: string,
  code?: string
): Promise<CustomerSession> {
  const now = Date.now();
  const sessionCode = code || generateSessionCode();
  const name = (customerName && customerName.trim()) || 'Guest';
  const activeEvt = getActiveEvent();

  const session: CustomerSession = {
    id: `sess_${now}_${Math.random().toString(36).substring(2, 7)}`,
    code: sessionCode,
    customerName: name,
    whatsappNumber: whatsappNumber ? whatsappNumber.trim() : undefined,
    createdAt: now,
    updatedAt: now,
    status: 'taking_photos',
    photoCount: 0,
    eventId: activeEvt?.id,
  };

  await withTransaction(STORES.SESSIONS, 'readwrite', (store) => {
    store.add(session);
  });

  setActiveSessionId(session.id);
  return session;
}

export async function getSession(idOrCode: string): Promise<CustomerSession | null> {
  if (!idOrCode) return null;

  return withTransaction(STORES.SESSIONS, 'readonly', (store) => {
    return new Promise<CustomerSession | null>((resolve, reject) => {
      // First try direct lookup by ID
      const request = store.get(idOrCode);
      request.onsuccess = () => {
        if (request.result) {
          resolve(request.result);
          return;
        }

        // If not found by ID, scan for matching human-friendly code
        const allReq = store.getAll();
        allReq.onsuccess = () => {
          const sessions = (allReq.result as CustomerSession[]) || [];
          const matched = sessions.find(
            (s) => s.code?.toUpperCase() === idOrCode.toUpperCase()
          );
          resolve(matched || null);
        };
        allReq.onerror = () => reject(allReq.error);
      };
      request.onerror = () => reject(request.error);
    });
  });
}

export async function getAllSessions(): Promise<CustomerSession[]> {
  return withTransaction(STORES.SESSIONS, 'readonly', (store) => {
    return new Promise<CustomerSession[]>((resolve, reject) => {
      const request = store.getAll();
      request.onsuccess = () => {
        const results = (request.result as CustomerSession[]) || [];
        // Sort descending by createdAt
        results.sort((a, b) => b.createdAt - a.createdAt);
        resolve(results);
      };
      request.onerror = () => reject(request.error);
    });
  });
}

export async function updateSession(
  id: string,
  updates: Partial<Omit<CustomerSession, 'id' | 'createdAt'>>
): Promise<CustomerSession | null> {
  const current = await getSession(id);
  if (!current) return null;

  const updated: CustomerSession = {
    ...current,
    ...updates,
    updatedAt: Date.now(),
  };

  await withTransaction(STORES.SESSIONS, 'readwrite', (store) => {
    store.put(updated);
  });

  return updated;
}

export async function updateSessionStatus(
  id: string,
  status: SessionStatus
): Promise<CustomerSession | null> {
  return updateSession(id, { status });
}

export async function incrementSessionPhotoCount(id: string): Promise<void> {
  const current = await getSession(id);
  if (current) {
    await updateSession(id, { photoCount: (current.photoCount || 0) + 1 });
  }
}

export async function decrementSessionPhotoCount(id: string, by = 1): Promise<void> {
  const current = await getSession(id);
  if (current) {
    await updateSession(id, { photoCount: Math.max(0, (current.photoCount || 0) - by) });
  }
}

export async function deleteSession(id: string): Promise<void> {
  // 1. Delete associated photos in photos store
  await deletePhotosBySession(id);

  // 2. Delete session record
  await withTransaction(STORES.SESSIONS, 'readwrite', (store) => {
    store.delete(id);
  });

  // If deleted session was active, clear active session
  if (getActiveSessionId() === id) {
    setActiveSessionId(null);
  }
}

// --------------------------------------------------------
// Active Session Pointer
// --------------------------------------------------------
export function getActiveSessionId(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(ACTIVE_SESSION_KEY);
}

export function setActiveSessionId(id: string | null): void {
  if (typeof window === 'undefined') return;
  if (id) {
    localStorage.setItem(ACTIVE_SESSION_KEY, id);
  } else {
    localStorage.removeItem(ACTIVE_SESSION_KEY);
  }
}

export async function getActiveSession(): Promise<CustomerSession | null> {
  const activeId = getActiveSessionId();
  if (!activeId) return null;
  return getSession(activeId);
}
