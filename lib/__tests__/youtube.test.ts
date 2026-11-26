import { describe, expect, it } from "vitest";
import { canonicalUrl, extractPlaylistId, extractVideoId, formatDuration, thumbnailUrl } from "../youtube";

describe("youtube pure utilities", () => {
  it("extracts video ID from diverse URL formats and bare IDs", () => {
    expect(extractVideoId("dQw4w9WgXcQ")).toBe("dQw4w9WgXcQ");
    expect(extractVideoId("https://www.youtube.com/watch?v=dQw4w9WgXcQ")).toBe("dQw4w9WgXcQ");
    expect(extractVideoId("https://youtu.be/dQw4w9WgXcQ")).toBe("dQw4w9WgXcQ");
    expect(extractVideoId("https://www.youtube.com/embed/dQw4w9WgXcQ")).toBe("dQw4w9WgXcQ");
    expect(extractVideoId("https://www.youtube.com/shorts/dQw4w9WgXcQ")).toBe("dQw4w9WgXcQ");
    expect(extractVideoId("")).toBe(null);
    expect(extractVideoId("not a url")).toBe(null);
  });

  it("extracts playlist IDs", () => {
    expect(extractPlaylistId("https://www.youtube.com/playlist?list=PLlaN88a7x66r5V7jK_k7")).toBe(
      "PLlaN88a7x66r5V7jK_k7"
    );
    expect(extractPlaylistId("https://www.youtube.com/watch?v=abc&list=PL123456789012")).toBe(
      "PL123456789012"
    );
  });

  it("builds canonical and thumbnail URLs", () => {
    expect(canonicalUrl("dQw4w9WgXcQ")).toBe("https://www.youtube.com/watch?v=dQw4w9WgXcQ");
    expect(thumbnailUrl("dQw4w9WgXcQ")).toBe("https://i.ytimg.com/vi/dQw4w9WgXcQ/mqdefault.jpg");
  });

  it("formats duration into mm:ss or h:mm:ss", () => {
    expect(formatDuration(0)).toBe("0:00");
    expect(formatDuration(-5)).toBe("0:00");
    expect(formatDuration(45)).toBe("0:45");
    expect(formatDuration(125)).toBe("2:05");
    expect(formatDuration(3600)).toBe("1:00:00");
    expect(formatDuration(3665)).toBe("1:01:05");
  });
});
