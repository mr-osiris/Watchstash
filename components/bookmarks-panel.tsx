"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Bookmark as BookmarkIcon, Check, Pencil, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { useConfirm } from "@/components/confirm-modal";
import {
  activeBookmarkIndex,
  clampBookmarkSeconds,
  formatBookmarkTimestamp,
  hasNearbyBookmark,
  sortBookmarks,
} from "@/lib/bookmarks";
import type { Bookmark } from "@/lib/types";

const YT_PLAYING = 1;

export type BookmarksPanelProps = {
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
  onTriggerAddRef?: React.MutableRefObject<(() => void) | null>;
};

export function BookmarksPanel({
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
  onTriggerAddRef,
}: BookmarksPanelProps) {
  const confirm = useConfirm();
  const sorted = useMemo(() => sortBookmarks(bookmarks), [bookmarks]);

  const [activeIndex, setActiveIndex] = useState(-1);
  const [isAdding, setIsAdding] = useState(false);
  const [capturedSeconds, setCapturedSeconds] = useState<number | null>(null);
  const [newNote, setNewNote] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingNote, setEditingNote] = useState("");

  const addInputRef = useRef<HTMLInputElement>(null);
  const editInputRef = useRef<HTMLInputElement>(null);

  // Keep accessors in refs for polling
  const getCurrentTimeRef = useRef(getCurrentTime);
  const getPlayerStateRef = useRef(getPlayerState);
  getCurrentTimeRef.current = getCurrentTime;
  getPlayerStateRef.current = getPlayerState;

  // Reset drafts on video change
  useEffect(() => {
    setIsAdding(false);
    setCapturedSeconds(null);
    setNewNote("");
    setEditingId(null);
    setEditingNote("");
  }, [videoId]);

  // Polling for active highlight
  useEffect(() => {
    if (sorted.length === 0) {
      setActiveIndex(-1);
      return;
    }
    const id = setInterval(() => {
      const state = getPlayerStateRef.current?.();
      if (state != null && state !== YT_PLAYING) return;
      const t = getCurrentTimeRef.current?.();
      if (typeof t !== "number") return;
      const next = activeBookmarkIndex(sorted, t);
      setActiveIndex((prev) => (prev === next ? prev : next));
    }, 1000);
    return () => clearInterval(id);
  }, [sorted]);

  function startAdd() {
    const time = getCurrentTimeRef.current?.();
    if (time === null || time === undefined || Number.isNaN(time)) {
      toast.warning("Player not ready — start playback first");
      return;
    }
    const seconds = Math.max(0, Math.floor(time));

    // 1-second deduplication check
    if (hasNearbyBookmark(bookmarks, seconds, 1)) {
      toast.warning(`A bookmark already exists near ${formatBookmarkTimestamp(seconds)}`);
      return;
    }

    setCapturedSeconds(seconds);
    setNewNote("");
    setIsAdding(true);
    setTimeout(() => addInputRef.current?.focus(), 50);
  }

  // Expose trigger to parent for keyboard shortcut "B"
  useEffect(() => {
    if (onTriggerAddRef) {
      onTriggerAddRef.current = startAdd;
      return () => {
        onTriggerAddRef.current = null;
      };
    }
  }, [bookmarks, onTriggerAddRef]);

  function handleSaveNew() {
    if (capturedSeconds === null) return;
    const trimmed = newNote.trim();
    // Allow empty note, fallback to timestamp label
    const noteToSave = trimmed || `Bookmark at ${formatBookmarkTimestamp(capturedSeconds)}`;
    onAddBookmark(capturedSeconds, noteToSave);
    setIsAdding(false);
    setCapturedSeconds(null);
    setNewNote("");
    toast.success(`Bookmark added at ${formatBookmarkTimestamp(capturedSeconds)}`);
  }

  function handleCancelNew() {
    setIsAdding(false);
    setCapturedSeconds(null);
    setNewNote("");
  }

  function startEdit(b: Bookmark) {
    setEditingId(b.id);
    setEditingNote(b.note);
    setTimeout(() => editInputRef.current?.focus(), 50);
  }

  function handleSaveEdit(id: string) {
    const trimmed = editingNote.trim();
    const target = bookmarks.find((b) => b.id === id);
    const noteToSave =
      trimmed || (target ? `Bookmark at ${formatBookmarkTimestamp(target.seconds)}` : "Bookmark");
    onEditBookmark(id, noteToSave);
    setEditingId(null);
    setEditingNote("");
    toast.success("Bookmark updated");
  }

  function handleCancelEdit() {
    setEditingId(null);
    setEditingNote("");
  }

  async function handleDelete(b: Bookmark) {
    // Confirm only if note is non-empty
    if (b.note.trim()) {
      const ok = await confirm({
        title: "Delete Bookmark",
        message: `Delete bookmark at ${formatBookmarkTimestamp(b.seconds)}?`,
        description: `Note: "${b.note}"`,
        confirmText: "Delete",
        cancelText: "Cancel",
      });
      if (!ok) return;
    }
    onDeleteBookmark(b.id);
    toast.success("Bookmark removed");
  }

  const isSidebar = variant === "sidebar";

  return (
    <div className="flex flex-col gap-2">
      {/* Top action: Add bookmark button & inline form */}
      {!isAdding ? (
        <button
          type="button"
          onClick={startAdd}
          title="Add Bookmark at current time (B)"
          aria-label="Add Bookmark (B)"
          className="flex items-center justify-center gap-1.5 border-2 border-black bg-[var(--accent)] px-3 py-1.5 text-xs font-black uppercase tracking-tight text-[var(--accent-ink)] brutal-shadow-sm transition-transform hover:brightness-105 active:translate-x-px active:translate-y-px active:shadow-none dark:border-zinc-100 dark:bg-[var(--accent)] dark:text-[var(--accent-ink)]"
        >
          <Plus className="h-3.5 w-3.5" strokeWidth={3} />
          <span>Add Bookmark</span>
          <span className="font-mono text-[10px] opacity-60">(B)</span>
        </button>
      ) : (
        <div className="border-2 border-black bg-white p-2 brutal-shadow-sm dark:border-zinc-100 dark:bg-zinc-900">
          <div className="mb-1 flex items-center justify-between">
            <span className="font-mono text-xs font-black text-[var(--brand-text)]">
              @ {formatBookmarkTimestamp(capturedSeconds ?? 0)}
            </span>
            <span className="font-mono text-[10px] font-bold opacity-60">
              {newNote.length}/140
            </span>
          </div>
          <div className="flex items-center gap-1">
            <input
              ref={addInputRef}
              type="text"
              maxLength={140}
              value={newNote}
              onChange={(e) => setNewNote(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleSaveNew();
                } else if (e.key === "Escape") {
                  e.preventDefault();
                  handleCancelNew();
                }
              }}
              placeholder="Note (optional, press Enter to save)"
              className="h-8 flex-1 border-2 border-black bg-stone-50 px-2 font-mono text-xs text-black placeholder:text-black/40 focus:outline-none dark:border-zinc-100 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-100/40"
            />
            <button
              type="button"
              onClick={handleSaveNew}
              aria-label="Save note"
              title="Save"
              className="grid h-8 w-8 place-items-center border-2 border-black bg-black text-white hover:bg-zinc-800 dark:border-zinc-100 dark:bg-zinc-100 dark:text-black"
            >
              <Check className="h-4 w-4" strokeWidth={3} />
            </button>
            <button
              type="button"
              onClick={handleCancelNew}
              aria-label="Cancel"
              title="Cancel"
              className="grid h-8 w-8 place-items-center border-2 border-black bg-white text-black hover:bg-stone-200 dark:border-zinc-100 dark:bg-zinc-900 dark:text-zinc-100"
            >
              <X className="h-4 w-4" strokeWidth={3} />
            </button>
          </div>
          <p className="mt-1 font-mono text-[9px] uppercase opacity-50">
            Enter saves · Esc cancels
          </p>
        </div>
      )}

      {/* Bookmarks list */}
      {sorted.length === 0 && !isAdding ? (
        <div className="flex flex-col items-center justify-center gap-1 py-6 text-center">
          <BookmarkIcon className="h-6 w-6 opacity-40" strokeWidth={2} />
          <p className="text-xs font-bold uppercase">No bookmarks yet</p>
          <p className="font-mono text-[10px] uppercase opacity-60">
            Press &quot;B&quot; while watching to save a moment
          </p>
        </div>
      ) : (
        <ul
          className={`flex flex-col gap-1.5 ${
            isSidebar ? "" : "max-h-[250px] overflow-y-auto"
          }`}
        >
          {sorted.map((b, i) => {
            const isHighlight = i === activeIndex;
            const isEditing = editingId === b.id;
            const clamped = clampBookmarkSeconds(b.seconds, durationSeconds);

            if (isEditing) {
              return (
                <li
                  key={b.id}
                  className="border-2 border-black bg-white p-2 brutal-shadow-sm dark:border-zinc-100 dark:bg-zinc-900"
                >
                  <div className="mb-1 flex items-center justify-between">
                    <span className="font-mono text-xs font-black text-[var(--brand-text)]">
                      @ {formatBookmarkTimestamp(clamped)}
                    </span>
                    <span className="font-mono text-[10px] font-bold opacity-60">
                      {editingNote.length}/140
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <input
                      ref={editInputRef}
                      type="text"
                      maxLength={140}
                      value={editingNote}
                      onChange={(e) => setEditingNote(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleSaveEdit(b.id);
                        } else if (e.key === "Escape") {
                          e.preventDefault();
                          handleCancelEdit();
                        }
                      }}
                      className="h-7 flex-1 border-2 border-black bg-stone-50 px-2 font-mono text-xs text-black focus:outline-none dark:border-zinc-100 dark:bg-zinc-950 dark:text-zinc-100"
                    />
                    <button
                      type="button"
                      onClick={() => handleSaveEdit(b.id)}
                      aria-label="Save bookmark"
                      className="grid h-7 w-7 place-items-center border-2 border-black bg-black text-white hover:bg-zinc-800 dark:border-zinc-100 dark:bg-zinc-100 dark:text-black"
                    >
                      <Check className="h-3.5 w-3.5" strokeWidth={3} />
                    </button>
                    <button
                      type="button"
                      onClick={handleCancelEdit}
                      aria-label="Cancel edit"
                      className="grid h-7 w-7 place-items-center border-2 border-black bg-white text-black hover:bg-stone-200 dark:border-zinc-100 dark:bg-zinc-900 dark:text-zinc-100"
                    >
                      <X className="h-3.5 w-3.5" strokeWidth={3} />
                    </button>
                  </div>
                </li>
              );
            }

            return (
              <li
                key={b.id}
                className={`group flex items-start justify-between gap-1.5 border-2 border-black p-1.5 transition-colors ${
                  isHighlight
                    ? "bg-[var(--accent)]/25 border-l-4 border-l-[var(--accent)] brutal-shadow-sm text-[var(--ink)] dark:border-zinc-100 dark:text-zinc-100"
                    : "bg-white hover:bg-stone-100 dark:border-zinc-100 dark:bg-zinc-900 dark:hover:bg-zinc-800"
                }`}
              >
                {/* Click timestamp/note to seek */}
                <button
                  type="button"
                  onClick={() => onSeek(clamped)}
                  title={`Jump to ${formatBookmarkTimestamp(clamped)}`}
                  className="flex min-w-0 flex-1 items-start gap-2 text-left"
                >
                  <span
                    className={`shrink-0 border-2 border-black px-1.5 py-0.5 font-mono text-[11px] font-black ${
                      isHighlight
                        ? "bg-[var(--brand)] text-[var(--brand-ink)] dark:border-zinc-100"
                        : "bg-[var(--brand)]/15 text-[var(--brand-text)] dark:border-zinc-100"
                    }`}
                  >
                    {formatBookmarkTimestamp(clamped)}
                  </span>
                  <span className="min-w-0 flex-1 break-words pt-0.5 text-xs font-bold leading-snug">
                    {b.note}
                  </span>
                </button>

                {/* Edit & Delete actions */}
                <div className="flex shrink-0 items-center gap-1 opacity-70 group-hover:opacity-100">
                  <button
                    type="button"
                    onClick={() => startEdit(b)}
                    aria-label="Edit bookmark note"
                    title="Edit"
                    className="grid h-6 w-6 place-items-center border border-black bg-white text-black hover:bg-stone-200 dark:border-zinc-100 dark:bg-zinc-950 dark:text-zinc-100"
                  >
                    <Pencil className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(b)}
                    aria-label="Delete bookmark"
                    title="Delete"
                    className="grid h-6 w-6 place-items-center border border-black bg-white text-[var(--danger)] hover:bg-[var(--danger)] hover:text-white dark:border-zinc-100 dark:bg-zinc-950 dark:hover:bg-[var(--danger)] dark:hover:text-white"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
