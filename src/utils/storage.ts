import type { EngineMode, SavedScan } from '../types/audit';

const HISTORY_STORAGE_KEY = 'fioa_scan_history_v1';
const ENGINE_MODE_STORAGE_KEY = 'fioa_engine_mode_v1';
const MAX_SAVED_SCANS = 30;

export function loadSavedScans(): SavedScan[] {
  try {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SavedScan[]) : [];
  } catch {
    return [];
  }
}

export function persistSavedScans(scans: SavedScan[]): void {
  try {
    window.localStorage.setItem(
      HISTORY_STORAGE_KEY,
      JSON.stringify(scans.slice(0, MAX_SAVED_SCANS))
    );
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function loadPreferredEngineMode(): EngineMode {
  try {
    const saved = window.localStorage.getItem(ENGINE_MODE_STORAGE_KEY);
    return saved === 'local' ? 'local' : 'hybrid';
  } catch {
    return 'hybrid';
  }
}

export function persistPreferredEngineMode(mode: EngineMode): void {
  try {
    window.localStorage.setItem(ENGINE_MODE_STORAGE_KEY, mode);
  } catch {
    // Ignore storage errors cleanly
  }
}
