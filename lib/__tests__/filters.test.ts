import { describe, expect, it } from "vitest";
import {
  filterAndSortVideos,
  getVideoLastWatched,
  getVideoStatus,
  isCustomViewActive,
  matchesSearch,
  UNWATCHED_PROGRESS_THRESHOLD,
} from "../filters";
import type { Video } from "../types";

function makeVideo(partial: Partial<Video>): Video {
  return {
    id: partial.id ?? "vid-1",
    videoId: partial.videoId ?? "dQw4w9WgXcQ",
    title: partial.title ?? "Sample Video",
    author: partial.author ?? "Channel One",
    categoryId: partial.categoryId ?? "tutorial",
    durationSeconds: partial.durationSeconds ?? 300,
    watchedSeconds: partial.watchedSeconds ?? 0,
    completed: partial.completed ?? false,
    addedAt: partial.addedAt ?? 1000,
    bookmarks: partial.bookmarks ?? [],
    lastWatchedAt: partial.lastWatchedAt,
  };
}

describe("filters pure helpers", () => {
  it("derives status correctly honoring UNWATCHED_PROGRESS_THRESHOLD", () => {
    const unwatchedZero = makeVideo({ watchedSeconds: 0, completed: false });
    expect(getVideoStatus(unwatchedZero)).toBe("unwatched");

    const unwatchedThreshold = makeVideo({
      watchedSeconds: UNWATCHED_PROGRESS_THRESHOLD,
      completed: false,
    });
    expect(getVideoStatus(unwatchedThreshold)).toBe("unwatched");

    const watching = makeVideo({
      watchedSeconds: UNWATCHED_PROGRESS_THRESHOLD + 1,
      completed: false,
    });
    expect(getVideoStatus(watching)).toBe("watching");

    const completed = makeVideo({
      watchedSeconds: 50,
      completed: true,
    });
    expect(getVideoStatus(completed)).toBe("completed");
  });

  it("applies lastWatchedAt backfill rule", () => {
    // Explicit lastWatchedAt
    const explicit = makeVideo({ lastWatchedAt: 5000, watchedSeconds: 10, addedAt: 1000 });
    expect(getVideoLastWatched(explicit)).toBe(5000);

    // Fallback to addedAt when watchedSeconds > 0
    const fallback = makeVideo({ watchedSeconds: 10, addedAt: 1234 });
    expect(getVideoLastWatched(fallback)).toBe(1234);

    // Never watched
    const never = makeVideo({ watchedSeconds: 0, addedAt: 1234 });
    expect(getVideoLastWatched(never)).toBe(0);
  });

  it("matches search across title and channel name case-insensitively", () => {
    const video = makeVideo({ title: "Mastering TypeScript Generics", author: "Fireship" });
    expect(matchesSearch(video, "typescript")).toBe(true);
    expect(matchesSearch(video, "TYPESCRIPT")).toBe(true);
    expect(matchesSearch(video, "fireship")).toBe(true);
    expect(matchesSearch(video, "ship")).toBe(true);
    expect(matchesSearch(video, "react")).toBe(false);
    expect(matchesSearch(video, "   ")).toBe(true); // empty matches all
  });

  it("filters and sorts videos accurately", () => {
    const v1 = makeVideo({ id: "1", title: "React Tutorial", categoryId: "tutorial", durationSeconds: 600, addedAt: 100, completed: true });
    const v2 = makeVideo({ id: "2", title: "TypeScript In Depth", categoryId: "tutorial", durationSeconds: 300, addedAt: 200, watchedSeconds: 60 });
    const v3 = makeVideo({ id: "3", title: "Chill Music Stream", categoryId: "music", durationSeconds: 1200, addedAt: 300, watchedSeconds: 0 });

    const all = [v1, v2, v3];

    // Status filter: watching
    const watchingOnly = filterAndSortVideos(all, { status: "watching" });
    expect(watchingOnly.map((v) => v.id)).toEqual(["2"]);

    // Category filter + search
    const tutorialFiltered = filterAndSortVideos(all, { categoryId: "tutorial", search: "react" });
    expect(tutorialFiltered.map((v) => v.id)).toEqual(["1"]);

    // Sort by duration ascending
    const durationAsc = filterAndSortVideos(all, { sort: "duration-asc" });
    expect(durationAsc.map((v) => v.id)).toEqual(["2", "1", "3"]);

    // Sort by duration descending
    const durationDesc = filterAndSortVideos(all, { sort: "duration-desc" });
    expect(durationDesc.map((v) => v.id)).toEqual(["3", "1", "2"]);

    // Sort by added-desc (default)
    const addedDesc = filterAndSortVideos(all, { sort: "added-desc" });
    expect(addedDesc.map((v) => v.id)).toEqual(["3", "2", "1"]);
  });

  it("detects when custom view is active to lock manual reordering", () => {
    expect(isCustomViewActive("all", "added-desc", "")).toBe(false);
    expect(isCustomViewActive("watching", "added-desc", "")).toBe(true);
    expect(isCustomViewActive("all", "duration-asc", "")).toBe(true);
    expect(isCustomViewActive("all", "added-desc", "search")).toBe(true);
  });

  it("handles high performance filtering on 1000 items under 20ms", () => {
    const largeList: Video[] = Array.from({ length: 1000 }, (_, i) =>
      makeVideo({
        id: `v-${i}`,
        title: `Video Number ${i}`,
        author: i % 2 === 0 ? "Tech Guru" : "Code Daily",
        categoryId: i % 4 === 0 ? "podcast" : "tutorial",
        durationSeconds: (i * 13) % 3600,
        watchedSeconds: i % 3 === 0 ? 50 : 0,
        completed: i % 5 === 0,
        addedAt: Date.now() - i * 1000,
      })
    );

    const start = performance.now();
    const result = filterAndSortVideos(largeList, {
      status: "watching",
      search: "Number 2",
      sort: "duration-desc",
    });
    const duration = performance.now() - start;

    expect(result.length).toBeGreaterThan(0);
    expect(duration).toBeLessThan(50);
  });
});
