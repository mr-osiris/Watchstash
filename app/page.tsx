"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { CategorySidebar } from "@/components/category-sidebar";
import { QueuePanel } from "@/components/queue-panel";
import { AddVideoBar } from "@/components/add-video-bar";
import { YouTubePlayer, type YouTubePlayerHandle } from "@/components/youtube-player";
import { ChaptersBookmarksTabs } from "@/components/chapters-bookmarks-tabs";
import { HorizontalResizer } from "@/components/horizontal-resizer";
import { ThemeToggle } from "@/components/theme-toggle";
import { Resizer } from "@/components/resizer";
import { InfoButton } from "@/components/info-button";
import { MobileLayout } from "@/components/mobile-layout";
import { WidgetsBar, type WidgetId } from "@/components/widgets/widgets-bar";
import { WidgetsPickerButton } from "@/components/widgets/widgets-picker-button";
import { MemoryStatsButton } from "@/components/memory-stats-button";
import { DataSaverButton, DataSaverLayout } from "@/components/data-saver-layout";
import {
  CategoryPickerModal,
  type PendingVideo,
} from "@/components/category-picker-modal";
import { usePersistentState } from "@/lib/storage";
import { reorder } from "@/lib/dnd";
import {
  DEFAULT_CATEGORIES,
  DEFAULT_LAYOUT,
  CATEGORY_COLORS,
  type Category,
  type WatchstashState,
  type Video,
  type Bookmark,
} from "@/lib/types";
import {
  DEFAULT_VIEW_PREFS,
  filterAndSortVideos,
  getVideoStatus,
  isCustomViewActive,
  type ViewPrefs,
} from "@/lib/filters";
import {
  canonicalUrl,
  extractPlaylistId,
  extractVideoId,
  fetchOEmbed,
  fetchPlaylist,
  playlistFolderName,
  thumbnailUrl,
  type PlaylistData,
} from "@/lib/youtube";
import { PlaylistModal } from "@/components/playlist-modal";

const INITIAL_STATE: WatchstashState = {
  categories: DEFAULT_CATEGORIES,
  videos: [],
  activeCategoryId: "__all__",
  activeVideoId: null,
  layout: DEFAULT_LAYOUT,
};

const COMPLETE_THRESHOLD = 0.95;

// Panel width constraints (px)
const SIDEBAR_MIN = 160;
const SIDEBAR_MAX = 400;
const QUEUE_MIN = 200;
const QUEUE_MAX = 480;

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function ensureDefaults(s: WatchstashState): WatchstashState {
  const defaultById = Object.fromEntries(DEFAULT_CATEGORIES.map((c) => [c.id, c]));
  const existingIds = new Set((s.categories ?? []).map((c) => c.id));
  const base: Category[] = DEFAULT_CATEGORIES.filter((c) => !existingIds.has(c.id));
  // Backfill color onto stored default categories that predate the color field
  const mergedCategories: Category[] = [
    ...base,
    ...(s.categories ?? []).map((c) =>
      !c.color && defaultById[c.id]?.color
        ? { ...c, color: defaultById[c.id].color }
        : c
    ),
  ];

  // Defensive normalization for videos, bookmarks, and lastWatchedAt
  const normalizedVideos: Video[] = (s.videos ?? []).map((v) => ({
    ...v,
    bookmarks: Array.isArray(v.bookmarks)
      ? v.bookmarks.filter(
          (b): b is Bookmark =>
            Boolean(b) &&
            typeof b.id === "string" &&
            typeof b.seconds === "number" &&
            !Number.isNaN(b.seconds) &&
            typeof b.note === "string" &&
            typeof b.createdAt === "number"
        )
      : [],
    lastWatchedAt:
      typeof v.lastWatchedAt === "number"
        ? v.lastWatchedAt
        : v.watchedSeconds > 0
        ? v.addedAt
        : undefined,
  }));

  return {
    ...s,
    categories: mergedCategories,
    videos: normalizedVideos,
    layout: s.layout ?? DEFAULT_LAYOUT,
  };
}

function slug(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || `cat-${Date.now()}`
  );
}

/**
 * Small localStorage-backed state. Starts from `initial` (so SSR/first paint is
 * stable), then hydrates from storage after mount and persists on change.
 */
function usePersistedValue<T>(
  key: string,
  initial: T
): [T, React.Dispatch<React.SetStateAction<T>>] {
  const [value, setValue] = useState<T>(initial);
  const hydratedRef = useRef(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(key);
      if (raw != null) setValue(JSON.parse(raw) as T);
    } catch {
      // ignore
    }
    hydratedRef.current = true;
  }, [key]);

  useEffect(() => {
    if (!hydratedRef.current) return;
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // ignore
    }
  }, [key, value]);

  return [value, setValue];
}

