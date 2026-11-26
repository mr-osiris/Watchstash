# Watchstash
> Your personal stash of videos

A clean, distraction-free YouTube watchlist and video player built with Next.js 16, React 19, Tailwind CSS 4, and shadcn (base-ui), styled in a bold neo-brutalist aesthetic.

---

## Features

### Core Watchlist & Distraction-Free Player
- **Consolidated Workspace**: All your saved YouTube videos in one focused interface with no recommendation rabbit holes.
- **Direct Playback**: In-app YouTube player with resume playback support and automatic watch progress tracking.
- **Custom Categories / Folders**: Organize videos into custom categories (Podcast, Tutorial, Music, Study, etc.) with custom background colors and drag-and-drop reordering.
- **Queue Management**: Drag to reorder videos, mark videos complete, or reset progress.
- **Video Chapters**: Import timestamps from YouTube descriptions to jump across sections. Move chapters between below-the-player and sidebar positions.
- **Widgets Bar**: Focus timer (Pomodoro with audio alerts), quick task list, and random developer jokes.
- **Storage Meter**: Live breakdown of browser `localStorage` usage by category folder.
- **Data Saver Mode**: Lightweight view stripping thumbnails, shadows, and widgets to minimize bandwidth and memory usage.

### Video Notes & Timestamp Bookmarks
- **Instant Timestamp Capture**: Click "+ Add Bookmark" or press `B` while watching to capture the current playback position.
- **Inline Note Taking**: Add an optional note (up to 140 characters with live character counter); empty notes automatically default to the timestamp label.
- **Jump to Moment**: Click any bookmark timestamp or note to seek the player immediately to that second.
- **Active Bookmark Highlighting**: Visually highlights the nearest bookmark before or at the current playback timestamp.
- **Duplicate Prevention**: Warns if a bookmark already exists within 1 second of the current timestamp.
- **Edit & Delete**: In-place inline note editing and safe deletion (confirmation modal only when notes contain text).
- **Queue Badges**: Video cards in the queue display a bookmark badge indicating how many bookmarks have been saved.
- **Multi-Layout Support**:
  - **Desktop**: Full interactive panel integrated in the `Chapters | Bookmarks` segmented toggle.
  - **Mobile**: Touch-friendly tab panel with bookmark capture and seek.
  - **Data Saver**: Read-only bookmark list linking out directly to `youtube.com/watch?v=ID&t=Ns`.

### Smart Filters & Sorting
- **Real-Time Status Tabs**: Instant filtering by playback state with live count badges:
  - **All**: All videos in the current category scope.
  - **Unwatched**: Videos with no progress ($\le 3\text{ s}$).
  - **Watching**: In-progress videos ($> 3\text{ s}$ and not marked completed).
  - **Completed**: Videos marked complete.
- **Flexible Sorting**:
  - **Recently added** (default)
  - **Last watched** (sorted by latest watch activity, falling back to added date)
  - **Duration (shortest first)**
  - **Duration (longest first)**
- **Debounced Instant Search**: Case-insensitive substring matching across video titles and channel/author names with a quick clear (`x`) button.
- **Category Chips**: In "All categories" view (`__all__`), video cards display their category color chip.
- **Reorder Safety Lock**: Manual drag-reordering is locked when any filter, search query, or non-default sort is active (showing a tooltip hint: *"Clear sort/filters to reorder"*), preventing corruption of stored queue order.
- **View Preferences Persistence**: Chosen status tab and sort option persist across reloads in `watchstash:viewPrefs:v1` (search queries reset on reload).

---

## Keyboard Shortcuts

| Shortcut | Context | Action |
| :--- | :--- | :--- |
| `B` | Anywhere (when no input is focused) | Capture current timestamp and open Add Bookmark note field |
| `Enter` | While typing bookmark note | Save bookmark |
| `Esc` | While typing bookmark note | Cancel bookmark draft |
| `Esc` | Normal viewing | Deselect active video |
| `ArrowDown` | Normal viewing | Play next video in the filtered queue |
| `ArrowUp` | Normal viewing | Play previous video in the filtered queue |

---

## LocalStorage Schema

Watchstash stores 100% of its data in your browser's `localStorage`—no accounts, no database, no telemetry.

| Key | Type | Description |
| :--- | :--- | :--- |
| `watchstash:v1` | `WatchstashState` | Main state object containing categories, videos, active category/video IDs, and panel layout widths. |
| `watchstash:viewPrefs:v1` | `ViewPrefs` | Saved queue filter preferences (`{ status: "all" \| "unwatched" \| "watching" \| "completed", sort: "added-desc" \| "watched-desc" \| "duration-asc" \| "duration-desc" }`). |
| `watchstash:theme` | `"light" \| "dark" \| "system"` | User interface theme preference. |
| `watchstash:chapters:v1` | `Record<string, { raw: string; chapters: Chapter[] }>` | Custom imported chapters indexed by YouTube video ID. |
| `watchstash:todos:v1` | `Todo[]` | Task list items in the Todo widget. |
| `watchstash:pomodoro:v1` | `PomodoroState` | Pomodoro timer duration, status, and remaining seconds. |
| `watchstash:chaptersInSidebar:v1` | `boolean` | Whether chapters/bookmarks are positioned in the sidebar or below the player. |
| `watchstash:sidebarSplit:v1` | `number` | Vertical split fraction (0.15–0.85) when chapters are in the sidebar. |
| `watchstash:dataSaver:v1` | `boolean` | Whether Data Saver mode is active. |
| `watchstash:widgets:v1` | `WidgetId[]` | Array of enabled widgets shown below the player. |

### Video Data Model (`watchstash:v1`)
```ts
type Video = {
  id: string;             // Unique identifier, e.g. "dQw4w9WgXcQ-1732626000000"
  videoId: string;        // 11-character YouTube video ID
  title: string;          // Video title
  author?: string;        // Channel name
  thumbnail?: string;     // Thumbnail image URL
  categoryId: string;     // Target category ID
  durationSeconds: number;// Video duration in seconds
  watchedSeconds: number; // Playback progress in seconds
  completed: boolean;     // Whether video is marked complete
  addedAt: number;        // Epoch timestamp (ms) when added
  bookmarks?: Bookmark[]; // Array of timestamp bookmarks (Part B)
  lastWatchedAt?: number; // Epoch timestamp (ms) of latest playback (Part B)
};

type Bookmark = {
  id: string;             // Unique bookmark ID, e.g. "bm-1732626000000-abc12"
  seconds: number;        // Bookmark timestamp in whole seconds
  note: string;           // Bookmark note (up to 140 characters)
  createdAt: number;      // Epoch timestamp (ms) when created
};
```

---

## Development

```bash
# Install dependencies
npm install

# Run unit tests
npm test

# Run type-check
npx tsc --noEmit

# Start development server
npm run dev

# Build production bundle
npm run build

# Start production server
npm start
```
