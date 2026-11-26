"use client";

import { Bookmark as BookmarkIcon, ExternalLink, GripVertical, RotateCcw, Trash2 } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { canonicalUrl, formatDuration, thumbnailUrl } from "@/lib/youtube";
import { useDragReorder } from "@/lib/dnd";
import type { Category, Video } from "@/lib/types";
import { normalizeCategoryColor } from "@/lib/colors";
import { QueueFilters } from "./queue-filters";
import type { SortOption, WatchStatusFilter } from "@/lib/filters";

type Props = {
  videos: Video[];
  activeVideoId: string | null;
  emptyMessage?: string;
  onSelect: (id: string) => void;
  onComplete: (id: string, completed: boolean) => void;
  onRemove: (id: string) => void;
  onReset: (id: string) => void;
  onReorder: (fromId: string, toId: string) => void;
  // Part B Feature 2 additions
  categories?: Category[];
  activeCategoryId?: string;
  status?: WatchStatusFilter;
  onStatusChange?: (status: WatchStatusFilter) => void;
  statusCounts?: {
    all: number;
    unwatched: number;
    watching: number;
    completed: number;
  };
  sort?: SortOption;
  onSortChange?: (sort: SortOption) => void;
  search?: string;
  onSearchChange?: (search: string) => void;
  onClearFilters?: () => void;
  isCustomView?: boolean;
};

