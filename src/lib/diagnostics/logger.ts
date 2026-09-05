/**
 * Lightweight local diagnostic logger for Fotoku Admin.
 * Keeps an in-memory & safe localStorage ring buffer of recent events.
 */

export type DiagnosticCategory =
  | 'SERVER'
  | 'WEBSOCKET'
  | 'CAMERA'
  | 'PHOTO'
  | 'SESSION'
  | 'BACKUP'
  | 'ERROR';

export interface DiagnosticLogEntry {
  id: string;
  timestamp: number;
  category: DiagnosticCategory;
  message: string;
  level: 'info' | 'warn' | 'error';
}

const STORAGE_KEY = 'fotoku_diagnostic_logs';
const MAX_LOGS = 60;

class DiagnosticLogger {
  private logs: DiagnosticLogEntry[] = [];

  constructor() {
    this.load();
  }

  private load(): void {
    if (typeof window === 'undefined') return;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        this.logs = JSON.parse(raw);
      }
    } catch {
      this.logs = [];
    }
  }

  private persist(): void {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.logs));
    } catch {}
  }

  public log(
    category: DiagnosticCategory,
    message: string,
    level: 'info' | 'warn' | 'error' = 'info'
  ): void {
    const entry: DiagnosticLogEntry = {
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      timestamp: Date.now(),
      category,
      message,
      level,
    };

    this.logs.unshift(entry);
    if (this.logs.length > MAX_LOGS) {
      this.logs = this.logs.slice(0, MAX_LOGS);
    }

    this.persist();

    // Subtle dev console echo
    if (level === 'error') {
      console.error(`[${category}] ${message}`);
    } else if (level === 'warn') {
      console.warn(`[${category}] ${message}`);
    }
  }

  public getLogs(): DiagnosticLogEntry[] {
    return [...this.logs];
  }

  public clear(): void {
    this.logs = [];
    if (typeof window !== 'undefined') {
      localStorage.removeItem(STORAGE_KEY);
    }
  }
}

export const diagnosticLogger = new DiagnosticLogger();

export const logDiagnostic = (
  category: DiagnosticCategory,
  message: string,
  level: 'info' | 'warn' | 'error' = 'info'
): void => {
  diagnosticLogger.log(category, message, level);
};