export default function Home() {
  const [state, setState, hydrated, resetState] = usePersistentState<WatchstashState>(
    INITIAL_STATE
  );

  const lastSaveRef = useRef<Record<string, number>>({});
  const lastWatchedSaveRef = useRef<Record<string, number>>({});
  const playerRef = useRef<YouTubePlayerHandle>(null);
  const rightPanelRef = useRef<HTMLDivElement>(null);
  const triggerAddBookmarkRef = useRef<(() => void) | null>(null);

  // Chapters panel: below the video (center) by default, movable to the sidebar.
  const [chaptersInSidebar, setChaptersInSidebar] = usePersistedValue(
    "watchstash:chaptersInSidebar:v1",
    false
  );
  // Fraction of the right panel height given to chapters when in the sidebar.
  const [sidebarSplit, setSidebarSplit] = usePersistedValue(
    "watchstash:sidebarSplit:v1",
    0.4
  );

  // Data saver: stripped-down view (player + plain list) to cut memory/data.
  const [dataSaver, setDataSaver] = usePersistedValue(
    "watchstash:dataSaver:v1",
    false
  );
  // Widgets shown in the bottom bar — none by default, picked from the FAB.
  const [enabledWidgets, setEnabledWidgets] = usePersistedValue<WidgetId[]>(
    "watchstash:widgets:v1",
    []
  );

  // Part B Feature 2: Smart View Preferences (sort & status tab persisted)
  const [viewPrefs, setViewPrefs] = usePersistedValue<ViewPrefs>(
    "watchstash:viewPrefs:v1",
    DEFAULT_VIEW_PREFS
  );
  // Search query (not persisted across reloads)
  const [searchQuery, setSearchQuery] = useState("");

  const handleSplitDrag = useCallback(
    (clientY: number) => {
      const el = rightPanelRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.height === 0) return;
      setSidebarSplit(clamp((clientY - rect.top) / rect.height, 0.15, 0.85));
    },
    [setSidebarSplit]
  );

  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerLoading, setPickerLoading] = useState(false);
  const [pendingVideo, setPendingVideo] = useState<PendingVideo | null>(null);

  const [playlistOpen, setPlaylistOpen] = useState(false);
  const [playlistLoading, setPlaylistLoading] = useState(false);
  const [playlistError, setPlaylistError] = useState<string | null>(null);
  const [playlist, setPlaylist] = useState<PlaylistData | null>(null);
  // Set when a playlist URL also pointed at one video, enabling "just this one".
  const [pendingSingleId, setPendingSingleId] = useState<string | null>(null);

  const merged = useMemo(() => ensureDefaults(state), [state]);
  const { categories, videos, activeCategoryId, activeVideoId, layout } = merged;

  const sidebarWidth = layout.sidebarWidth;
  const queueWidth = layout.queueWidth;

  /* ---------- Resizers ---------- */

  const handleSidebarDrag = useCallback((dx: number) => {
    setState((s) => ({
      ...s,
      layout: {
        ...s.layout,
        sidebarWidth: clamp(
          (s.layout?.sidebarWidth ?? DEFAULT_LAYOUT.sidebarWidth) + dx,
          SIDEBAR_MIN,
          SIDEBAR_MAX
        ),
      },
    }));
  }, [setState]);

  const handleQueueDrag = useCallback((dx: number) => {
    setState((s) => ({
      ...s,
      layout: {
        ...s.layout,
        queueWidth: clamp(
          (s.layout?.queueWidth ?? DEFAULT_LAYOUT.queueWidth) - dx,
          QUEUE_MIN,
          QUEUE_MAX
        ),
      },
    }));
  }, [setState]);

  /* ---------- Counts & Filters ---------- */

  const counts = useMemo(() => {
    const out: Record<string, number> = {};
    for (const v of videos) {
      out[v.categoryId] = (out[v.categoryId] ?? 0) + 1;
    }
    return out;
  }, [videos]);

  const statusCounts = useMemo(() => {
    const categoryScopeVideos =
      activeCategoryId === "__all__"
        ? videos
        : videos.filter((v) => v.categoryId === activeCategoryId);

    let unwatched = 0;
    let watching = 0;
    let completed = 0;

    for (const v of categoryScopeVideos) {
      const s = getVideoStatus(v);
      if (s === "completed") completed++;
      else if (s === "watching") watching++;
      else unwatched++;
    }

    return {
      all: categoryScopeVideos.length,
      unwatched,
      watching,
      completed,
    };
  }, [videos, activeCategoryId]);

  const filteredVideos = useMemo(() => {
    return filterAndSortVideos(videos, {
      categoryId: activeCategoryId,
      status: viewPrefs.status,
      sort: viewPrefs.sort,
      search: searchQuery,
    });
  }, [videos, activeCategoryId, viewPrefs.status, viewPrefs.sort, searchQuery]);

  const isCustomView = useMemo(
    () => isCustomViewActive(viewPrefs.status, viewPrefs.sort, searchQuery),
    [viewPrefs.status, viewPrefs.sort, searchQuery]
  );

  const handleClearFilters = useCallback(() => {
    setViewPrefs((p) => ({ ...p, status: "all", sort: "added-desc" }));
    setSearchQuery("");
  }, [setViewPrefs]);

  const activeVideo = useMemo(
    () => videos.find((v) => v.id === activeVideoId) ?? null,
    [videos, activeVideoId]
  );

  const activeCategoryName = useMemo(() => {
    if (activeCategoryId === "__all__") return "this view";
    return categories.find((c) => c.id === activeCategoryId)?.name ?? "this category";
  }, [activeCategoryId, categories]);

  const contextualEmptyMessage = useMemo(() => {
    if (videos.length === 0) return "No videos yet.";
    if (searchQuery.trim() && filteredVideos.length === 0) {
      return `No ${
        viewPrefs.status !== "all" ? viewPrefs.status + " " : ""
      }videos match "${searchQuery.trim()}".`;
    }
    if (viewPrefs.status !== "all" && filteredVideos.length === 0) {
      return `No ${viewPrefs.status} videos in ${activeCategoryName}.`;
    }
    return `No videos in ${activeCategoryName}.`;
  }, [
    videos.length,
    searchQuery,
    filteredVideos.length,
    viewPrefs.status,
    activeCategoryName,
  ]);

  /* ---------- Categories ---------- */

  const addCategory = useCallback(
    (name: string) => {
      setState((s) => {
        let id = slug(name);
        const existing = new Set(s.categories.map((c) => c.id));
        let i = 2;
        while (existing.has(id)) id = `${slug(name)}-${i++}`;
        const color = CATEGORY_COLORS[Math.floor(Math.random() * CATEGORY_COLORS.length)];
        const cat: Category = { id, name, removable: true, color };
        return {
          ...s,
          categories: [...s.categories, cat],
          activeCategoryId: id,
        };
      });
      toast.success(`Category "${name}" added`);
    },
    [setState]
  );

  const removeCategory = useCallback(
    (id: string, moveToCategoryId: string | null) => {
      setState((s) => {
        const cat = s.categories.find((c) => c.id === id);
        if (!cat || !cat.removable) return s;
        const newCategories = s.categories.filter((c) => c.id !== id);
        const newVideos = moveToCategoryId
          ? s.videos.map((v) =>
              v.categoryId === id ? { ...v, categoryId: moveToCategoryId } : v
            )
          : s.videos.filter((v) => v.categoryId !== id);
        const stillActive = newVideos.some((v) => v.id === s.activeVideoId);
        return {
          ...s,
          categories: newCategories,
          videos: newVideos,
          activeCategoryId:
            s.activeCategoryId === id ? "__all__" : s.activeCategoryId,
          activeVideoId: stillActive ? s.activeVideoId : null,
        };
      });

      const cat = categories.find((c) => c.id === id);
      if (cat) {
        if (moveToCategoryId) {
          const target = categories.find((c) => c.id === moveToCategoryId);
          toast.success(
            `Deleted "${cat.name}", moved videos to "${target?.name ?? "another category"}"`
          );
        } else {
          toast.success(`Deleted "${cat.name}"`);
        }
      }
    },
    [setState, categories]
  );

  const renameCategory = useCallback(
    (id: string, name: string) => {
      const trimmed = name.trim();
      if (!trimmed) return;
      let oldName = "";
      setState((s) => {
        const cat = s.categories.find((c) => c.id === id);
        if (!cat || cat.name === trimmed) return s;
        oldName = cat.name;
        return {
          ...s,
          categories: s.categories.map((c) =>
            c.id === id ? { ...c, name: trimmed } : c
          ),
        };
      });
      if (oldName) toast.success(`Renamed "${oldName}" → "${trimmed}"`);
    },
    [setState]
  );

  const reorderCategories = useCallback(
    (fromId: string, toId: string) => {
      setState((s) => ({
        ...s,
        categories: reorder(s.categories, fromId, toId, (c) => c.id),
      }));
    },
    [setState]
  );

  const selectCategory = useCallback(
    (id: string) => {
      setState((s) => ({ ...s, activeCategoryId: id }));
    },
    [setState]
  );

  const clearCategory = useCallback(
    (categoryId: string) => {
      setState((s) => {
        const newVideos = s.videos.filter((v) => v.categoryId !== categoryId);
        const activeStillExists = newVideos.some(
          (v) => v.id === s.activeVideoId
        );
        return {
          ...s,
          videos: newVideos,
          activeVideoId: activeStillExists ? s.activeVideoId : null,
        };
      });
      const cat = categories.find((c) => c.id === categoryId);
      toast.success(`Cleared "${cat?.name ?? "category"}"`);
    },
    [setState, categories]
  );

  const clearAll = useCallback(() => {
    resetState();
    lastSaveRef.current = {};
    lastWatchedSaveRef.current = {};
    toast.success("Cleared all memory");
  }, [resetState]);

  /* ---------- Videos ---------- */

  const selectVideo = useCallback(
    (id: string) => {
      setState((s) => ({ ...s, activeVideoId: id }));
    },
    [setState]
  );

  const openVideoPicker = useCallback(
    async (videoId: string) => {
      setPlaylistOpen(false);
      setPickerOpen(true);
      setPickerLoading(true);
      setPendingVideo(null);
      try {
        const data = await fetchOEmbed(videoId);
        setPendingVideo({
          videoId,
          title: data.title || "Untitled video",
          author: data.author_name,
          thumbnail: data.thumbnail_url || thumbnailUrl(videoId),
        });
      } catch {
        setPendingVideo({
          videoId,
          title: "Untitled video",
          thumbnail: thumbnailUrl(videoId),
        });
      } finally {
        setPickerLoading(false);
      }
    },
    []
  );

  const handleAddUrl = useCallback(
    async (url: string) => {
      const listId = extractPlaylistId(url);
      const videoId = extractVideoId(url);

      if (listId) {
        setPendingSingleId(videoId);
        setPlaylist(null);
        setPlaylistError(null);
        setPlaylistLoading(true);
        setPlaylistOpen(true);
        try {
          setPlaylist(await fetchPlaylist(listId));
        } catch (err) {
          setPlaylistError(
            err instanceof Error ? err.message : "Couldn't read that playlist"
          );
        } finally {
          setPlaylistLoading(false);
        }
        return;
      }

      if (!videoId) {
        toast.error("Couldn't recognize a YouTube URL");
        return;
      }
      await openVideoPicker(videoId);
    },
    [openVideoPicker]
  );

  const closePlaylist = useCallback(() => {
    setPlaylistOpen(false);
    setPlaylist(null);
    setPlaylistError(null);
    setPendingSingleId(null);
  }, []);

  const addSingleFromPlaylist = useCallback(() => {
    if (!pendingSingleId) return;
    const id = pendingSingleId;
    setPendingSingleId(null);
    void openVideoPicker(id);
  }, [pendingSingleId, openVideoPicker]);

  const handlePickCategory = useCallback(
    (categoryId: string) => {
      if (!pendingVideo) return;
      const { videoId, title, author, thumbnail } = pendingVideo;

      let duplicate = false;
      setState((s) => {
        if (
          s.videos.some(
            (v) => v.videoId === videoId && v.categoryId === categoryId
          )
        ) {
          duplicate = true;
          return s;
        }
        const newVideo: Video = {
          id: `${videoId}-${Date.now()}`,
          videoId,
          title,
          author,
          thumbnail,
          categoryId,
          durationSeconds: 0,
          watchedSeconds: 0,
          completed: false,
          addedAt: Date.now(),
          bookmarks: [],
        };
        return {
          ...s,
          videos: [newVideo, ...s.videos],
          activeVideoId: s.activeVideoId ?? newVideo.id,
        };
      });

      setPickerOpen(false);
      setPendingVideo(null);

      const cat = categories.find((c) => c.id === categoryId);
      if (duplicate) {
        toast.warning(`Already in "${cat?.name ?? "this category"}"`);
      } else {
        toast.success(`Added to "${cat?.name ?? "queue"}"`);
      }
    },
    [pendingVideo, setState, categories]
  );

  const closePicker = useCallback(() => {
    setPickerOpen(false);
    setPendingVideo(null);
  }, []);

  const completeVideo = useCallback(
    (id: string, completed: boolean) => {
      setState((s) => ({
        ...s,
        videos: s.videos.map((v) =>
          v.id === id
            ? {
                ...v,
                completed,
                watchedSeconds: completed
                  ? v.durationSeconds || v.watchedSeconds
                  : v.watchedSeconds,
              }
            : v
        ),
        activeVideoId:
          completed && s.activeVideoId === id ? null : s.activeVideoId,
      }));
    },
    [setState]
  );

  const removeVideo = useCallback(
    (id: string) => {
      const video = videos.find((v) => v.id === id);
      setState((s) => ({
        ...s,
        videos: s.videos.filter((v) => v.id !== id),
        activeVideoId: s.activeVideoId === id ? null : s.activeVideoId,
      }));
      toast.success(`Removed "${video?.title ?? "video"}"`);
    },
    [setState, videos]
  );

  const resetVideo = useCallback(
    (id: string) => {
      let resetTitle = "";
      setState((s) => {
        const v = s.videos.find((x) => x.id === id);
        if (!v) return s;
        resetTitle = v.title;
        return {
          ...s,
          videos: s.videos.map((x) =>
            x.id === id
              ? { ...x, watchedSeconds: 0, completed: false }
              : x
          ),
          activeVideoId: s.activeVideoId === id ? null : s.activeVideoId,
        };
      });
      lastSaveRef.current[id] = 0;
      if (resetTitle) {
        toast.success(`Reset "${resetTitle}" to start`);
      }
    },
    [setState]
  );

  const reorderVideos = useCallback(
    (fromId: string, toId: string) => {
      setState((s) => ({
        ...s,
        videos: reorder(s.videos, fromId, toId, (v) => v.id),
      }));
    },
    [setState]
  );

  const moveVideoToCategory = useCallback(
    (videoId: string, categoryId: string) => {
      let moved = false;
      let videoTitle = "";
      setState((s) => {
        const v = s.videos.find((x) => x.id === videoId);
        if (!v || v.categoryId === categoryId) return s;
        moved = true;
        videoTitle = v.title;
        return {
          ...s,
          videos: s.videos.map((x) =>
            x.id === videoId ? { ...x, categoryId } : x
          ),
        };
      });
      if (moved) {
        const cat = categories.find((c) => c.id === categoryId);
        toast.success(
          `Moved "${videoTitle}" → ${cat?.name ?? "category"}`
        );
      }
    },
    [setState, categories]
  );

  /* ---------- Bookmarks ---------- */

  const handleAddBookmark = useCallback(
    (seconds: number, note: string) => {
      if (!activeVideoId) return;
      const newBookmark: Bookmark = {
        id: `bm-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        seconds,
        note,
        createdAt: Date.now(),
      };
      setState((s) => ({
        ...s,
        videos: s.videos.map((v) =>
          v.id === activeVideoId
            ? {
                ...v,
                bookmarks: [...(v.bookmarks ?? []), newBookmark],
              }
            : v
        ),
      }));
    },
    [activeVideoId, setState]
  );

  const handleEditBookmark = useCallback(
    (bookmarkId: string, note: string) => {
      if (!activeVideoId) return;
      setState((s) => ({
        ...s,
        videos: s.videos.map((v) =>
          v.id === activeVideoId
            ? {
                ...v,
                bookmarks: (v.bookmarks ?? []).map((b) =>
                  b.id === bookmarkId ? { ...b, note } : b
                ),
              }
            : v
        ),
      }));
    },
    [activeVideoId, setState]
  );

  const handleDeleteBookmark = useCallback(
    (bookmarkId: string) => {
      if (!activeVideoId) return;
      setState((s) => ({
        ...s,
        videos: s.videos.map((v) =>
          v.id === activeVideoId
            ? {
                ...v,
                bookmarks: (v.bookmarks ?? []).filter((b) => b.id !== bookmarkId),
              }
            : v
        ),
      }));
    },
    [activeVideoId, setState]
  );

  /* ---------- Playlists ---------- */

  const addPlaylist = useCallback(
    (target: { type: "new" } | { type: "category"; id: string }) => {
      if (!playlist) return;
      let addedCount = 0;
      let targetName = "";

      setState((s) => {
        let categories = s.categories;
        let categoryId: string;

        if (target.type === "new") {
          const name = playlistFolderName(playlist.title);
          const base = slug(name);
          const existing = new Set(s.categories.map((c) => c.id));
          let id = base;
          let i = 2;
          while (existing.has(id)) id = `${base}-${i++}`;
          const color =
            CATEGORY_COLORS[Math.floor(Math.random() * CATEGORY_COLORS.length)];
          categories = [...s.categories, { id, name, removable: true, color }];
          categoryId = id;
          targetName = name;
        } else {
          categoryId = target.id;
          targetName =
            s.categories.find((c) => c.id === categoryId)?.name ?? "folder";
        }

        const already = new Set(
          s.videos
            .filter((v) => v.categoryId === categoryId)
            .map((v) => v.videoId)
        );
        const now = Date.now();
        const fresh: Video[] = playlist.videos
          .filter((v) => !already.has(v.videoId))
          .map((v, i) => ({
            id: `${v.videoId}-${now}-${i}`,
            videoId: v.videoId,
            title: v.title,
            author: v.author,
            thumbnail: thumbnailUrl(v.videoId),
            categoryId,
            durationSeconds: v.durationSeconds,
            watchedSeconds: 0,
            completed: false,
            addedAt: now + i,
            bookmarks: [],
          }));
        addedCount = fresh.length;

        return {
          ...s,
          categories,
          videos: [...fresh, ...s.videos],
          activeCategoryId: categoryId,
          activeVideoId: s.activeVideoId ?? fresh[0]?.id ?? null,
        };
      });

      const total = playlist.videos.length;
      closePlaylist();
      if (addedCount === 0) {
        toast.warning(`Already in "${targetName}", nothing to add`);
      } else {
        const skipped = total - addedCount;
        toast.success(
          `Added ${addedCount} video${addedCount === 1 ? "" : "s"} to "${targetName}"` +
            (skipped > 0 ? ` · ${skipped} already there` : "")
        );
      }
    },
    [playlist, setState, closePlaylist]
  );

  /* ---------- Playback & Throttled Progress ---------- */

  const handleProgress = useCallback(
    (currentSeconds: number, durationSeconds: number) => {
      const id = activeVideoId;
      if (!id) return;

      const now = Date.now();
      const lastWatchedSaved = lastWatchedSaveRef.current[id] ?? 0;
      const shouldSaveWatchedAt = now - lastWatchedSaved >= 15000;
      if (shouldSaveWatchedAt) {
        lastWatchedSaveRef.current[id] = now;
      }

      // auto-complete at 95%+
      if (
        durationSeconds > 0 &&
        currentSeconds / durationSeconds >= COMPLETE_THRESHOLD
      ) {
        setState((s) => {
          const v = s.videos.find((x) => x.id === id);
          if (!v || v.completed) return s;
          return {
            ...s,
            videos: s.videos.map((x) =>
              x.id === id
                ? {
                    ...x,
                    completed: true,
                    watchedSeconds: durationSeconds,
                    durationSeconds,
                    lastWatchedAt: now,
                  }
                : x
            ),
          };
        });
        return;
      }

      const last = lastSaveRef.current[id] ?? 0;
      if (now - last < 1500) return;
      lastSaveRef.current[id] = now;

      setState((s) => ({
        ...s,
        videos: s.videos.map((v) =>
          v.id === id
            ? {
                ...v,
                watchedSeconds: Math.max(v.watchedSeconds, currentSeconds),
                durationSeconds:
                  durationSeconds > 0 ? durationSeconds : v.durationSeconds,
                lastWatchedAt: shouldSaveWatchedAt
                  ? now
                  : v.lastWatchedAt ?? (v.watchedSeconds > 0 ? v.addedAt : now),
              }
            : v
        ),
      }));
    },
    [activeVideoId, setState]
  );

  const handleEnded = useCallback(() => {
    if (!activeVideoId) return;
    const now = Date.now();
    lastWatchedSaveRef.current[activeVideoId] = now;
    setState((s) => ({
      ...s,
      videos: s.videos.map((v) =>
        v.id === activeVideoId
          ? {
              ...v,
              completed: true,
              watchedSeconds: v.durationSeconds || v.watchedSeconds,
              lastWatchedAt: now,
            }
          : v
      ),
    }));
  }, [activeVideoId, setState]);

  /* ---------- Mobile detection ---------- */

  const [isMobile, setIsMobile] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  /* ---------- Keyboard shortcuts ---------- */

  useEffect(() => {
    function isEditable(target: EventTarget | null): boolean {
      if (!(target instanceof HTMLElement)) return false;
      const tag = target.tagName;
      return (
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        tag === "SELECT" ||
        target.isContentEditable
      );
    }

    function onKey(e: KeyboardEvent) {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (isEditable(e.target)) return;

      // Shortcut "B": trigger bookmark add
      if (e.key === "b" || e.key === "B") {
        if (activeVideoId && triggerAddBookmarkRef.current) {
          e.preventDefault();
          triggerAddBookmarkRef.current();
          return;
        }
      }

      if (e.key === "Escape") {
        if (pickerOpen) return; // dialog handles it
        if (activeVideoId) {
          e.preventDefault();
          setState((s) => ({ ...s, activeVideoId: null }));
        }
        return;
      }

      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        if (filteredVideos.length === 0) return;
        e.preventDefault();
        const idx = filteredVideos.findIndex((v) => v.id === activeVideoId);
        let nextIdx: number;
        if (idx === -1) {
          nextIdx = e.key === "ArrowDown" ? 0 : filteredVideos.length - 1;
        } else {
          nextIdx =
            e.key === "ArrowDown"
              ? Math.min(filteredVideos.length - 1, idx + 1)
              : Math.max(0, idx - 1);
        }
        const next = filteredVideos[nextIdx];
        if (next) setState((s) => ({ ...s, activeVideoId: next.id }));
      }
    }

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeVideoId, filteredVideos, pickerOpen, setState]);

  /* ---------- Render ---------- */

  // Where playback should resume; a completed video starts over.
  const resumeSeconds =
    activeVideo && !activeVideo.completed ? activeVideo.watchedSeconds : 0;

  if (!hydrated) {
    return <div className="h-dvh w-full bg-stone-100 dark:bg-zinc-950" />;
  }

  if (dataSaver) {
    return (
      <>
        <DataSaverLayout
          hydrated={hydrated}
          categories={categories}
          counts={counts}
          totalCount={videos.length}
          activeCategoryId={activeCategoryId}
          filteredVideos={filteredVideos}
          activeVideo={activeVideo}
          activeVideoId={activeVideoId}
          emptyMessage={contextualEmptyMessage}
          pickerLoading={pickerLoading}
          onAddUrl={handleAddUrl}
          onSelectCategory={selectCategory}
          onSelectVideo={selectVideo}
          onCompleteVideo={completeVideo}
          onRemoveVideo={removeVideo}
          onProgress={handleProgress}
          onEnded={handleEnded}
          startSeconds={resumeSeconds}
          onExit={() => setDataSaver(false)}
          status={viewPrefs.status}
          onStatusChange={(status) => setViewPrefs((p) => ({ ...p, status }))}
          sort={viewPrefs.sort}
          onSortChange={(sort) => setViewPrefs((p) => ({ ...p, sort }))}
          search={searchQuery}
          onSearchChange={setSearchQuery}
        />
        <CategoryPickerModal
          open={pickerOpen}
          loading={pickerLoading}
          pending={pendingVideo}
          categories={categories}
          onPick={handlePickCategory}
          onClose={closePicker}
        />
        <PlaylistModal
          open={playlistOpen}
          loading={playlistLoading}
          error={playlistError}
          playlist={playlist}
          categories={categories}
          hasSingleVideo={pendingSingleId !== null}
          onAddToNewFolder={() => addPlaylist({ type: "new" })}
          onAddToCategory={(id) => addPlaylist({ type: "category", id })}
          onAddSingleVideo={addSingleFromPlaylist}
          onClose={closePlaylist}
        />
      </>
    );
  }

  const floatingButtons = (
    <div className="fixed bottom-4 right-4 z-40 flex items-center gap-3">
      <DataSaverButton onClick={() => setDataSaver(true)} />
      <WidgetsPickerButton
        enabled={enabledWidgets}
        onChange={setEnabledWidgets}
      />
      <MemoryStatsButton />
    </div>
  );

  if (isMobile) {
    return (
      <>
        <MobileLayout
          hydrated={hydrated}
          categories={categories}
          counts={counts}
          activeCategoryId={activeCategoryId}
          videos={videos}
          filteredVideos={filteredVideos}
          activeVideo={activeVideo}
          activeVideoId={activeVideoId}
          emptyMessage={contextualEmptyMessage}
          pickerLoading={pickerLoading}
          onAddUrl={handleAddUrl}
          onSelectCategory={selectCategory}
          onAddCategory={addCategory}
          onRemoveCategory={removeCategory}
          onRenameCategory={renameCategory}
          onClearCategory={clearCategory}
          onClearAll={clearAll}
          onSelectVideo={selectVideo}
          onCompleteVideo={completeVideo}
          onRemoveVideo={removeVideo}
          onResetVideo={resetVideo}
          onReorderVideos={reorderVideos}
          onProgress={handleProgress}
          onEnded={handleEnded}
          startSeconds={resumeSeconds}
          enabledWidgets={enabledWidgets}
          onAddBookmark={handleAddBookmark}
          onEditBookmark={handleEditBookmark}
          onDeleteBookmark={handleDeleteBookmark}
          status={viewPrefs.status}
          onStatusChange={(status) => setViewPrefs((p) => ({ ...p, status }))}
          statusCounts={statusCounts}
          sort={viewPrefs.sort}
          onSortChange={(sort) => setViewPrefs((p) => ({ ...p, sort }))}
          search={searchQuery}
          onSearchChange={setSearchQuery}
          onClearFilters={handleClearFilters}
          isCustomView={isCustomView}
        />
        <CategoryPickerModal
          open={pickerOpen}
          loading={pickerLoading}
          pending={pendingVideo}
          categories={categories}
          onPick={handlePickCategory}
          onClose={closePicker}
        />
        <PlaylistModal
          open={playlistOpen}
          loading={playlistLoading}
          error={playlistError}
          playlist={playlist}
          categories={categories}
          hasSingleVideo={pendingSingleId !== null}
          onAddToNewFolder={() => addPlaylist({ type: "new" })}
          onAddToCategory={(id) => addPlaylist({ type: "category", id })}
          onAddSingleVideo={addSingleFromPlaylist}
          onClose={closePlaylist}
        />
        {floatingButtons}
      </>
    );
  }

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-stone-100 text-black dark:bg-zinc-950 dark:text-zinc-100">
      {/* Left: Categories — resizable */}
      <div
        className="hidden shrink-0 sm:block"
        style={{ width: sidebarWidth }}
      >
        <CategorySidebar
          categories={categories}
          activeId={activeCategoryId}
          counts={counts}
          onSelect={selectCategory}
          onAdd={addCategory}
          onRemove={removeCategory}
          onRename={renameCategory}
          onReorder={reorderCategories}
          onClearCategory={clearCategory}
          onClearAll={clearAll}
          onVideoDropToCategory={moveVideoToCategory}
        />
      </div>

      {/* Resizer: sidebar ↔ player */}
      <Resizer
        onDrag={handleSidebarDrag}
        ariaLabel="Resize sidebar"
      />

      {/* Middle: Player */}
      <main className="dotted-bg flex min-w-0 flex-1 flex-col gap-2 p-3">
        <div className="flex shrink-0 items-center gap-2">
          <div className="min-w-0 flex-1">
            <AddVideoBar loading={pickerLoading} onSubmit={handleAddUrl} />
          </div>
          <InfoButton />
          <ThemeToggle />
        </div>

        <div className="flex flex-1 flex-col items-stretch justify-start gap-2 overflow-hidden">
          <YouTubePlayer
            ref={playerRef}
            videoId={hydrated && activeVideo ? activeVideo.videoId : null}
            startSeconds={resumeSeconds}
            onProgress={handleProgress}
            onEnded={handleEnded}
          />

          {activeVideo && (
            <>
              <div className="mx-2 flex items-start justify-between gap-2 border-2 border-black bg-white p-2 dark:border-zinc-100 dark:bg-zinc-900">
                <div className="min-w-0 flex-1">
                  <h2 className="text-sm font-black leading-tight uppercase">
                    {activeVideo.title}
                  </h2>
                  {activeVideo.author && (
                    <p className="mt-0.5 font-mono text-xs uppercase opacity-60">
                      {activeVideo.author}
                    </p>
                  )}
                </div>
                <a
                  href={canonicalUrl(activeVideo.videoId)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex shrink-0 items-center gap-1 border-2 border-black px-2 py-1 text-xs font-bold uppercase transition-colors hover:bg-red-500 hover:text-white dark:border-zinc-100 dark:hover:border-red-500"
                >
                  <ExternalLink className="h-3 w-3" />
                  YouTube
                </a>
              </div>

              {!chaptersInSidebar && (
                <div className="mx-2 shrink-0">
                  <ChaptersBookmarksTabs
                    key={activeVideo.videoId}
                    videoId={activeVideo.videoId}
                    durationSeconds={activeVideo.durationSeconds}
                    bookmarks={activeVideo.bookmarks ?? []}
                    onAddBookmark={handleAddBookmark}
                    onEditBookmark={handleEditBookmark}
                    onDeleteBookmark={handleDeleteBookmark}
                    onSeek={(s) => playerRef.current?.seekTo(s)}
                    getCurrentTime={() => playerRef.current?.getCurrentTime() ?? null}
                    getPlayerState={() => playerRef.current?.getPlayerState() ?? null}
                    variant="center"
                    onMove={() => setChaptersInSidebar(true)}
                    onTriggerAddBookmarkRef={triggerAddBookmarkRef}
                  />
                </div>
              )}
            </>
          )}
        </div>

        <WidgetsBar enabled={enabledWidgets} />
      </main>

      {/* Resizer: player ↔ queue */}
      <Resizer
        onDrag={handleQueueDrag}
        ariaLabel="Resize queue"
      />

      {/* Right panel — Queue, optionally split with Chapters/Bookmarks on top */}
      <div
        ref={rightPanelRef}
        className="hidden shrink-0 lg:flex lg:flex-col"
        style={{ width: queueWidth }}
      >
        {chaptersInSidebar && activeVideo ? (
          <>
            <div
              className="min-h-0 shrink-0 overflow-hidden"
              style={{ height: `${sidebarSplit * 100}%` }}
            >
              <ChaptersBookmarksTabs
                key={activeVideo.videoId}
                videoId={activeVideo.videoId}
                durationSeconds={activeVideo.durationSeconds}
                bookmarks={activeVideo.bookmarks ?? []}
                onAddBookmark={handleAddBookmark}
                onEditBookmark={handleEditBookmark}
                onDeleteBookmark={handleDeleteBookmark}
                onSeek={(s) => playerRef.current?.seekTo(s)}
                getCurrentTime={() => playerRef.current?.getCurrentTime() ?? null}
                getPlayerState={() => playerRef.current?.getPlayerState() ?? null}
                variant="sidebar"
                onMove={() => setChaptersInSidebar(false)}
                onTriggerAddBookmarkRef={triggerAddBookmarkRef}
              />
            </div>
            <HorizontalResizer
              onDrag={handleSplitDrag}
              ariaLabel="Resize chapters / queue"
            />
            <div className="min-h-0 flex-1">
              <QueuePanel
                videos={filteredVideos}
                activeVideoId={activeVideoId}
                emptyMessage={contextualEmptyMessage}
                onSelect={selectVideo}
                onComplete={completeVideo}
                onRemove={removeVideo}
                onReset={resetVideo}
                onReorder={reorderVideos}
                categories={categories}
                activeCategoryId={activeCategoryId}
                status={viewPrefs.status}
                onStatusChange={(status) => setViewPrefs((p) => ({ ...p, status }))}
                statusCounts={statusCounts}
                sort={viewPrefs.sort}
                onSortChange={(sort) => setViewPrefs((p) => ({ ...p, sort }))}
                search={searchQuery}
                onSearchChange={setSearchQuery}
                onClearFilters={handleClearFilters}
                isCustomView={isCustomView}
              />
            </div>
          </>
        ) : (
          <QueuePanel
            videos={filteredVideos}
            activeVideoId={activeVideoId}
            emptyMessage={contextualEmptyMessage}
            onSelect={selectVideo}
            onComplete={completeVideo}
            onRemove={removeVideo}
            onReset={resetVideo}
            onReorder={reorderVideos}
            categories={categories}
            activeCategoryId={activeCategoryId}
            status={viewPrefs.status}
            onStatusChange={(status) => setViewPrefs((p) => ({ ...p, status }))}
            statusCounts={statusCounts}
            sort={viewPrefs.sort}
            onSortChange={(sort) => setViewPrefs((p) => ({ ...p, sort }))}
            search={searchQuery}
            onSearchChange={setSearchQuery}
            onClearFilters={handleClearFilters}
            isCustomView={isCustomView}
          />
        )}
      </div>

      <CategoryPickerModal
        open={pickerOpen}
        loading={pickerLoading}
        pending={pendingVideo}
        categories={categories}
        onPick={handlePickCategory}
        onClose={closePicker}
      />

      <PlaylistModal
        open={playlistOpen}
        loading={playlistLoading}
        error={playlistError}
        playlist={playlist}
        categories={categories}
        hasSingleVideo={pendingSingleId !== null}
        onAddToNewFolder={() => addPlaylist({ type: "new" })}
        onAddToCategory={(id) => addPlaylist({ type: "category", id })}
        onAddSingleVideo={addSingleFromPlaylist}
        onClose={closePlaylist}
      />

      {floatingButtons}
    </div>
  );
}
