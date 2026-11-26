import type { Bookmark } from "./types";
import { formatDuration } from "./youtube";

/**
 * Sorts bookmarks in ascending order of their timestamp (seconds).
 * Secondary sort by creation time (ascending).
 * Returns a new array, preserving purity.
 */
export function sortBookmarks(bookmarks: Bookmark[]): Bookmark[] {
  return [...bookmarks].sort((a, b) => {
    if (a.seconds !== b.seconds) {
      return a.seconds - b.seconds;
    }
    return a.createdAt - b.createdAt;
  });
}

/**
 * Re-exports duration formatting for bookmark timestamps.
 * Returns "mm:ss" or "h:mm:ss" for timestamps >= 1 hour.
 */
export function formatBookmarkTimestamp(seconds: number): string {
  return formatDuration(seconds);
}

/**
 * Clamps timestamp seconds to valid range [0, durationSeconds] (if duration > 0).
 */
export function clampBookmarkSeconds(seconds: number, durationSeconds?: number): number {
  if (!Number.isFinite(seconds) || seconds < 0) return 0;
  const floored = Math.floor(seconds);
  if (durationSeconds && durationSeconds > 0) {
    return Math.min(floored, Math.floor(durationSeconds));
  }
  return floored;
}

/**
 * Checks whether an existing bookmark is within `threshold` seconds (default 1)
 * of the target seconds, preventing accidental duplicate timestamp clutter.
 */
export function hasNearbyBookmark(
  bookmarks: Bookmark[],
  seconds: number,
  threshold = 1
): boolean {
  return bookmarks.some((b) => Math.abs(b.seconds - seconds) <= threshold);
}

/**
 * Finds the index of the bookmark whose timestamp is nearest before or at the current time.
 * Matches the active chapter pattern. Returns -1 if no bookmark qualifies.
 */
export function activeBookmarkIndex(
  bookmarks: Bookmark[],
  currentTime: number | null
): number {
  if (currentTime === null || !Number.isFinite(currentTime) || bookmarks.length === 0) {
    return -1;
  }
  let active = -1;
  let best = -Infinity;
  for (let i = 0; i < bookmarks.length; i++) {
    const s = bookmarks[i].seconds;
    if (s <= currentTime && s >= best) {
      best = s;
      active = i;
    }
  }
  return active;
}
