import {
  Archive,
  CheckCircle2,
  RotateCcw,
  Flame,
  Pencil,
  Repeat2,
  ScrollText,
} from "lucide-react";
import type { ComponentType, SVGProps } from "react";

import {
  archiveQuest,
  completeQuest,
  undoQuestCompletion,
  updateQuest,
} from "@/app/quests/actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Skill } from "@/db/schema";
import { getQuestRewards } from "@/lib/gamification";
import type { QuestType } from "@/lib/validations/quest";
import type { QuestBoardQuest } from "@/app/quests/actions";

const columns: Array<{
  type: QuestType;
  title: string;
  empty: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
}> = [
  {
    type: "habit",
    title: "Habits",
    empty: "No Habits yet.",
    icon: Repeat2,
  },
  {
    type: "daily",
    title: "Dailies",
    empty: "No Dailies yet.",
    icon: Flame,
  },
  {
    type: "todo",
    title: "To-Dos",
    empty: "No To-Dos yet.",
    icon: ScrollText,
  },
];

export function QuestBoard({
  quests,
  skills,
}: {
  quests: QuestBoardQuest[];
  skills: Skill[];
}) {
  return (
    <section className="grid gap-4 lg:grid-cols-3" aria-label="Quest board">
      {columns.map((column) => {
        const Icon = column.icon;
        const columnQuests = quests.filter(
          (quest) => quest.type === column.type,
        );

        return (
          <Card key={column.type}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Icon className="size-5 text-primary" aria-hidden="true" />
                {column.title}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {columnQuests.length === 0 ? (
                <p className="rounded-md border bg-background px-4 py-6 text-sm text-muted-foreground">
                  {column.empty}
                </p>
              ) : (
                columnQuests.map((quest) => (
                  <QuestRow key={quest.id} quest={quest} skills={skills} />
                ))
              )}
            </CardContent>
          </Card>
        );
      })}
    </section>
  );
}

