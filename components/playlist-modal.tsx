"use client";

import { FolderPlus, Loader2, PlaySquare, X } from "lucide-react";
import { normalizeCategoryColor } from "@/lib/colors";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  formatDuration,
  playlistFolderName,
  type PlaylistData,
} from "@/lib/youtube";
import { CATEGORY_COLORS, type Category } from "@/lib/types";

const HATCH =
  "repeating-linear-gradient(-45deg,transparent 0px,transparent 5px,rgba(0,0,0,0.09) 5px,rgba(0,0,0,0.09) 6px)";

type Props = {
  open: boolean;
  loading: boolean;
  error: string | null;
  playlist: PlaylistData | null;
  categories: Category[];
  /** The URL also pointed at one video, so "just this one" is on offer. */
  hasSingleVideo: boolean;
  onAddToNewFolder: () => void;
  onAddToCategory: (categoryId: string) => void;
  onAddSingleVideo: () => void;
  onClose: () => void;
};

export function PlaylistModal({
  open,
  loading,
  error,
  playlist,
  categories,
  hasSingleVideo,
  onAddToNewFolder,
  onAddToCategory,
  onAddSingleVideo,
  onClose,
}: Props) {
  const totalSeconds =
    playlist?.videos.reduce((acc, v) => acc + v.durationSeconds, 0) ?? 0;

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent
        showCloseButton={false}
        className="flex max-h-[85dvh] flex-col overflow-hidden border-2 border-black bg-white p-0 sm:max-w-lg brutal-shadow dark:border-zinc-100 dark:bg-zinc-900"
      >
        <DialogHeader className="shrink-0 border-b-2 border-black bg-[var(--brand)] px-4 py-2 text-[var(--brand-ink)] dark:border-zinc-100">
          <DialogTitle className="text-base font-black uppercase tracking-tight">
            Playlist detected
          </DialogTitle>
          <DialogDescription className="text-[11px] font-bold uppercase opacity-80">
            Where should these videos go?
          </DialogDescription>
        </DialogHeader>

        <div className="min-h-0 flex-1 overflow-y-auto p-3">
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-12 text-sm font-bold uppercase">
              <Loader2 className="h-4 w-4 animate-spin" />
              Reading playlist…
            </div>
          ) : error || !playlist ? (
            <div className="flex flex-col items-center gap-3 py-8">
              <p className="text-center text-sm font-bold uppercase">
                {error ?? "Couldn't read that playlist"}
              </p>
              {hasSingleVideo && (
                <button
                  type="button"
                  onClick={onAddSingleVideo}
                  className="border-2 border-black bg-white px-3 py-1.5 text-xs font-black uppercase tracking-tight brutal-shadow-sm hover:bg-[var(--paper)] dark:border-zinc-100 dark:bg-zinc-950 dark:hover:text-black"
                >
                  Add just the video instead
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="mb-3 border-2 border-black bg-stone-50 p-2 brutal-shadow-sm dark:border-zinc-100 dark:bg-zinc-800">
                <p className="line-clamp-2 text-sm font-bold leading-snug">
                  {playlist.title}
                </p>
                <p className="mt-0.5 font-mono text-[10px] uppercase opacity-70">
                  {playlist.author ? `${playlist.author} · ` : ""}
                  {playlist.videos.length} video
                  {playlist.videos.length === 1 ? "" : "s"}
                  {totalSeconds > 0 ? ` · ${formatDuration(totalSeconds)}` : ""}
                </p>
                {playlist.videos.length >= 100 && (
                  <p className="mt-1 font-mono text-[10px] uppercase text-[var(--danger)]">
                    Only the first 100 videos can be read
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={onAddToNewFolder}
                className="flex w-full items-center justify-center gap-2 border-2 border-black bg-[var(--accent)] px-3 py-2.5 text-xs font-black uppercase tracking-tight text-[var(--accent-ink)] brutal-shadow-sm hover:brightness-105 active:translate-x-px active:translate-y-px active:shadow-none dark:border-zinc-100"
              >
                <FolderPlus className="h-4 w-4" strokeWidth={3} />
                <span className="truncate">
                  New folder &ldquo;{playlistFolderName(playlist.title)}&rdquo;
                </span>
              </button>

              <p className="mt-3 mb-1.5 text-[11px] font-black uppercase tracking-tight opacity-60">
                Or add all to an existing folder
              </p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {categories.map((c) => {
                  const color = normalizeCategoryColor(c.color ?? CATEGORY_COLORS[0]);
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => onAddToCategory(c.id)}
                      className="flex h-14 items-center justify-center border-2 border-black px-2 text-sm font-black uppercase tracking-tight transition-all hover:-translate-x-0.5 hover:-translate-y-0.5 dark:border-zinc-100 dark:text-black"
                      style={{
                        backgroundColor: color,
                        backgroundImage: HATCH,
                        boxShadow: "3px 3px 0 0 #000",
                      }}
                    >
                      <span className="truncate">{c.name}</span>
                    </button>
                  );
                })}
              </div>

              {hasSingleVideo && (
                <button
                  type="button"
                  onClick={onAddSingleVideo}
                  className="mt-3 flex w-full items-center justify-center gap-1.5 border-2 border-black bg-white py-1.5 text-xs font-bold uppercase hover:bg-[var(--paper)] dark:border-zinc-100 dark:bg-zinc-950 dark:hover:text-black"
                >
                  <PlaySquare className="h-3.5 w-3.5" />
                  Just this one video
                </button>
              )}

              <button
                type="button"
                onClick={onClose}
                className="mt-2 flex w-full items-center justify-center gap-1 border-2 border-black bg-stone-100 py-1.5 text-xs font-bold uppercase hover:bg-stone-200 dark:border-zinc-100 dark:bg-zinc-800 dark:hover:bg-zinc-700"
              >
                <X className="h-3 w-3" />
                Cancel
              </button>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
