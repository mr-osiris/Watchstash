"use client";

import { useEffect, useRef, useState } from "react";
import { Bookmark as BookmarkIcon, List, PanelRight, Undo2 } from "lucide-react";
import { ChaptersPanel } from "@/components/chapters-panel";
import { BookmarksPanel } from "@/components/bookmarks-panel";
import type { Bookmark } from "@/lib/types";

type Props = {
  videoId: string;
  durationSeconds?: number;
  bookmarks: Bookmark[];
  onAddBookmark: (seconds: number, note: string) => void;
  onEditBookmark: (bookmarkId: string, note: string) => void;
  onDeleteBookmark: (bookmarkId: string) => void;
  onSeek: (seconds: number) => void;
  getCurrentTime?: () => number | null;
  getPlayerState?: () => number | null;
  variant?: "center" | "sidebar";
  onMove?: () => void;
  onTriggerAddBookmarkRef?: React.MutableRefObject<(() => void) | null>;
};

export function ChaptersBookmarksTabs({
  videoId,
  durationSeconds = 0,
  bookmarks,
  onAddBookmark,
  onEditBookmark,
  onDeleteBookmark,
  onSeek,
  getCurrentTime,
  getPlayerState,
  variant = "center",
  onMove,
  onTriggerAddBookmarkRef,
}: Props) {
  const [activeTab, setActiveTab] = useState<"chapters" | "bookmarks">("chapters");
  const [open, setOpen] = useState(false);
  const sidebar = variant === "sidebar";

  const bookmarksTriggerRef = useRef<(() => void) | null>(null);

  // If shortcut "B" is pressed, ensure Bookmarks tab is active and open
  useEffect(() => {
    if (onTriggerAddBookmarkRef) {
      onTriggerAddBookmarkRef.current = () => {
        setActiveTab("bookmarks");
        setOpen(true);
        setTimeout(() => {
          bookmarksTriggerRef.current?.();
        }, 50);
      };
      return () => {
        onTriggerAddBookmarkRef.current = null;
      };
    }
  }, [onTriggerAddBookmarkRef]);

  const moveButton = onMove ? (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onMove();
      }}
      title={sidebar ? "Move back below video" : "Move to sidebar"}
      aria-label={sidebar ? "Move back below video" : "Move to sidebar"}
      className="grid h-6 w-6 shrink-0 place-items-center border-2 border-black bg-white text-black hover:bg-[var(--paper)] active:translate-x-px active:translate-y-px dark:border-zinc-100 dark:bg-zinc-950 dark:text-zinc-100 dark:hover:bg-[var(--paper)]"
    >
      {sidebar ? (
        <Undo2 className="h-3.5 w-3.5" strokeWidth={3} />
      ) : (
        <PanelRight className="h-3.5 w-3.5" strokeWidth={3} />
      )}
    </button>
  ) : null;

  // Sidebar variant: full height, segmented tabs in top header
  if (sidebar) {
    return (
      <div
        className="dotted-bg flex h-full w-full flex-col border-l-2 border-black bg-stone-50 dark:border-zinc-100 dark:bg-zinc-950"
        style={{ animation: "widget-slide-up 0.18s ease-out" }}
      >
        <div className="flex shrink-0 items-center justify-between gap-2 border-b-2 border-black bg-[var(--brand)] px-2 py-1.5 text-[var(--brand-ink)] brutal-shadow dark:border-zinc-100">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setActiveTab("chapters")}
              className={`flex items-center gap-1 border-2 border-black px-2 py-0.5 text-xs font-black uppercase tracking-tight transition-colors ${
                activeTab === "chapters"
                  ? "bg-white text-black brutal-shadow-sm dark:bg-zinc-900 dark:text-zinc-100"
                  : "bg-transparent text-[var(--brand-ink)]/80 hover:bg-white/20 hover:text-[var(--brand-ink)]"
              }`}
            >
              <List className="h-3.5 w-3.5" strokeWidth={2.5} />
              <span>Chapters</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("bookmarks")}
              className={`flex items-center gap-1 border-2 border-black px-2 py-0.5 text-xs font-black uppercase tracking-tight transition-colors ${
                activeTab === "bookmarks"
                  ? "bg-white text-black brutal-shadow-sm dark:bg-zinc-900 dark:text-zinc-100"
                  : "bg-transparent text-[var(--brand-ink)]/80 hover:bg-white/20 hover:text-[var(--brand-ink)]"
              }`}
            >
              <BookmarkIcon className="h-3.5 w-3.5" strokeWidth={2.5} />
              <span>Bookmarks</span>
              {bookmarks.length > 0 && (
                <span className="font-mono text-[10px] font-bold">
                  ({bookmarks.length})
                </span>
              )}
            </button>
          </div>
          {moveButton}
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-2">
          {activeTab === "chapters" ? (
            <ChaptersPanel
              key={videoId}
              videoId={videoId}
              onSeek={onSeek}
              getCurrentTime={getCurrentTime}
              getPlayerState={getPlayerState}
              variant="sidebar"
            />
          ) : (
            <BookmarksPanel
              key={videoId}
              videoId={videoId}
              durationSeconds={durationSeconds}
              bookmarks={bookmarks}
              onAddBookmark={onAddBookmark}
              onEditBookmark={onEditBookmark}
              onDeleteBookmark={onDeleteBookmark}
              onSeek={onSeek}
              getCurrentTime={getCurrentTime}
              getPlayerState={getPlayerState}
              variant="sidebar"
              onTriggerAddRef={bookmarksTriggerRef}
            />
          )}
        </div>
      </div>
    );
  }

  // Center variant: collapsible box below video
  return (
    <div className="border-2 border-black bg-white dark:border-zinc-100 dark:bg-zinc-900">
      <div className="flex w-full items-center justify-between gap-1.5 p-1.5">
        <div className="flex items-center gap-1">
          {/* Toggle expand/collapse */}
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            className="grid h-6 w-6 place-items-center border-2 border-black bg-white text-xs font-black hover:bg-[var(--paper)] dark:border-zinc-100 dark:bg-zinc-950 dark:text-zinc-100 dark:hover:bg-[var(--paper)]"
          >
            <span aria-hidden>{open ? "▲" : "▼"}</span>
          </button>

          {/* Tab 1: Chapters */}
          <button
            type="button"
            onClick={() => {
              setActiveTab("chapters");
              setOpen(true);
            }}
            className={`border-2 border-black px-2 py-0.5 text-xs font-black uppercase tracking-tight transition-colors ${
              open && activeTab === "chapters"
                ? "bg-[var(--brand)] text-[var(--brand-ink)]"
                : "bg-white hover:bg-stone-100 dark:bg-zinc-950 dark:text-zinc-100"
            }`}
          >
            Chapters
          </button>

          {/* Tab 2: Bookmarks */}
          <button
            type="button"
            onClick={() => {
              setActiveTab("bookmarks");
              setOpen(true);
            }}
            className={`flex items-center gap-1 border-2 border-black px-2 py-0.5 text-xs font-black uppercase tracking-tight transition-colors ${
              open && activeTab === "bookmarks"
                ? "bg-[var(--brand)] text-[var(--brand-ink)]"
                : "bg-white hover:bg-stone-100 dark:bg-zinc-950 dark:text-zinc-100"
            }`}
          >
            <span>Bookmarks</span>
            {bookmarks.length > 0 && (
              <span className="font-mono text-[10px] font-bold">
                ({bookmarks.length})
              </span>
            )}
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          {/* Quick Add Bookmark button */}
          <button
            type="button"
            onClick={() => {
              setActiveTab("bookmarks");
              setOpen(true);
              setTimeout(() => {
                bookmarksTriggerRef.current?.();
              }, 50);
            }}
            title="Add Bookmark (B)"
            className="flex items-center gap-1 border border-black bg-[var(--accent)] px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase text-[var(--accent-ink)] hover:brightness-105 dark:border-zinc-100"
          >
            <BookmarkIcon className="h-2.5 w-2.5" />
            <span>+ Note (B)</span>
          </button>
          {moveButton}
        </div>
      </div>

      {open && (
        <div className="border-t-2 border-black p-2 dark:border-zinc-100">
          {activeTab === "chapters" ? (
            <ChaptersPanel
              key={videoId}
              videoId={videoId}
              onSeek={onSeek}
              getCurrentTime={getCurrentTime}
              getPlayerState={getPlayerState}
              variant="center"
            />
          ) : (
            <BookmarksPanel
              key={videoId}
              videoId={videoId}
              durationSeconds={durationSeconds}
              bookmarks={bookmarks}
              onAddBookmark={onAddBookmark}
              onEditBookmark={onEditBookmark}
              onDeleteBookmark={onDeleteBookmark}
              onSeek={onSeek}
              getCurrentTime={getCurrentTime}
              getPlayerState={getPlayerState}
              variant="center"
              onTriggerAddRef={bookmarksTriggerRef}
            />
          )}
        </div>
      )}
    </div>
  );
}
