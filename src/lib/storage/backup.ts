import JSZip from 'jszip';
import { getAllSessions, deleteSession, type CustomerSession } from './sessions';
import { getAllPhotos, getPhotosBySession, type SavedPhoto } from './photos';
import { STORES, withTransaction } from './database';
import { loadBoothSettings } from '../settings/boothSettings';
import { loadPreferences } from './preferences';
import { diagnosticLogger } from '../diagnostics/logger';
import type { FotokuEvent } from './events';

export interface BackupManifest {
  version: number;
  application: string;
  exportedAt: number;
  sessionCount: number;
  photoCount: number;
  settings?: Record<string, unknown>;
  sessions: CustomerSession[];
  photos: Array<Omit<SavedPhoto, 'blob'>>;
}

const LAST_BACKUP_KEY = 'fotoku_last_backup_time';

export function getLastBackupTime(): number | null {
  if (typeof window === 'undefined') return null;
  try {
    const val = localStorage.getItem(LAST_BACKUP_KEY);
    return val ? parseInt(val, 10) : null;
  } catch {
    return null;
  }
}

export function setLastBackupTime(timestamp = Date.now()): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(LAST_BACKUP_KEY, timestamp.toString());
  } catch {}
}

/**
 * Validate ZIP entry path against path traversal attacks (e.g. ../, ..\, absolute paths)
 */
function isSafeZipPath(filePath: string): boolean {
  if (!filePath || typeof filePath !== 'string') return false;
  // Reject absolute paths
  if (filePath.startsWith('/') || filePath.startsWith('\\') || /^[a-zA-Z]:/.test(filePath)) {
    return false;
  }
  // Reject traversal sequences
  if (filePath.includes('../') || filePath.includes('..\\')) {
    return false;
  }
  // Allow alphanumeric, underscores, hyphens, dots, forward slashes
  return /^[a-zA-Z0-9_.\-\/]+$/.test(filePath);
}

/**
 * Helper to download an in-memory Blob as a file
 */
function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

/**
 * Generate a standalone client-side ZIP backup of all customer sessions and photos
 * Requirement 2: fotoku-backup-YYYY-MM-DD.zip
 */
export async function exportBackupZip(): Promise<void> {
  const sessions = await getAllSessions();
  const photos = await getAllPhotos();
  const boothSettings = loadBoothSettings();
  const userPreferences = loadPreferences();

  const zip = new JSZip();

  // 1. Build manifest
  const manifest: BackupManifest = {
    version: 1,
    application: 'Fotoku v1.0.0',
    exportedAt: Date.now(),
    sessionCount: sessions.length,
    photoCount: photos.length,
    settings: {
      booth: boothSettings,
      preferences: userPreferences,
    },
    sessions,
    photos: photos.map((p) => ({
      id: p.id,
      sessionId: p.sessionId,
      filename: p.filename,
      createdAt: p.createdAt,
      size: p.size,
    })),
  };

  zip.file('manifest.json', JSON.stringify(manifest, null, 2));

  // 2. Add individual image files under photos/
  const photosFolder = zip.folder('photos');
  if (photosFolder) {
    for (const photo of photos) {
      photosFolder.file(`${photo.id}.png`, photo.blob);
    }
  }

  // 3. Generate ZIP blob
  const zipBlob = await zip.generateAsync({
    type: 'blob',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });

  // 4. Download file
  const pad = (n: number) => String(n).padStart(2, '0');
  const now = new Date();
  const dateStr = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  const filename = `fotoku-backup-${dateStr}.zip`;

  triggerDownload(zipBlob, filename);
  setLastBackupTime();
  diagnosticLogger.log('BACKUP', `Exported full backup (${sessions.length} sessions, ${photos.length} photos)`, 'info');
}

/**
 * Export a single customer session as a ZIP archive
 * Requirement 3: fotoku-FK-7A29.zip
 */
