export type Video = {
  id: string; // e.g. "dQw4w9WgXcQ-1732626000000"
  videoId: string; // 11-char YouTube id
  title: string;
  author?: string;
  thumbnail?: string;
  categoryId: string;
  durationSeconds: number;
  watchedSeconds: number;
  completed: boolean;
  addedAt: number; // epoch ms
  bookmarks?: Bookmark[]; // Part B Feature 1
  lastWatchedAt?: number; // Part B Feature 2 (epoch ms)
};

export type Bookmark = {
  id: string;
  seconds: number;
  note: string;
  createdAt: number;
};

export type Category = {
  id: string;
  name: string;
  removable: boolean;
  color?: string; // CSS color string or var(--cat-*)
};

export type Layout = {
  sidebarWidth: number;
  queueWidth: number;
};

export const DEFAULT_LAYOUT: Layout = {
  sidebarWidth: 300,
  queueWidth: 425,
};

export type WatchstashState = {
  categories: Category[];
  videos: Video[];
  activeCategoryId: string;
  activeVideoId: string | null;
  layout: Layout;
};

/** Neo-brutalist semantic color tokens for category backgrounds */
export const CATEGORY_COLORS = [
  "var(--cat-1)", // blue
  "var(--cat-2)", // sage
  "var(--cat-3)", // peach
  "var(--cat-4)", // lilac
  "var(--cat-5)", // rose
];

export const DEFAULT_CATEGORIES: Category[] = [
  { id: "podcast", name: "Podcast", removable: false, color: "var(--cat-1)" },
  { id: "tutorial", name: "Tutorial", removable: false, color: "var(--cat-2)" },
  { id: "music", name: "Music", removable: false, color: "var(--cat-3)" },
  { id: "study", name: "Study", removable: false, color: "var(--cat-4)" },
];
