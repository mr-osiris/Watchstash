import { NextRequest, NextResponse } from "next/server";

/**
 * Reads a public playlist's videos off the YouTube playlist page.
 *
 * The Data API needs a key, so this parses the `ytInitialData` blob the page
 * ships instead. YouTube only puts the first ~100 entries in it (the rest load
 * on scroll), so longer playlists come back truncated.
 */

/* eslint-disable @typescript-eslint/no-explicit-any */
type Json = any;

const MAX_VIDEOS = 200;

function collect(node: Json, key: string, out: Json[]): Json[] {
  if (Array.isArray(node)) {
    for (const item of node) collect(item, key, out);
  } else if (node && typeof node === "object") {
    for (const [k, v] of Object.entries(node)) {
      if (k === key) out.push(v);
      collect(v, key, out);
    }
  }
  return out;
}

/** First value under `key` anywhere in the tree. */
function findFirst(node: Json, key: string): Json {
  const out = collect(node, key, []);
  return out.length > 0 ? out[0] : null;
}

/** "7:01" / "1:03:08" → seconds. */
function durationToSeconds(text: string): number {
  if (!/^\d{1,3}(:\d{2}){1,2}$/.test(text)) return 0;
  return text
    .split(":")
    .map((p) => parseInt(p, 10))
    .reduce((acc, n) => acc * 60 + n, 0);
}

function itemDuration(lockup: Json): number {
  for (const badge of collect(lockup, "thumbnailBadgeViewModel", [])) {
    const text = typeof badge?.text === "string" ? badge.text : "";
    const seconds = durationToSeconds(text);
    if (seconds > 0) return seconds;
  }
  return 0;
}

function itemAuthor(lockup: Json): string | undefined {
  for (const label of collect(lockup, "a11yLabel", [])) {
    if (typeof label === "string" && label.startsWith("Go to channel ")) {
      return label.slice("Go to channel ".length).trim() || undefined;
    }
  }
  return undefined;
}

export async function GET(req: NextRequest) {
  const list = req.nextUrl.searchParams.get("list");
  if (!list || !/^[A-Za-z0-9_-]{12,60}$/.test(list)) {
    return NextResponse.json({ error: "Missing or invalid list" }, { status: 400 });
  }

  let html: string;
  try {
    const res = await fetch(
      `https://www.youtube.com/playlist?list=${encodeURIComponent(list)}&hl=en`,
      {
        cache: "no-store",
        signal: AbortSignal.timeout(15000),
        headers: {
          // A desktop UA gets the data-rich page; the cookie skips the EU
          // consent interstitial, which carries no playlist data.
          "User-Agent":
            "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0 Safari/537.36",
          "Accept-Language": "en-US,en;q=0.9",
          Cookie: "SOCS=CAI; CONSENT=YES+1",
        },
      }
    );
    if (!res.ok) {
      return NextResponse.json(
        { error: "Couldn't reach that playlist" },
        { status: res.status === 404 ? 404 : 502 }
      );
    }
    html = await res.text();
  } catch {
    return NextResponse.json({ error: "Couldn't reach that playlist" }, { status: 502 });
  }

  const match = html.match(/var ytInitialData = (\{[\s\S]*?\});<\/script>/);
  if (!match) {
    return NextResponse.json({ error: "Couldn't read that playlist" }, { status: 502 });
  }

  let data: Json;
  try {
    data = JSON.parse(match[1]);
  } catch {
    return NextResponse.json({ error: "Couldn't read that playlist" }, { status: 502 });
  }

  const videos: {
    videoId: string;
    title: string;
    author?: string;
    durationSeconds: number;
  }[] = [];
  const seen = new Set<string>();

  for (const lockup of collect(data, "lockupViewModel", [])) {
    if (lockup?.contentType !== "LOCKUP_CONTENT_TYPE_VIDEO") continue;
    const videoId = lockup?.contentId;
    if (typeof videoId !== "string" || seen.has(videoId)) continue;
    const title = findFirst(lockup?.metadata, "title")?.content;
    if (typeof title !== "string" || !title) continue;
    seen.add(videoId);
    videos.push({
      videoId,
      title,
      author: itemAuthor(lockup),
      durationSeconds: itemDuration(lockup),
    });
    if (videos.length >= MAX_VIDEOS) break;
  }

  if (videos.length === 0) {
    return NextResponse.json(
      { error: "No videos found. Is the playlist private?" },
      { status: 404 }
    );
  }

  const header = data?.header?.playlistHeaderRenderer;
  const title =
    data?.metadata?.playlistMetadataRenderer?.title ??
    header?.title?.simpleText ??
    "Playlist";
  const author = header?.ownerText?.runs?.[0]?.text;

  return NextResponse.json({
    listId: list,
    title,
    author: typeof author === "string" ? author : undefined,
    videos,
  });
}