export async function exportSessionZip(
  session: CustomerSession,
  photos?: Array<{ id: string; filename: string; blob?: Blob; fullUrl?: string }>
): Promise<void> {
  const zip = new JSZip();

  // Resolve photos if not provided
  let photoList = photos;
  if (!photoList || photoList.length === 0) {
    const saved = await getPhotosBySession(session.id);
    photoList = saved.map((p) => ({
      id: p.id,
      filename: p.filename,
      blob: p.blob,
    }));
  }

  // 1. Session manifest
  const manifest = {
    session,
    exportedAt: Date.now(),
    photoCount: photoList.length,
    photos: photoList.map((p, idx) => ({
      id: p.id,
      filename: p.filename || `photo-0${idx + 1}.png`,
    })),
  };

  zip.file('session.json', JSON.stringify(manifest, null, 2));

  // 2. Add photos
  for (let i = 0; i < photoList.length; i++) {
    const p = photoList[i];
    let blob = p.blob;

    if (!blob && p.fullUrl) {
      try {
        const res = await fetch(p.fullUrl);
        blob = await res.blob();
      } catch (err) {
        console.warn('[ExportSession] Could not fetch remote photo blob:', err);
      }
    }

    if (blob) {
      const padIndex = String(i + 1).padStart(2, '0');
      const filename = `photo-${padIndex}.png`;
      zip.file(filename, blob);
    }
  }

  const zipBlob = await zip.generateAsync({
    type: 'blob',
    compression: 'DEFLATE',
  });

  const filename = `fotoku-${session.code || session.id}.zip`;
  triggerDownload(zipBlob, filename);
  diagnosticLogger.log('BACKUP', `Exported session ${session.code} (${photoList.length} photos)`, 'info');
}

/**
 * Export an event-specific backup archive
 * Requirement 10: Wedding-ABC-Fotoku-Backup.zip
 */
export async function exportEventBackupZip(
  event: FotokuEvent,
  sessions: CustomerSession[]
): Promise<void> {
  const zip = new JSZip();

  const manifest = {
    version: 1,
    application: 'Fotoku v1.0.0',
    event,
    exportedAt: Date.now(),
    sessionsCount: sessions.length,
    sessions,
  };

  zip.file('event-manifest.json', JSON.stringify(manifest, null, 2));

  let totalPhotos = 0;
  for (const session of sessions) {
    const sessionFolder = zip.folder(`sessions/${session.code || session.id}`);
    if (sessionFolder) {
      sessionFolder.file('session.json', JSON.stringify(session, null, 2));
      const photos = await getPhotosBySession(session.id);
      totalPhotos += photos.length;
      photos.forEach((p, idx) => {
        const padIdx = String(idx + 1).padStart(2, '0');
        sessionFolder.file(`photo-${padIdx}.png`, p.blob);
      });
    }
  }

  const zipBlob = await zip.generateAsync({
    type: 'blob',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });

  const cleanName = event.name.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 32);
  const filename = `${cleanName}-Fotoku-Backup.zip`;

  triggerDownload(zipBlob, filename);
  diagnosticLogger.log('BACKUP', `Exported Event Backup "${event.name}" (${sessions.length} sessions, ${totalPhotos} photos)`, 'info');
}

/**
 * Import a backup ZIP archive and restore into IndexedDB
 * Requirement 2 & 39: Path traversal protections & safe duplicate handling
 */
