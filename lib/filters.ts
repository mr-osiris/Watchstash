import type { Video } from "./types";

/**
 * Progress in seconds that is treated as unwatched (e.g. quick clicks or accidental plays).
 */
export const UNWATCHED_PROGRESS_THRESHOLD = 3;

export type WatchStatus = "unwatched" | "watching" | "completed";
export type WatchStatusFilter = "all" | "unwatched" | "watching" | "completed";
export type SortOption = "added-desc" | "watched-desc" | "duration-asc" | "duration-desc";

export type ViewPrefs = {
  status: WatchStatusFilter;
  sort: SortOption;
};

export const DEFAULT_VIEW_PREFS: ViewPrefs = {
  status: "all",
  sort: "added-desc",
};

/**
 * Pure function deriving playback status for a video:
 * - "completed": if video.completed === true
 * - "watching": if not completed and watchedSeconds > UNWATCHED_PROGRESS_THRESHOLD
 * - "unwatched": if not completed and watchedSeconds <= UNWATCHED_PROGRESS_THRESHOLD
 */
export function getVideoStatus(v: Video): WatchStatus {
  if (v.completed) return "completed";
  if (v.watchedSeconds > UNWATCHED_PROGRESS_THRESHOLD) return "watching";
  return "unwatched";
}

/**
 * Pure backfill rule for last watched timestamp (epoch ms):
 * - If lastWatchedAt is set, return it.
 * - Otherwise, if watchedSeconds > 0, fallback to addedAt.
 * - Otherwise return 0 (never watched).
 */
export function getVideoLastWatched(v: Video): number {
  if (typeof v.lastWatchedAt === "number") return v.lastWatchedAt;
  if (v.watchedSeconds > 0) return v.addedAt;
  return 0;
}

/**
 * Pure search matcher: case-insensitive, trimmed, checks title OR author.
 */
export function matchesSearch(v: Video, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  if (v.title.toLowerCase().includes(q)) return true;
  if (v.author && v.author.toLowerCase().includes(q)) return true;
  return false;
}

export type FilterAndSortOptions = {
  categoryId?: string; // "__all__" or specific category id
  status?: WatchStatusFilter;
  sort?: SortOption;
  search?: string;
};

/**
 * Filters and sorts videos purely without mutating the source array.
 */
export function filterAndSortVideos(
  videos: Video[],
  options: FilterAndSortOptions = {}
): Video[] {
  const {
    categoryId = "__all__",
    status = "all",
    sort = "added-desc",
    search = "",
  } = options;

  let result = videos;

  // 1. Category filter
  if (categoryId !== "__all__") {
    result = result.filter((v) => v.categoryId === categoryId);
  }

  // 2. Status filter
  if (status !== "all") {
    result = result.filter((v) => getVideoStatus(v) === status);
  }

  // 3. Search query
  if (search.trim()) {
    result = result.filter((v) => matchesSearch(v, search));
  }

  // 4. Sorting (only copy if not already filtered, or to sort stably)
  const sorted = [...result];

  switch (sort) {
    case "watched-desc":
      sorted.sort((a, b) => {
        const aWatched = getVideoLastWatched(a);
        const bWatched = getVideoLastWatched(b);
        if (aWatched !== bWatched) return bWatched - aWatched;
        return b.addedAt - a.addedAt;
      });
      break;

    case "duration-asc":
      sorted.sort((a, b) => {
        if (a.durationSeconds !== b.durationSeconds) {
          return a.durationSeconds - b.durationSeconds;
        }
        return b.addedAt - a.addedAt;
      });
      break;

    case "duration-desc":
      sorted.sort((a, b) => {
        if (a.durationSeconds !== b.durationSeconds) {
          return b.durationSeconds - a.durationSeconds;
        }
        return b.addedAt - a.addedAt;
      });
      break;

    case "added-desc":
    default:
      sorted.sort((a, b) => b.addedAt - a.addedAt);
      break;
  }

  return sorted;
}

/**
 * Checks if the current view has active filters/search/sort modifying the default order.
 */
export function isCustomViewActive(
  status: WatchStatusFilter,
  sort: SortOption,
  search: string
): boolean {
  return status !== "all" || sort !== "added-desc" || search.trim() !== "";
}
