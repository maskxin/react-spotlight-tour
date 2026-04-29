/* ------------------------------------------------------------------ */
/*  Storage – localStorage persistence for tour completion state       */
/* ------------------------------------------------------------------ */

const COMPLETED_VALUE = "true";
const DEFAULT_STORAGE_KEY = "react-spotlight-tour.completed";

export interface TourStorageReader {
  getItem(key: string): string | null;
}

export interface TourStorageWriter {
  setItem(key: string, value: string): void;
}

function readFlag(storage: TourStorageReader, key: string): boolean {
  return storage.getItem(key) === COMPLETED_VALUE;
}

/**
 * Determine whether the tour should auto-show based on localStorage.
 * Returns `true` when the tour has NOT been completed.
 */
export function shouldAutoShow(
  storageKey: string = DEFAULT_STORAGE_KEY,
  legacyKeys: string[] = [],
): boolean {
  if (typeof window === "undefined") return true;

  try {
    const storage = window.localStorage;
    if (readFlag(storage, storageKey)) return false;
    for (const key of legacyKeys) {
      if (readFlag(storage, key)) return false;
    }
    return true;
  } catch {
    return true;
  }
}

/**
 * Persist that the tour has been completed.
 */
export function markCompleted(storageKey: string = DEFAULT_STORAGE_KEY): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(storageKey, COMPLETED_VALUE);
  } catch {
    // localStorage unavailable — silently ignore
  }
}

/**
 * Clear the completion flag so the tour can be shown again.
 */
export function clearCompleted(storageKey: string = DEFAULT_STORAGE_KEY): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(storageKey);
  } catch {
    // silently ignore
  }
}