export async function importBackupZip(
  file: File
): Promise<{ sessionCount: number; photoCount: number }> {
  if (file.size > 500 * 1024 * 1024) {
    throw new Error('Backup archive is larger than the 500MB maximum limit.');
  }

  const zip = await JSZip.loadAsync(file);

  // Validate all paths in ZIP
  for (const relativePath of Object.keys(zip.files)) {
    if (!isSafeZipPath(relativePath)) {
      diagnosticLogger.log('ERROR', `Rejected malicious zip path: ${relativePath}`, 'error');
      throw new Error(`Security Violation: Unsafe path in backup archive (${relativePath}).`);
    }
  }

  const manifestFile = zip.file('manifest.json');
  if (!manifestFile) {
    throw new Error('Invalid backup file: manifest.json is missing or corrupted.');
  }

  const manifestContent = await manifestFile.async('string');
  let manifest: BackupManifest;
  try {
    manifest = JSON.parse(manifestContent);
  } catch {
    throw new Error('Invalid backup archive: manifest.json contains invalid JSON syntax.');
  }

  if (!manifest.sessions || !Array.isArray(manifest.sessions)) {
    throw new Error('Invalid manifest: missing sessions array.');
  }

  // 1. Restore sessions (safely updating duplicates without data loss)
  for (const session of manifest.sessions) {
    await withTransaction(STORES.SESSIONS, 'readwrite', (store) => {
      store.put(session);
    });
  }

  // 2. Restore photo files
  let restoredPhotos = 0;
  if (manifest.photos && Array.isArray(manifest.photos)) {
    for (const photoMeta of manifest.photos) {
      const fileInZip = zip.file(`photos/${photoMeta.id}.png`);
      if (fileInZip) {
        const blob = await fileInZip.async('blob');
        const fullPhoto: SavedPhoto = {
          ...photoMeta,
          blob,
        };

        await withTransaction(STORES.PHOTOS, 'readwrite', (store) => {
          store.put(fullPhoto);
        });
        restoredPhotos++;
      }
    }
  }

  diagnosticLogger.log('BACKUP', `Successfully restored ${manifest.sessions.length} sessions and ${restoredPhotos} photos`, 'info');

  return {
    sessionCount: manifest.sessions.length,
    photoCount: restoredPhotos,
  };
}

/**
 * Preview statistics for sessions older than a specified number of days
 * Requirement 5: Safe deletion preview
 */
export async function previewOldSessions(days: number): Promise<{
  sessionsCount: number;
  photosCount: number;
  sizeBytes: number;
  formattedSize: string;
}> {
  const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
  const sessions = await getAllSessions();
  const oldSessions = sessions.filter((s) => s.createdAt < cutoff);

  let totalPhotos = 0;
  let totalBytes = 0;

  for (const session of oldSessions) {
    const photos = await getPhotosBySession(session.id);
    totalPhotos += photos.length;
    for (const p of photos) {
      totalBytes += p.size || p.blob?.size || 0;
    }
  }

  let formatted = '0 KB';
  if (totalBytes > 1024 * 1024 * 1024) {
    formatted = `${(totalBytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
  } else if (totalBytes > 1024 * 1024) {
    formatted = `${(totalBytes / (1024 * 1024)).toFixed(1)} MB`;
  } else if (totalBytes > 0) {
    formatted = `${(totalBytes / 1024).toFixed(0)} KB`;
  }

  return {
    sessionsCount: oldSessions.length,
    photosCount: totalPhotos,
    sizeBytes: totalBytes,
    formattedSize: formatted,
  };
}

/**
 * Clean all sessions and photos older than a specified number of days
 */
export async function clearOldSessions(days: number): Promise<number> {
  const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
  const sessions = await getAllSessions();
  let deletedCount = 0;

  for (const session of sessions) {
    if (session.createdAt < cutoff) {
      await deleteSession(session.id);
      deletedCount++;
    }
  }

  diagnosticLogger.log('BACKUP', `Cleared ${deletedCount} sessions older than ${days} days`, 'warn');
  return deletedCount;
}

/**
 * Permanently delete ALL customer sessions and photos
 */
export async function clearAllData(): Promise<void> {
  await withTransaction(STORES.PHOTOS, 'readwrite', (store) => {
    store.clear();
  });
  await withTransaction(STORES.SESSIONS, 'readwrite', (store) => {
    store.clear();
  });
  localStorage.removeItem('fotoku_active_session_id');
  diagnosticLogger.log('BACKUP', 'All customer sessions and photos cleared by operator', 'warn');
}
