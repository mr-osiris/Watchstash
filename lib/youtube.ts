export function extractVideoId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  // Already an 11-char ID
  if (/^[A-Za-z0-9_-]{11}$/.test(trimmed)) return trimmed;

  // Add a protocol when missing so `new URL` can parse bare hosts
  // (e.g. "youtube.com/watch?v=ID", "youtu.be/ID").
  const withProtocol = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;

  try {
    const url = new URL(withProtocol);
    const host = url.hostname.replace(/^www\./, "");

    if (host === "youtu.be") {
      const id = url.pathname.slice(1).split("/")[0];
      return /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
    }

    if (host.endsWith("youtube.com") || host.endsWith("youtube-nocookie.com")) {
      const v = url.searchParams.get("v");
      if (v && /^[A-Za-z0-9_-]{11}$/.test(v)) return v;

      const parts = url.pathname.split("/").filter(Boolean);
      // /embed/{id}, /shorts/{id}, /live/{id}, /v/{id}
      const idx = parts.findIndex((p) =>
        ["embed", "shorts", "live", "v"].includes(p)
      );
      if (idx !== -1 && parts[idx + 1] && /^[A-Za-z0-9_-]{11}$/.test(parts[idx + 1])) {
        return parts[idx + 1];
      }
    }
  } catch {
    // not a URL
  }

  return null;
}

export function canonicalUrl(videoId: string): string {
  return `https://www.youtube.com/watch?v=${videoId}`;
}

export function thumbnailUrl(videoId: string): string {
  return `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`;
}

export type OEmbedData = {
  title: string;
  author_name?: string;
  thumbnail_url?: string;
};

export async function fetchOEmbed(videoId: string): Promise<OEmbedData> {
  const res = await fetch(
    `/api/oembed?url=${encodeURIComponent(canonicalUrl(videoId))}`
  );
  if (!res.ok) throw new Error("Failed to fetch video info");
  return (await res.json()) as OEmbedData;
}

export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return "0:00";
  const s = Math.floor(seconds);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) {
    return `${h}:${m.toString().padStart(2, "0")}:${sec
      .toString()
      .padStart(2, "0")}`;
  }
  return `${m}:${sec.toString().padStart(2, "0")}`;
}

/**
 * Playlist id from a URL, or null when there isn't a usable one.
 * Auto-generated mixes/radio ("RD…") and private lists ("WL", "LM") are
 * skipped — they're per-viewer and can't be read.
 */
export function extractPlaylistId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  const withProtocol = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;
  try {
    const url = new URL(withProtocol);
    const host = url.hostname.replace(/^www\./, "");
    if (
      host !== "youtu.be" &&
      !host.endsWith("youtube.com") &&
      !host.endsWith("youtube-nocookie.com")
    ) {
      return null;
    }
    const list = url.searchParams.get("list");
    if (!list || !/^[A-Za-z0-9_-]{12,60}$/.test(list)) return null;
    if (/^(RD|UL|WL|LM)/.test(list)) return null;
    return list;
  } catch {
    return null;
  }
}

export type PlaylistVideo = {
  videoId: string;
  title: string;
  author?: string;
  durationSeconds: number;
};

export type PlaylistData = {
  listId: string;
  title: string;
  author?: string;
  videos: PlaylistVideo[];
};

export async function fetchPlaylist(listId: string): Promise<PlaylistData> {
  const res = await fetch(`/api/playlist?list=${encodeURIComponent(listId)}`);
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: string } | null;
    throw new Error(body?.error || "Failed to fetch playlist");
  }
  return (await res.json()) as PlaylistData;
}

/**
 * Folder name for a playlist. Titles like
 * "Strivers A2Z-DSA Course | Complete DSA..." are too long to sit in the
 * sidebar, so keep the part before the first separator and cap the length.
 */
export function playlistFolderName(title: string): string {
  const trimmed = title.trim();
  const head = trimmed.split(/\s*[|\u2013\u2014:\u00b7]\s*/)[0].trim() || trimmed;
  if (head.length <= 28) return head;
  const cut = head.slice(0, 28);
  const space = cut.lastIndexOf(" ");
  const kept = (space > 12 ? cut.slice(0, space) : cut).replace(
    /[\s\-\u2013\u2014|:\u00b7&,.(]+$/,
    ""
  );
  return `${kept}\u2026`;
}
