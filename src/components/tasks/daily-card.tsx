"use client";

import { Flame, RotateCcw, Trash2 } from "lucide-react";
import { useTransition } from "react";

import {
  archiveQuestAction,
  completeQuestAction,
  undoQuestCompletionAction,
  type QuestWithRelations,
} from "@/app/quests/actions";
import { Button } from "@/components/ui/button";
import type { Skill } from "@/db/schema";
import { getQuestRewards } from "@/lib/gamification";
import { TagBadge } from "./tag-badge";

interface DailyCardProps {
  quest: QuestWithRelations;
  skills: Skill[];
  onEdit: () => void;
}

export function DailyCard({ quest, onEdit }: DailyCardProps) {
  const [isPending, startTransition] = useTransition();
  const rewards = getQuestRewards(quest.difficulty);

  const handleComplete = () => {
    if (quest.completedToday) return;
    startTransition(async () => {
      await completeQuestAction(quest.id);
    });
  };

  const handleUndo = () => {
    startTransition(async () => {
      await undoQuestCompletionAction(quest.id);
    });
  };

  const handleArchive = () => {
    startTransition(async () => {
      await archiveQuestAction(quest.id);
    });
  };

  return (
    <article
      className={`rounded-md border bg-background p-4 transition-opacity ${
        quest.completedToday ? "border-emerald-200 bg-emerald-50/30 dark:border-emerald-900/40 dark:bg-emerald-950/10" : ""
      }`}
      style={{ opacity: isPending ? 0.6 : 1 }}
    >
      <div className="flex items-start gap-3">
        <button
          onClick={handleComplete}
          disabled={isPending || quest.completedToday}
          className={`mt-0.5 flex size-5 shrink-0 items-center justify-center rounded border-2 transition-colors ${
            quest.completedToday
              ? "border-emerald-500 bg-emerald-500 text-white"
              : "border-muted-foreground/40 hover:border-emerald-500"
          }`}
          aria-label={quest.completedToday ? `${quest.title} completed` : `Complete ${quest.title}`}
          aria-pressed={quest.completedToday}
        >
          {quest.completedToday ? (
            <svg className="size-3" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
              <path d="M10.28 2.28L3.989 8.575 1.695 6.28A1 1 0 00.28 7.695l3 3a1 1 0 001.414 0l7-7A1 1 0 0010.28 2.28z" />
            </svg>
          ) : null}
        </button>

        <div className="min-w-0 flex-1">
          <h3
            className={`break-words font-semibold ${
              quest.completedToday ? "text-muted-foreground line-through" : ""
            }`}
          >
            {quest.title}
          </h3>
          {quest.notes ? (
            <p className="mt-0.5 break-words text-sm text-muted-foreground">{quest.notes}</p>
          ) : null}
          {quest.tags.length > 0 ? (
            <div className="mt-2 flex flex-wrap gap-1">
              {quest.tags.map((tag) => (
                <TagBadge key={tag.id} tag={tag} />
              ))}
            </div>
          ) : null}
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            onClick={onEdit}
            className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
            aria-label={`Edit ${quest.title}`}
          >
            <svg className="size-3.5" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
              <path d="M11.013 1.427a1.75 1.75 0 0 1 2.474 0l1.086 1.086a1.75 1.75 0 0 1 0 2.474l-8.61 8.61c-.21.21-.47.364-.756.445l-3.251.93a.75.75 0 0 1-.927-.928l.929-3.25c.081-.286.235-.547.445-.758l8.61-8.61Z" />
            </svg>
          </button>
          <button
            onClick={handleArchive}
            disabled={isPending}
            className="rounded p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
            aria-label={`Archive ${quest.title}`}
          >
            <Trash2 className="size-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
        <span className="rounded border px-1.5 py-0.5 capitalize">{quest.difficulty}</span>
        <span className="rounded border px-1.5 py-0.5">+{rewards.xp} XP</span>
        {quest.streak > 0 ? (
          <span className="flex items-center gap-0.5 rounded border border-orange-200 bg-orange-50 px-1.5 py-0.5 font-semibold text-orange-700 dark:border-orange-900/40 dark:bg-orange-950/20 dark:text-orange-400">
            <Flame className="size-3" aria-hidden="true" />
            {quest.streak}
          </span>
        ) : null}
        {quest.longestStreak > quest.streak ? (
          <span className="rounded border px-1.5 py-0.5">
            Best: {quest.longestStreak}
          </span>
        ) : null}
        {quest.skill ? (
          <span className="rounded border px-1.5 py-0.5">{quest.skill.name}</span>
        ) : null}
      </div>

      {quest.completedToday ? (
        <div className="mt-3 flex items-center gap-2">
          <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
            Done for today!
          </span>
          <Button
            size="sm"
            variant="ghost"
            onClick={handleUndo}
            disabled={isPending}
            className="h-7 gap-1.5 text-xs"
          >
            <RotateCcw className="size-3" aria-hidden="true" />
            Undo
          </Button>
        </div>
      ) : null}

      {quest.checklistItems.length > 0 ? (
        <div className="mt-2 text-xs text-muted-foreground">
          {quest.checklistItems.filter((i) => i.completed).length}/{quest.checklistItems.length}{" "}
          checklist items
        </div>
      ) : null}
    </article>
  );
}
