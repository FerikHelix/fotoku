import { STORES, withTransaction } from './database';
import { PhotoComposer } from '../photo/PhotoComposer';
import { incrementSessionPhotoCount, decrementSessionPhotoCount } from './sessions';

export interface SavedPhoto {
  id: string;
  sessionId: string;
  blob: Blob;
  filename: string;
  createdAt: number;
  size: number;
}

export async function savePhoto(
  sessionId: string,
  blob: Blob,
  filename?: string
): Promise<SavedPhoto> {
  const now = Date.now();
  const photo: SavedPhoto = {
    id: `photo_${now}_${Math.random().toString(36).substring(2, 7)}`,
    sessionId,
    blob,
    filename: filename || PhotoComposer.generateFilename(new Date(now)),
    createdAt: now,
    size: blob.size,
  };

  await withTransaction(STORES.PHOTOS, 'readwrite', (store) => {
    store.add(photo);
  });

  // Increment session counter
  await incrementSessionPhotoCount(sessionId);

  return photo;
}

export async function getPhotosBySession(sessionId: string): Promise<SavedPhoto[]> {
  return withTransaction(STORES.PHOTOS, 'readonly', (store) => {
    return new Promise<SavedPhoto[]>((resolve, reject) => {
      const index = store.index('sessionId');
      const request = index.getAll(sessionId);

      request.onsuccess = () => {
        const photos = (request.result as SavedPhoto[]) || [];
        // Sort descending by createdAt
        photos.sort((a, b) => b.createdAt - a.createdAt);
        resolve(photos);
      };

      request.onerror = () => reject(request.error);
    });
  });
}

export async function getPhoto(id: string): Promise<SavedPhoto | null> {
  return withTransaction(STORES.PHOTOS, 'readonly', (store) => {
    return new Promise<SavedPhoto | null>((resolve, reject) => {
      const request = store.get(id);
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error);
    });
  });
}

export async function deletePhoto(id: string): Promise<void> {
  const photo = await getPhoto(id);
  if (!photo) return;

  await withTransaction(STORES.PHOTOS, 'readwrite', (store) => {
    store.delete(id);
  });

  await decrementSessionPhotoCount(photo.sessionId, 1);
}

export async function deletePhotosBySession(sessionId: string): Promise<void> {
  return withTransaction(STORES.PHOTOS, 'readwrite', (store) => {
    const index = store.index('sessionId');
    const request = index.openCursor(IDBKeyRange.only(sessionId));

    request.onsuccess = () => {
      const cursor = request.result;
      if (cursor) {
        cursor.delete();
        cursor.continue();
      }
    };
  });
}

export async function getAllPhotos(): Promise<SavedPhoto[]> {
  return withTransaction(STORES.PHOTOS, 'readonly', (store) => {
    return new Promise<SavedPhoto[]>((resolve, reject) => {
      const request = store.getAll();
      request.onsuccess = () => resolve(request.result as SavedPhoto[] || []);
      request.onerror = () => reject(request.error);
    });
  });
}

export async function getStorageStats(): Promise<{
  totalBytes: number;
  formattedSize: string;
  totalPhotos: number;
}> {
  const photos = await getAllPhotos();
  const totalBytes = photos.reduce((acc, p) => acc + (p.size || 0), 0);

  let formatted = '0 KB';
  if (totalBytes > 1024 * 1024) {
    formatted = `${(totalBytes / (1024 * 1024)).toFixed(1)} MB`;
  } else if (totalBytes > 1024) {
    formatted = `${(totalBytes / 1024).toFixed(0)} KB`;
  }

  return {
    totalBytes,
    formattedSize: formatted,
    totalPhotos: photos.length,
  };
}