function QuestRow({
  quest,
  skills,
}: {
  quest: QuestBoardQuest;
  skills: Skill[];
}) {
  const rewards = getQuestRewards(quest.difficulty);
  const dueLabel = quest.dueDate
    ? new Intl.DateTimeFormat("en", {
        month: "short",
        day: "numeric",
      }).format(quest.dueDate)
    : null;
  const lastCompletedLabel = quest.lastCompletedAt
    ? new Intl.DateTimeFormat("en", {
        month: "short",
        day: "numeric",
      }).format(quest.lastCompletedAt)
    : null;
  const dueInputValue = quest.dueDate
    ? quest.dueDate.toISOString().slice(0, 10)
    : "";

  return (
    <article className="rounded-md border bg-background p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="break-words font-semibold">{quest.title}</h3>
          {quest.notes ? (
            <p className="mt-1 break-words text-sm text-muted-foreground">
              {quest.notes}
            </p>
          ) : null}
        </div>
        {quest.completedToday ? (
          <span className="shrink-0 rounded-md bg-accent px-2 py-1 text-xs font-medium text-accent-foreground">
            Done
          </span>
        ) : null}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs font-medium text-muted-foreground">
        <span className="rounded-md border px-2 py-1 capitalize">
          {quest.difficulty}
        </span>
        <span className="rounded-md border px-2 py-1">+{rewards.xp} XP</span>
        <span className="rounded-md border px-2 py-1">
          +{rewards.gold} gold
        </span>
        {quest.streak > 0 ? (
          <span className="rounded-md border px-2 py-1">
            {quest.streak} streak
          </span>
        ) : null}
        {quest.skill ? (
          <span className="rounded-md border px-2 py-1">
            {quest.skill.name}
          </span>
        ) : null}
        {lastCompletedLabel ? (
          <span className="rounded-md border px-2 py-1">
            Last {lastCompletedLabel}
          </span>
        ) : null}
        {dueLabel ? (
          <span className="rounded-md border px-2 py-1">Due {dueLabel}</span>
        ) : null}
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <form action={completeQuest}>
          <input type="hidden" name="questId" value={quest.id} />
          <Button
            type="submit"
            size="sm"
            disabled={quest.completedToday}
            aria-label={`Complete ${quest.title}`}
          >
            <CheckCircle2 className="size-4" aria-hidden="true" />
            Complete
          </Button>
        </form>
        {quest.completedToday ? (
          <form action={undoQuestCompletion}>
            <input type="hidden" name="questId" value={quest.id} />
            <Button
              type="submit"
              size="sm"
              variant="secondary"
              aria-label={`Undo completion for ${quest.title}`}
            >
              <RotateCcw className="size-4" aria-hidden="true" />
              Undo
            </Button>
          </form>
        ) : null}
        <form action={archiveQuest}>
          <input type="hidden" name="questId" value={quest.id} />
          <Button
            type="submit"
            size="sm"
            variant="outline"
            aria-label={`Archive ${quest.title}`}
          >
            <Archive className="size-4" aria-hidden="true" />
          </Button>
        </form>
      </div>

      <details className="mt-4 rounded-md border bg-card">
        <summary className="flex cursor-pointer items-center gap-2 px-3 py-2 text-sm font-medium">
          <Pencil className="size-4 text-primary" aria-hidden="true" />
          Edit
        </summary>
        <form action={updateQuest} className="grid gap-3 border-t p-3">
          <input type="hidden" name="questId" value={quest.id} />
          <div className="grid gap-1.5">
            <label
              htmlFor={`title-${quest.id}`}
              className="text-xs font-medium"
            >
              Title
            </label>
            <input
              id={`title-${quest.id}`}
              name="title"
              required
              maxLength={120}
              defaultValue={quest.title}
              className="h-9 rounded-md border bg-background px-3 text-sm outline-none ring-offset-background focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>
          <div className="grid gap-1.5">
            <label
              htmlFor={`notes-${quest.id}`}
              className="text-xs font-medium"
            >
              Notes
            </label>
            <textarea
              id={`notes-${quest.id}`}
              name="notes"
              rows={2}
              maxLength={500}
              defaultValue={quest.notes ?? ""}
              className="resize-none rounded-md border bg-background px-3 py-2 text-sm outline-none ring-offset-background focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="grid gap-1.5">
              <label
                htmlFor={`type-${quest.id}`}
                className="text-xs font-medium"
              >
                Type
              </label>
              <select
                id={`type-${quest.id}`}
                name="type"
                defaultValue={quest.type}
                className="h-9 rounded-md border bg-background px-2 text-sm outline-none ring-offset-background focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="habit">Habit</option>
                <option value="daily">Daily</option>
                <option value="todo">To-Do</option>
              </select>
            </div>
            <div className="grid gap-1.5">
              <label
                htmlFor={`difficulty-${quest.id}`}
                className="text-xs font-medium"
              >
                Difficulty
              </label>
              <select
                id={`difficulty-${quest.id}`}
                name="difficulty"
                defaultValue={quest.difficulty}
                className="h-9 rounded-md border bg-background px-2 text-sm outline-none ring-offset-background focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="trivial">Trivial</option>
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </div>
            <div className="grid gap-1.5">
              <label
                htmlFor={`dueDate-${quest.id}`}
                className="text-xs font-medium"
              >
                Due
              </label>
              <input
                id={`dueDate-${quest.id}`}
                name="dueDate"
                type="date"
                defaultValue={dueInputValue}
                className="h-9 rounded-md border bg-background px-2 text-sm outline-none ring-offset-background focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>
          </div>
          <div className="grid gap-1.5">
            <label
              htmlFor={`skillId-${quest.id}`}
              className="text-xs font-medium"
            >
              Route XP
            </label>
            <select
              id={`skillId-${quest.id}`}
              name="skillId"
              defaultValue={quest.skill?.id ?? ""}
              className="h-9 rounded-md border bg-background px-2 text-sm outline-none ring-offset-background focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="">Character only</option>
              {skills.map((skill) => (
                <option key={skill.id} value={skill.id}>
                  {skill.name}
                </option>
              ))}
            </select>
          </div>
          <Button type="submit" size="sm" className="w-full sm:w-fit">
            Save changes
          </Button>
        </form>
      </details>
    </article>
  );
}
