"use client";

import { Minus, Plus, Trash2 } from "lucide-react";
import { useTransition } from "react";

import {
  archiveQuestAction,
  clickHabitAction,
  type QuestWithRelations,
} from "@/app/quests/actions";
import { Button } from "@/components/ui/button";
import type { Skill } from "@/db/schema";
import { getQuestRewards } from "@/lib/gamification";
import { TagBadge } from "./tag-badge";

interface HabitCardProps {
  quest: QuestWithRelations;
  skills: Skill[];
  onEdit: () => void;
}

export function HabitCard({ quest, onEdit }: HabitCardProps) {
  const [isPending, startTransition] = useTransition();
  const rewards = getQuestRewards(quest.difficulty);

  const handleClick = (direction: "up" | "down") => {
    startTransition(async () => {
      await clickHabitAction(quest.id, direction);
    });
  };

  const handleArchive = () => {
    startTransition(async () => {
      await archiveQuestAction(quest.id);
    });
  };

  return (
    <article
      className="rounded-md border bg-background p-4 transition-opacity"
      style={{ opacity: isPending ? 0.6 : 1 }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h3 className="break-words font-semibold">{quest.title}</h3>
          {quest.notes ? (
            <p className="mt-0.5 break-words text-sm text-muted-foreground">
              {quest.notes}
            </p>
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
        {quest.skill ? (
          <span className="rounded border px-1.5 py-0.5">{quest.skill.name}</span>
        ) : null}
      </div>

      <div className="mt-3 flex items-center gap-3">
        {quest.hasPositive ? (
          <div className="flex items-center gap-1.5">
            <Button
              size="sm"
              onClick={() => handleClick("up")}
              disabled={isPending}
              className="h-8 bg-emerald-600 px-3 text-white hover:bg-emerald-700"
              aria-label={`Positive click for ${quest.title} (+${rewards.xp} XP)`}
            >
              <Plus className="size-4" aria-hidden="true" />
            </Button>
            {quest.counterUp > 0 ? (
              <span className="min-w-[1.5rem] text-center text-sm font-semibold tabular-nums text-emerald-700">
                {quest.counterUp}
              </span>
            ) : null}
          </div>
        ) : null}

        {quest.hasNegative ? (
          <div className="flex items-center gap-1.5">
            <Button
              size="sm"
              variant="destructive"
              onClick={() => handleClick("down")}
              disabled={isPending}
              className="h-8 px-3"
              aria-label={`Negative click for ${quest.title}`}
            >
              <Minus className="size-4" aria-hidden="true" />
            </Button>
            {quest.counterDown > 0 ? (
              <span className="min-w-[1.5rem] text-center text-sm font-semibold tabular-nums text-destructive">
                {quest.counterDown}
              </span>
            ) : null}
          </div>
        ) : null}

        <span className="ml-auto text-xs text-muted-foreground">
          +{rewards.xp} XP
        </span>
      </div>

      {quest.checklistItems.length > 0 ? (
        <div className="mt-2 text-xs text-muted-foreground">
          {quest.checklistItems.filter((i) => i.completed).length}/{quest.checklistItems.length}{" "}
          checklist items
        </div>
      ) : null}
    </article>
  );
}
