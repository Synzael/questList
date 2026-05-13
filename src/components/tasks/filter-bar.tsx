"use client";

import { Search, X } from "lucide-react";

import type { Tag } from "@/db/schema";

interface FilterBarProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  selectedTagIds: string[];
  onTagToggle: (tagId: string) => void;
  allTags: Tag[];
}

export function FilterBar({
  searchQuery,
  onSearchChange,
  selectedTagIds,
  onTagToggle,
  allTags,
}: FilterBarProps) {
  const activeCount = selectedTagIds.length + (searchQuery ? 1 : 0);

  return (
    <div className="flex flex-wrap items-center gap-2">
      {/* Search */}
      <div className="relative flex-1 sm:max-w-xs">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search tasks…"
          className="h-8 w-full rounded-md border bg-background pl-8 pr-3 text-sm outline-none ring-offset-background focus-visible:ring-2 focus-visible:ring-ring"
          aria-label="Search tasks"
        />
      </div>

      {/* Tag pills */}
      {allTags.length > 0 ? (
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by tag">
          {allTags.map((tag) => {
            const selected = selectedTagIds.includes(tag.id);
            return (
              <button
                key={tag.id}
                onClick={() => onTagToggle(tag.id)}
                className="rounded-full px-2.5 py-0.5 text-xs font-medium text-white transition-opacity"
                style={{
                  backgroundColor: tag.color,
                  opacity: selected ? 1 : 0.45,
                }}
                aria-pressed={selected}
              >
                {tag.name}
              </button>
            );
          })}
        </div>
      ) : null}

      {/* Clear filters */}
      {activeCount > 0 ? (
        <button
          onClick={() => {
            onSearchChange("");
            selectedTagIds.forEach((id) => onTagToggle(id));
          }}
          className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
          aria-label="Clear all filters"
        >
          <X className="size-3" aria-hidden="true" />
          Clear ({activeCount})
        </button>
      ) : null}
    </div>
  );
}
