import { describe, expect, it } from "vitest";
import {
  activeBookmarkIndex,
  clampBookmarkSeconds,
  formatBookmarkTimestamp,
  hasNearbyBookmark,
  sortBookmarks,
} from "../bookmarks";
import type { Bookmark } from "../types";

describe("bookmarks pure helpers", () => {
  it("sorts bookmarks by timestamp ascending, then by createdAt", () => {
    const list: Bookmark[] = [
      { id: "3", seconds: 120, note: "Third", createdAt: 300 },
      { id: "1", seconds: 15, note: "First", createdAt: 100 },
      { id: "2", seconds: 15, note: "Second (later created)", createdAt: 200 },
      { id: "4", seconds: 45, note: "Middle", createdAt: 150 },
    ];
    const sorted = sortBookmarks(list);
    expect(sorted.map((b) => b.id)).toEqual(["1", "2", "4", "3"]);
    // Original list unmodified
    expect(list[0].id).toBe("3");
  });

  it("formats bookmark timestamps correctly", () => {
    expect(formatBookmarkTimestamp(0)).toBe("0:00");
    expect(formatBookmarkTimestamp(65)).toBe("1:05");
    expect(formatBookmarkTimestamp(3665)).toBe("1:01:05");
  });

  it("clamps bookmark seconds safely", () => {
    expect(clampBookmarkSeconds(-10, 100)).toBe(0);
    expect(clampBookmarkSeconds(50.8, 100)).toBe(50);
    expect(clampBookmarkSeconds(150, 100)).toBe(100);
    expect(clampBookmarkSeconds(500, 0)).toBe(500);
    expect(clampBookmarkSeconds(NaN as unknown as number, 100)).toBe(0);
  });

  it("detects nearby duplicate bookmarks within threshold", () => {
    const bookmarks: Bookmark[] = [
      { id: "b1", seconds: 30, note: "Intro", createdAt: 1 },
      { id: "b2", seconds: 120, note: "Hook", createdAt: 2 },
    ];
    expect(hasNearbyBookmark(bookmarks, 30)).toBe(true);
    expect(hasNearbyBookmark(bookmarks, 31)).toBe(true);
    expect(hasNearbyBookmark(bookmarks, 29)).toBe(true);
    expect(hasNearbyBookmark(bookmarks, 32)).toBe(false);
    expect(hasNearbyBookmark(bookmarks, 119.5)).toBe(true);
  });

  it("identifies active bookmark index matching current playback position", () => {
    const bookmarks: Bookmark[] = [
      { id: "1", seconds: 10, note: "10s", createdAt: 1 },
      { id: "2", seconds: 30, note: "30s", createdAt: 2 },
      { id: "3", seconds: 60, note: "60s", createdAt: 3 },
    ];
    expect(activeBookmarkIndex(bookmarks, 0)).toBe(-1);
    expect(activeBookmarkIndex(bookmarks, 5)).toBe(-1);
    expect(activeBookmarkIndex(bookmarks, 10)).toBe(0);
    expect(activeBookmarkIndex(bookmarks, 25)).toBe(0);
    expect(activeBookmarkIndex(bookmarks, 30)).toBe(1);
    expect(activeBookmarkIndex(bookmarks, 59)).toBe(1);
    expect(activeBookmarkIndex(bookmarks, 60)).toBe(2);
    expect(activeBookmarkIndex(bookmarks, 100)).toBe(2);
    expect(activeBookmarkIndex(bookmarks, null)).toBe(-1);
  });
});
