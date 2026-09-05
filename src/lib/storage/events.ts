/**
 * Event Mode Manager for Fotoku.
 * Coordinates active event lifecycle, event metadata, and event-specific backups.
 */

import { getAllSessions, type CustomerSession } from './sessions';
import { getPhotosBySession } from './photos';
import { diagnosticLogger } from '../diagnostics/logger';

export interface FotokuEvent {
  id: string;
  name: string;
  date: string;
  startTime: string;
  notes?: string;
  createdAt: number;
  endedAt?: number;
  status: 'active' | 'ended';
}

const ACTIVE_EVENT_KEY = 'fotoku_active_event';
const EVENTS_HISTORY_KEY = 'fotoku_events_history';

export function getActiveEvent(): FotokuEvent | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(ACTIVE_EVENT_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function getAllEvents(): FotokuEvent[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(EVENTS_HISTORY_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function startEvent(name: string, date?: string, notes?: string): FotokuEvent {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const dateStr = date || `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  const timeStr = `${pad(now.getHours())}:${pad(now.getMinutes())}`;

  const event: FotokuEvent = {
    id: `event_${now.getTime()}_${Math.random().toString(36).slice(2, 6)}`,
    name: name.trim() || 'Fotoku Event',
    date: dateStr,
    startTime: timeStr,
    notes: notes?.trim(),
    createdAt: now.getTime(),
    status: 'active',
  };

  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(ACTIVE_EVENT_KEY, JSON.stringify(event));

      const history = getAllEvents();
      history.unshift(event);
      localStorage.setItem(EVENTS_HISTORY_KEY, JSON.stringify(history));
    } catch (e) {
      console.error('[Events] Failed to save event:', e);
    }
  }

  diagnosticLogger.log('SESSION', `Started Event: "${event.name}" (${event.id})`, 'info');
  return event;
}

export function endEvent(): FotokuEvent | null {
  const active = getActiveEvent();
  if (!active) return null;

  active.endedAt = Date.now();
  active.status = 'ended';

  if (typeof window !== 'undefined') {
    try {
      localStorage.removeItem(ACTIVE_EVENT_KEY);

      const history = getAllEvents();
      const idx = history.findIndex((e) => e.id === active.id);
      if (idx !== -1) {
        history[idx] = active;
      } else {
        history.unshift(active);
      }
      localStorage.setItem(EVENTS_HISTORY_KEY, JSON.stringify(history));
    } catch {}
  }

  diagnosticLogger.log('SESSION', `Ended Event: "${active.name}" (${active.id})`, 'info');
  return active;
}

/**
 * Compute real-time statistics for an event
 */
export async function getEventStats(event: FotokuEvent): Promise<{
  sessionsCount: number;
  photosCount: number;
  sizeBytes: number;
  formattedSize: string;
  sessions: CustomerSession[];
}> {
  const allSessions = await getAllSessions();

  // Sessions associated with this event
  const eventSessions = allSessions.filter((s) => {
    // Check direct ID link or created during active event duration
    if ((s as any).eventId === event.id) return true;
    if (s.createdAt >= event.createdAt) {
      if (event.endedAt) {
        return s.createdAt <= event.endedAt;
      }
      return true;
    }
    return false;
  });

  let totalPhotos = 0;
  let totalBytes = 0;

  for (const session of eventSessions) {
    const photos = await getPhotosBySession(session.id);
    totalPhotos += photos.length;
    for (const p of photos) {
      totalBytes += p.size || p.blob?.size || 0;
    }
  }

  // Format size
  let formatted = '0 KB';
  if (totalBytes > 1024 * 1024 * 1024) {
    formatted = `${(totalBytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
  } else if (totalBytes > 1024 * 1024) {
    formatted = `${(totalBytes / (1024 * 1024)).toFixed(1)} MB`;
  } else if (totalBytes > 0) {
    formatted = `${(totalBytes / 1024).toFixed(0)} KB`;
  }

  return {
    sessionsCount: eventSessions.length,
    photosCount: totalPhotos,
    sizeBytes: totalBytes,
    formattedSize: formatted,
    sessions: eventSessions,
  };
}
