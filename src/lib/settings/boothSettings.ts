/**
 * Configurable booth parameters (photos per session, countdown duration, etc.)
 * Stored safely in localStorage.
 */

export type OutputMode = 'digital' | 'strip';

export interface BoothSettings {
  photosPerSession: number;   // default: 3 (1..5)
  countdownDuration: number;  // default: 3 seconds (3, 5, 10)
  autoResetDuration: number;  // default: 15 seconds (5, 10, 15, 30, 0)
  defaultStyleId: string;     // default: 'frame-1'
  outputMode: OutputMode;     // default: 'digital' ('digital' | 'strip')
  eventTitle: string;         // default: '' (optional event branding)
}

const SETTINGS_KEY = 'fotoku_booth_settings';

export const ALLOWED_PHOTOS_PER_SESSION = [1, 2, 3, 4, 5] as const;
export const ALLOWED_COUNTDOWN_DURATIONS = [3, 5, 10] as const;
export const ALLOWED_AUTO_RESET_DURATIONS = [
  { label: '5 seconds', value: 5 },
  { label: '10 seconds', value: 10 },
  { label: '15 seconds', value: 15 },
  { label: '30 seconds', value: 30 },
  { label: 'Never', value: 0 },
] as const;

export const defaultBoothSettings: BoothSettings = {
  photosPerSession: 3,
  countdownDuration: 3,
  autoResetDuration: 15,
  defaultStyleId: 'frame-1',
  outputMode: 'digital',
  eventTitle: '',
};

export function loadBoothSettings(): BoothSettings {
  if (typeof window === 'undefined') {
    return defaultBoothSettings;
  }

  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return defaultBoothSettings;
    return { ...defaultBoothSettings, ...JSON.parse(raw) };
  } catch {
    return defaultBoothSettings;
  }
}

export function saveBoothSettings(settings: Partial<BoothSettings>): void {
  if (typeof window === 'undefined') return;

  try {
    const current = loadBoothSettings();
    const updated = { ...current, ...settings };
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(updated));
  } catch (err) {
    console.warn('[BoothSettings] Failed to save to localStorage:', err);
  }
}
