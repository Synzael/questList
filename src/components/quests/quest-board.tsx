import {
  Archive,
  CheckCircle2,
  Flame,
  Repeat2,
  ScrollText,
} from "lucide-react";
import type { ComponentType, SVGProps } from "react";

import { archiveQuest, completeQuest } from "@/app/quests/actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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

export function QuestBoard({ quests }: { quests: QuestBoardQuest[] }) {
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
                  <QuestRow key={quest.id} quest={quest} />
                ))
              )}
            </CardContent>
          </Card>
        );
      })}
    </section>
  );
}

function QuestRow({ quest }: { quest: QuestBoardQuest }) {
  const rewards = getQuestRewards(quest.difficulty);
  const dueLabel = quest.dueDate
    ? new Intl.DateTimeFormat("en", {
        month: "short",
        day: "numeric",
      }).format(quest.dueDate)
    : null;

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
        {dueLabel ? (
          <span className="rounded-md border px-2 py-1">Due {dueLabel}</span>
        ) : null}
      </div>

      <div className="mt-4 flex gap-2">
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
    </article>
  );
}