export function QueuePanel({
  videos,
  activeVideoId,
  emptyMessage,
  onSelect,
  onComplete,
  onRemove,
  onReset,
  onReorder,
  categories = [],
  activeCategoryId,
  status = "all",
  onStatusChange,
  statusCounts,
  sort = "added-desc",
  onSortChange,
  search = "",
  onSearchChange,
  onClearFilters,
  isCustomView = false,
}: Props) {
  const dnd = useDragReorder(onReorder);
  const categoryMap = new Map(categories.map((c) => [c.id, c]));

  return (
    <div className="dotted-bg flex h-full w-full flex-col border-l-2 border-black bg-stone-50 dark:border-zinc-100 dark:bg-zinc-950">
      {/* Header */}
      <div className="flex items-center justify-between border-b-2 border-black bg-[var(--brand)] px-3 py-2 text-[var(--brand-ink)] brutal-shadow dark:border-zinc-100">
        <h2 className="text-sm font-black uppercase tracking-tight">Queue</h2>
        <span className="font-mono text-xs font-bold text-[var(--accent)]">
          {videos.length.toString().padStart(2, "0")}
        </span>
      </div>

      {/* Smart Filters & Sort Controls */}
      {onStatusChange && onSortChange && onSearchChange && onClearFilters && statusCounts && (
        <QueueFilters
          status={status}
          onStatusChange={onStatusChange}
          statusCounts={statusCounts}
          sort={sort}
          onSortChange={onSortChange}
          search={search}
          onSearchChange={onSearchChange}
          onClearFilters={onClearFilters}
          isCustomView={isCustomView}
        />
      )}

      {/* Video List */}
      <ScrollArea className="min-h-0 flex-1">
        {videos.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-1 px-4 py-12 text-center">
            <p className="text-sm font-bold uppercase">
              {emptyMessage ?? "Empty queue"}
            </p>
            {isCustomView ? (
              <button
                type="button"
                onClick={onClearFilters}
                className="mt-2 border-2 border-black bg-[var(--accent)] px-2 py-1 font-mono text-[10px] font-bold uppercase text-[var(--accent-ink)] hover:brightness-105 dark:border-zinc-100"
              >
                Clear filters
              </button>
            ) : (
              <p className="font-mono text-[10px] uppercase opacity-60">
                Paste a URL above
              </p>
            )}
          </div>
        ) : (
          <ul className="flex flex-col" onDragEnd={isCustomView ? undefined : dnd.onDragEnd}>
            {videos.map((v) => {
              const pct =
                v.durationSeconds > 0
                  ? Math.min(
                      100,
                      Math.max(0, (v.watchedSeconds / v.durationSeconds) * 100)
                    )
                  : 0;
              const active = v.id === activeVideoId;
              const dragging = !isCustomView && dnd.draggingId === v.id;
              const dropTarget =
                !isCustomView && dnd.overId === v.id && dnd.draggingId !== v.id;
              const category = categoryMap.get(v.categoryId);
              const showCategoryChip = activeCategoryId === "__all__" && category;
              const bookmarkCount = v.bookmarks?.length ?? 0;

              return (
                <li
                  key={v.id}
                  draggable={!isCustomView}
                  onDragStart={(e) => {
                    if (isCustomView) {
                      e.preventDefault();
                      return;
                    }
                    dnd.onDragStart(v.id)(e);
                    try {
                      e.dataTransfer.setData(
                        "application/x-watchstash-video",
                        v.id
                      );
                    } catch {
                      // ignore
                    }
                  }}
                  onDragOver={isCustomView ? undefined : dnd.onDragOver(v.id)}
                  onDragLeave={isCustomView ? undefined : dnd.onDragLeave(v.id)}
                  onDrop={isCustomView ? undefined : dnd.onDrop(v.id)}
                  className={`group relative border-b-2 border-black bg-white transition-colors hover:bg-stone-100 dark:border-zinc-100 dark:bg-zinc-900 dark:hover:bg-zinc-800 ${
                    dragging ? "opacity-40" : ""
                  } ${dropTarget ? "border-t-4 border-t-[var(--accent)]" : ""}`}
                >
                  {active && !v.completed && (
                    <span
                      className="pointer-events-none absolute inset-y-0 left-0 w-1.5 bg-[var(--brand)]"
                      aria-hidden
                    />
                  )}
                  <div className="flex items-start gap-1.5 p-2">
                    <span
                      className={`mt-1 flex items-center ${
                        isCustomView
                          ? "cursor-not-allowed opacity-25"
                          : "cursor-grab text-black/40 active:cursor-grabbing dark:text-zinc-400"
                      }`}
                      title={
                        isCustomView
                          ? "Clear sort/filters to reorder"
                          : "Drag to reorder"
                      }
                      aria-hidden
                    >
                      <GripVertical className="h-3.5 w-3.5" />
                    </span>
                    <Checkbox
                      checked={v.completed}
                      onCheckedChange={(c) => onComplete(v.id, c === true)}
                      onClick={(e) => e.stopPropagation()}
                      className="mt-1 border-2 border-black"
                      aria-label="Mark complete"
                    />
                    <button
                      type="button"
                      onClick={() => onSelect(v.id)}
                      className="flex flex-1 gap-2 text-left"
                    >
                      <div className="relative h-12 w-20 shrink-0 overflow-hidden border-2 border-black bg-[var(--brand)]/15 text-[var(--brand-text)] dark:border-zinc-100">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={v.thumbnail || thumbnailUrl(v.videoId)}
                          alt=""
                          className="h-full w-full object-cover"
                          loading="lazy"
                          draggable={false}
                        />
                        {v.durationSeconds > 0 && (
                          <span className="absolute bottom-0 right-0 bg-black px-1 font-mono text-[9px] font-bold text-white">
                            {formatDuration(v.durationSeconds)}
                          </span>
                        )}
                      </div>
                      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <p
                          className={`line-clamp-2 text-xs leading-tight font-bold ${
                            v.completed ? "text-black/40 line-through" : ""
                          }`}
                        >
                          {v.title}
                        </p>
                        <div className="flex flex-wrap items-center gap-1">
                          {v.author && (
                            <span className="truncate font-mono text-[10px] uppercase opacity-60">
                              {v.author}
                            </span>
                          )}
                          {showCategoryChip && (
                            <span
                              className="border border-black px-1 font-mono text-[8.5px] font-bold uppercase text-black"
                              style={{ backgroundColor: normalizeCategoryColor(category?.color) }}
                            >
                              {category?.name}
                            </span>
                          )}
                          {bookmarkCount > 0 && (
                            <span
                              className="inline-flex items-center gap-0.5 border border-black bg-[var(--accent)] px-1 font-mono text-[8.5px] font-black uppercase text-[var(--accent-ink)] dark:border-zinc-100"
                              title={`${bookmarkCount} bookmark${bookmarkCount === 1 ? "" : "s"}`}
                            >
                              <BookmarkIcon className="h-2 w-2 text-[var(--accent-ink)]" />
                              <span>{bookmarkCount}</span>
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 flex items-center gap-1.5">
                          <div className="h-1.5 flex-1 border border-black bg-white dark:border-zinc-100 dark:bg-zinc-800">
                            <div
                              className="h-full bg-[var(--brand)] transition-[width] duration-500"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="shrink-0 font-mono text-[9px] font-bold tabular-nums">
                            {Math.round(pct)}%
                          </span>
                        </div>
                      </div>
                    </button>
                    <div className="flex flex-col items-center gap-0.5">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onReset(v.id);
                        }}
                        disabled={v.watchedSeconds === 0 && !v.completed}
                        aria-label="Reset progress"
                        title="Reset progress"
                        className="grid h-6 w-6 place-items-center rounded-full border-2 border-black bg-white text-black transition-all hover:bg-[var(--brand)] hover:text-[var(--brand-ink)] active:translate-x-px active:translate-y-px disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-white dark:border-zinc-100 dark:bg-zinc-950 dark:text-zinc-100 dark:hover:bg-[var(--brand)] dark:hover:text-[var(--brand-ink)] dark:disabled:hover:bg-zinc-950 dark:disabled:hover:text-zinc-100"
                      >
                        <RotateCcw className="h-3 w-3" strokeWidth={3} />
                      </button>
                      <div className="flex flex-col items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
                        <a
                          href={canonicalUrl(v.videoId)}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Watch on YouTube"
                          className="border-2 border-black p-0.5 hover:bg-[var(--brand)] hover:text-[var(--brand-ink)] dark:border-zinc-100"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <ExternalLink className="h-3 w-3" />
                        </a>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onRemove(v.id);
                          }}
                          aria-label="Remove video"
                          title="Remove"
                          className="border-2 border-black p-0.5 hover:bg-[var(--danger)] hover:text-white dark:border-zinc-100"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </ScrollArea>
    </div>
  );
}
