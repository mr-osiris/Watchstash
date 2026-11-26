"use client";

import { useEffect, useState } from "react";
import { ArrowDownAZ, Search, X } from "lucide-react";
import type { SortOption, WatchStatusFilter } from "@/lib/filters";

type Props = {
  status: WatchStatusFilter;
  onStatusChange: (status: WatchStatusFilter) => void;
  statusCounts: {
    all: number;
    unwatched: number;
    watching: number;
    completed: number;
  };
  sort: SortOption;
  onSortChange: (sort: SortOption) => void;
  search: string;
  onSearchChange: (search: string) => void;
  onClearFilters: () => void;
  isCustomView: boolean;
};

const SORT_LABELS: Record<SortOption, string> = {
  "added-desc": "Recently added",
  "watched-desc": "Last watched",
  "duration-asc": "Duration (shortest)",
  "duration-desc": "Duration (longest)",
};

export function QueueFilters({
  status,
  onStatusChange,
  statusCounts,
  sort,
  onSortChange,
  search,
  onSearchChange,
  onClearFilters,
  isCustomView,
}: Props) {
  // Local state for debounced search input (150ms)
  const [localSearch, setLocalSearch] = useState(search);

  useEffect(() => {
    setLocalSearch(search);
  }, [search]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (localSearch !== search) {
        onSearchChange(localSearch);
      }
    }, 150);
    return () => clearTimeout(timer);
  }, [localSearch, onSearchChange, search]);

  return (
    <div className="flex flex-col gap-1.5 border-b-2 border-black bg-stone-100 p-2 dark:border-zinc-100 dark:bg-zinc-900">
      {/* 1. Search Bar */}
      <div className="relative flex items-center">
        <Search className="pointer-events-none absolute left-2 h-3.5 w-3.5 opacity-50" />
        <input
          type="text"
          value={localSearch}
          onChange={(e) => setLocalSearch(e.target.value)}
          placeholder="Filter by title or channel..."
          aria-label="Filter queue"
          className="h-7 w-full border-2 border-black bg-white pl-7 pr-7 font-mono text-xs text-black placeholder:text-black/40 focus:outline-none dark:border-zinc-100 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-100/40"
        />
        {localSearch && (
          <button
            type="button"
            onClick={() => {
              setLocalSearch("");
              onSearchChange("");
            }}
            aria-label="Clear search"
            className="absolute right-1.5 grid h-4 w-4 place-items-center opacity-60 hover:opacity-100"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* 2. Status Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1">
        {(["all", "unwatched", "watching", "completed"] as const).map((tab) => {
          const active = status === tab;
          const count = statusCounts[tab];
          return (
            <button
              key={tab}
              type="button"
              onClick={() => onStatusChange(tab)}
              className={`flex items-center gap-1 border-2 border-black px-1.5 py-0.5 text-[10px] font-black uppercase tracking-tight transition-colors ${
                active
                  ? "bg-yellow-300 text-black brutal-shadow-sm dark:bg-yellow-400 dark:text-black"
                  : "bg-white text-black/70 hover:bg-stone-200 hover:text-black dark:border-zinc-100 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800"
              }`}
            >
              <span>{tab}</span>
              <span className="font-mono text-[9px] opacity-70">({count})</span>
            </button>
          );
        })}
      </div>

      {/* 3. Sort Select & Clear Filters */}
      <div className="flex items-center justify-between gap-1 text-[11px]">
        <div className="flex items-center gap-1">
          <ArrowDownAZ className="h-3.5 w-3.5 shrink-0 opacity-60" />
          <select
            value={sort}
            onChange={(e) => onSortChange(e.target.value as SortOption)}
            aria-label="Sort queue by"
            className="h-6 border-2 border-black bg-white px-1 font-mono text-[10px] font-bold uppercase text-black focus:outline-none dark:border-zinc-100 dark:bg-zinc-950 dark:text-zinc-100"
          >
            {(["added-desc", "watched-desc", "duration-asc", "duration-desc"] as const).map(
              (opt) => (
                <option key={opt} value={opt}>
                  {SORT_LABELS[opt]}
                </option>
              )
            )}
          </select>
        </div>

        {isCustomView && (
          <button
            type="button"
            onClick={onClearFilters}
            aria-label="Clear all filters and sorting"
            className="border border-black bg-red-100 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-red-700 hover:bg-red-200 dark:border-zinc-100 dark:bg-red-950 dark:text-red-300 dark:hover:bg-red-900"
          >
            Clear filters
          </button>
        )}
      </div>
    </div>
  );
}
