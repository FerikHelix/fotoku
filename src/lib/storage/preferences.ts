/**
 * Safe local storage utility for persistent user preferences.
 * Gracefully handles environments where localStorage is blocked or unavailable.
 */

export interface UserPreferences {
  selectedBackgroundId: string;
  selectedFrameId: string;
  cameraDeviceId?: string;
  mirrorPreview: boolean;
  mirrorCapture: boolean;
}

const STORAGE_KEY = 'fotoku_user_preferences';

export const defaultPreferences: UserPreferences = {
  selectedBackgroundId: 'bg-1',
  selectedFrameId: 'frame-1',
  mirrorPreview: true,
  mirrorCapture: false,
};

export function loadPreferences(): UserPreferences {
  if (typeof window === 'undefined') {
    return defaultPreferences;
  }

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultPreferences;
    const parsed = JSON.parse(raw);
    return { ...defaultPreferences, ...parsed };
  } catch (err) {
    console.warn('[Fotoku Preferences] Could not read from localStorage:', err);
    return defaultPreferences;
  }
}

export function savePreferences(prefs: Partial<UserPreferences>): void {
  if (typeof window === 'undefined') return;

  try {
    const current = loadPreferences();
    const updated = { ...current, ...prefs };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch (err) {
    console.warn('[Fotoku Preferences] Could not save to localStorage:', err);
  }
}
