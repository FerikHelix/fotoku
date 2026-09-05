import type { PhotoMetadata } from '../../server/types';

/**
 * Converts a Blob to a Base64 Data URL string safely in the browser.
 */
function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      resolve(reader.result as string);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

/**
 * Uploads captured full-resolution photo and lightweight thumbnail to the local server.
 * This runs over localhost/LAN on the laptop and completes in milliseconds.
 * If server is offline, catches error cleanly to ensure photo booth remains 100% operational.
 */
export async function uploadPhotoToServer(
  photoId: string,
  sessionId: string,
  sessionCode: string,
  index: number,
  originalBlob: Blob,
  thumbBlob: Blob,
  filename?: string
): Promise<PhotoMetadata | null> {
  if (typeof window === 'undefined') return null;

  try {
    const [originalBase64, thumbBase64] = await Promise.all([
      blobToBase64(originalBlob),
      blobToBase64(thumbBlob),
    ]);

    const payload = {
      photoId,
      sessionId,
      sessionCode,
      index,
      width: 1600,
      height: 1200,
      filename: filename || `${photoId}.png`,
      originalBase64,
      thumbBase64,
    };

    const host = window.location.host || 'localhost:4321';
    const protocol = window.location.protocol || 'http:';
    const endpoint = `${protocol}//${host}/api/photos`;

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      console.warn('[photoSync] Server photo upload returned status:', res.status);
      return null;
    }

    const data = await res.json();
    return data.photo as PhotoMetadata;
  } catch (err) {
    console.warn('[photoSync] Local server photo sync skipped (offline mode):', err);
    return null;
  }
}
