"use client";

import { Flame, Plus, Repeat2, ScrollText } from "lucide-react";
import { useState, useTransition } from "react";

import { seedExampleTaskAction, type QuestWithRelations } from "@/app/quests/actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Skill, Tag } from "@/db/schema";
import type { QuestType } from "@/lib/validations/quest";
import { DailyCard } from "./daily-card";
import { FilterBar } from "./filter-bar";
import { HabitCard } from "./habit-card";
import { TaskEditor } from "./task-editor";
import { TodoCard } from "./todo-card";

interface TaskBoardProps {
  quests: QuestWithRelations[];
  skills: Skill[];
  tags: Tag[];
}

const COLUMNS: Array<{
  type: QuestType;
  title: string;
  icon: typeof Repeat2;
  emptyMessage: string;
  emptyHint: string;
}> = [
  {
    type: "habit",
    title: "Habits",
    icon: Repeat2,
    emptyMessage: "No habits yet",
    emptyHint: "Build one small positive loop.",
  },
  {
    type: "daily",
    title: "Dailies",
    icon: Flame,
    emptyMessage: "No dailies yet",
    emptyHint: "Set a task you want to do every day.",
  },
  {
    type: "todo",
    title: "To-Dos",
    icon: ScrollText,
    emptyMessage: "No to-dos yet",
    emptyHint: "One-off tasks go here.",
  },
];

export function TaskBoard({ quests, skills, tags }: TaskBoardProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>([]);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingQuest, setEditingQuest] = useState<QuestWithRelations | null>(null);
  const [defaultType, setDefaultType] = useState<QuestType>("daily");
  const [isSeedPending, startSeedTransition] = useTransition();

  const handleTagToggle = (tagId: string) => {
    setSelectedTagIds((prev) =>
      prev.includes(tagId) ? prev.filter((id) => id !== tagId) : [...prev, tagId],
    );
  };

  const filteredQuests = quests.filter((quest) => {
    const matchesSearch =
      searchQuery === "" ||
      quest.title.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesTags =
      selectedTagIds.length === 0 ||
      selectedTagIds.every((tagId) => quest.tags.some((t) => t.id === tagId));

    return matchesSearch && matchesTags;
  });

  const openCreate = (type: QuestType) => {
    setEditingQuest(null);
    setDefaultType(type);
    setEditorOpen(true);
  };

  const openEdit = (quest: QuestWithRelations) => {
    setEditingQuest(quest);
    setEditorOpen(true);
  };

  const handleSeedExample = (type: QuestType) => {
    startSeedTransition(async () => {
      await seedExampleTaskAction(type);
    });
  };

  return (
    <>
      {/* Filter bar */}
      {(quests.length > 0 || tags.length > 0) ? (
        <div className="mb-4">
          <FilterBar
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            selectedTagIds={selectedTagIds}
            onTagToggle={handleTagToggle}
            allTags={tags}
          />
        </div>
      ) : null}

      <section className="grid gap-4 lg:grid-cols-3" aria-label="Task board">
        {COLUMNS.map((column) => {
          const Icon = column.icon;
          const columnQuests = filteredQuests.filter((q) => q.type === column.type);
          const totalInColumn = quests.filter((q) => q.type === column.type).length;
          const isFiltered = totalInColumn > columnQuests.length;

          return (
            <Card key={column.type}>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Icon className="size-4 text-primary" aria-hidden="true" />
                    {column.title}
                    {totalInColumn > 0 ? (
                      <span className="rounded-full bg-muted px-1.5 text-xs font-medium text-muted-foreground">
                        {isFiltered ? `${columnQuests.length}/` : ""}{totalInColumn}
                      </span>
                    ) : null}
                  </CardTitle>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => openCreate(column.type)}
                    className="h-7 w-7 p-0"
                    aria-label={`Add ${column.title.slice(0, -1)}`}
                  >
                    <Plus className="size-4" aria-hidden="true" />
                  </Button>
                </div>
              </CardHeader>

              <CardContent className="space-y-3">
                {columnQuests.length === 0 ? (
                  <EmptyState
                    message={column.emptyMessage}
                    hint={column.emptyHint}
                    onAdd={() => openCreate(column.type)}
                    onSeedExample={() => handleSeedExample(column.type)}
                    isFiltered={isFiltered}
                    isSeedPending={isSeedPending}
                  />
                ) : (
                  columnQuests.map((quest) => {
                    const cardProps = {
                      key: quest.id,
                      quest,
                      skills,
                      onEdit: () => openEdit(quest),
                    };

                    if (quest.type === "habit") return <HabitCard {...cardProps} />;
                    if (quest.type === "daily") return <DailyCard {...cardProps} />;
                    return <TodoCard {...cardProps} />;
                  })
                )}
              </CardContent>
            </Card>
          );
        })}
      </section>

      <TaskEditor
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        quest={editingQuest}
        defaultType={defaultType}
        skills={skills}
        allTags={tags}
      />
    </>
  );
}

function EmptyState({
  message,
  hint,
  onAdd,
  onSeedExample,
  isFiltered,
  isSeedPending,
}: {
  message: string;
  hint: string;
  onAdd: () => void;
  onSeedExample: () => void;
  isFiltered: boolean;
  isSeedPending: boolean;
}) {
  if (isFiltered) {
    return (
      <p className="rounded-md border bg-background px-4 py-6 text-center text-sm text-muted-foreground">
        No tasks match your filters.
      </p>
    );
  }

  return (
    <div className="rounded-md border bg-background px-4 py-6 text-center">
      <p className="text-sm font-medium text-muted-foreground">{message}</p>
      <p className="mt-0.5 text-xs text-muted-foreground/70">{hint}</p>
      <div className="mt-3 flex justify-center gap-2">
        <Button size="sm" onClick={onAdd} className="h-7 text-xs">
          <Plus className="mr-1 size-3" aria-hidden="true" />
          Add one
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={onSeedExample}
          disabled={isSeedPending}
          className="h-7 text-xs"
        >
          Try an example
        </Button>
      </div>
    </div>
  );
}
