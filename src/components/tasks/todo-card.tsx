"use client";

import { Trash2 } from "lucide-react";
import { useTransition } from "react";

import {
  archiveQuestAction,
  completeQuestAction,
  type QuestWithRelations,
} from "@/app/quests/actions";
import type { Skill } from "@/db/schema";
import { getQuestRewards } from "@/lib/gamification";
import { TagBadge } from "./tag-badge";

interface TodoCardProps {
  quest: QuestWithRelations;
  skills: Skill[];
  onEdit: () => void;
}

function formatDueDate(date: Date): { label: string; urgency: "overdue" | "today" | "future" } {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfDue = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const diffDays = Math.round(
    (startOfDue.getTime() - startOfToday.getTime()) / (1000 * 60 * 60 * 24),
  );

  if (diffDays < 0) return { label: "Overdue", urgency: "overdue" };
  if (diffDays === 0) return { label: "Due today", urgency: "today" };
  return {
    label: new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(date),
    urgency: "future",
  };
}

const urgencyClasses = {
  overdue: "border-red-200 bg-red-50 text-red-700 dark:border-red-900/40 dark:bg-red-950/10 dark:text-red-400",
  today: "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/40 dark:bg-amber-950/10 dark:text-amber-400",
  future: "border text-muted-foreground",
};

export function TodoCard({ quest, onEdit }: TodoCardProps) {
  const [isPending, startTransition] = useTransition();
  const rewards = getQuestRewards(quest.difficulty);

  const handleComplete = () => {
    startTransition(async () => {
      await completeQuestAction(quest.id);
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
      <div className="flex items-start gap-3">
        <button
          onClick={handleComplete}
          disabled={isPending}
          className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded border-2 border-muted-foreground/40 transition-colors hover:border-primary"
          aria-label={`Complete ${quest.title}`}
        />

        <div className="min-w-0 flex-1">
          <h3 className="break-words font-semibold">{quest.title}</h3>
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
        {quest.dueDate ? (() => {
          const { label, urgency } = formatDueDate(quest.dueDate);
          return (
            <span className={`rounded px-1.5 py-0.5 font-medium ${urgencyClasses[urgency]}`}>
              {label}
            </span>
          );
        })() : null}
        {quest.skill ? (
          <span className="rounded border px-1.5 py-0.5">{quest.skill.name}</span>
        ) : null}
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
