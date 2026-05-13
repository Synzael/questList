"use client";

import { Plus, Trash2, X } from "lucide-react";
import { useEffect, useRef, useState, useTransition } from "react";

import {
  addChecklistItemAction,
  createQuestAction,
  createTagAction,
  deleteChecklistItemAction,
  toggleChecklistItemAction,
  updateQuestAction,
  type QuestWithRelations,
} from "@/app/quests/actions";
import { Button } from "@/components/ui/button";
import type { ChecklistItem, Skill, Tag } from "@/db/schema";
import type { QuestType } from "@/lib/validations/quest";

interface TaskEditorProps {
  open: boolean;
  onClose: () => void;
  quest: QuestWithRelations | null;
  defaultType?: QuestType;
  skills: Skill[];
  allTags: Tag[];
}

const TAG_COLORS = [
  "#ef4444", "#f97316", "#eab308", "#22c55e",
  "#14b8a6", "#3b82f6", "#8b5cf6", "#ec4899",
  "#94a3b8",
];

export function TaskEditor({
  open,
  onClose,
  quest,
  defaultType = "daily",
  skills,
  allTags,
}: TaskEditorProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const isEdit = quest !== null;

  // Form state
  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [type, setType] = useState<QuestType>(defaultType);
  const [difficulty, setDifficulty] = useState<"trivial" | "easy" | "medium" | "hard">("easy");
  const [dueDate, setDueDate] = useState("");
  const [skillId, setSkillId] = useState("");
  const [hasPositive, setHasPositive] = useState(true);
  const [hasNegative, setHasNegative] = useState(false);
  const [scheduleType, setScheduleType] = useState<"daily" | "weekly" | "every_n_days">("daily");
  const [daysOfWeek, setDaysOfWeek] = useState<number[]>([1]);
  const [everyN, setEveryN] = useState(2);
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>([]);

  // Tag creation
  const [newTagName, setNewTagName] = useState("");
  const [newTagColor, setNewTagColor] = useState(TAG_COLORS[5]!);
  const [tagsExpanded, setTagsExpanded] = useState(false);

  // Checklist (edit mode only)
  const [localChecklistItems, setLocalChecklistItems] = useState<ChecklistItem[]>([]);
  const [newItemTitle, setNewItemTitle] = useState("");

  // Sync dialog open/close state
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) {
      dialog.showModal();
    } else {
      dialog.close();
    }
  }, [open]);

  // Populate form when quest changes
  useEffect(() => {
    if (quest) {
      setTitle(quest.title);
      setNotes(quest.notes ?? "");
      setType(quest.type as QuestType);
      setDifficulty(quest.difficulty);
      setDueDate(quest.dueDate ? quest.dueDate.toISOString().slice(0, 10) : "");
      setSkillId(quest.skill?.id ?? "");
      setHasPositive(quest.hasPositive);
      setHasNegative(quest.hasNegative);
      setScheduleType(
        (quest.scheduleType as "daily" | "weekly" | "every_n_days") ?? "daily",
      );
      setDaysOfWeek(quest.scheduleConfig?.daysOfWeek ?? [1]);
      setEveryN(quest.scheduleConfig?.everyN ?? 2);
      setSelectedTagIds(quest.tags.map((t) => t.id));
      setLocalChecklistItems(quest.checklistItems);
    } else {
      setTitle("");
      setNotes("");
      setType(defaultType);
      setDifficulty("easy");
      setDueDate("");
      setSkillId("");
      setHasPositive(true);
      setHasNegative(false);
      setScheduleType("daily");
      setDaysOfWeek([1]);
      setEveryN(2);
      setSelectedTagIds([]);
      setLocalChecklistItems([]);
    }
    setError(null);
    setNewTagName("");
  }, [quest, defaultType, open]);

  const handleClose = () => {
    dialogRef.current?.close();
    onClose();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setError(null);

    const scheduleConfig =
      scheduleType === "weekly"
        ? { daysOfWeek }
        : scheduleType === "every_n_days"
          ? { everyN }
          : null;

    const parsedDueDate = dueDate ? new Date(`${dueDate}T12:00:00.000Z`) : null;

    const input = {
      title: title.trim(),
      notes: notes.trim() || undefined,
      type,
      difficulty,
      dueDate: parsedDueDate,
      skillId: skillId || undefined,
      hasPositive,
      hasNegative,
      scheduleType,
      scheduleConfig,
      tagIds: selectedTagIds,
    };

    startTransition(async () => {
      const result = isEdit
        ? await updateQuestAction({ ...input, questId: quest.id })
        : await createQuestAction(input);

      if (result.ok) {
        handleClose();
      } else {
        setError(result.error);
      }
    });
  };

  const handleCreateTag = () => {
    if (!newTagName.trim()) return;
    startTransition(async () => {
      const result = await createTagAction(newTagName.trim(), newTagColor);
      if (result.ok && result.data) {
        setSelectedTagIds((prev) => [...prev, result.data!.id]);
        setNewTagName("");
      }
    });
  };

  const handleToggleTag = (tagId: string) => {
    setSelectedTagIds((prev) =>
      prev.includes(tagId) ? prev.filter((id) => id !== tagId) : [...prev, tagId],
    );
  };

  const handleAddChecklistItem = () => {
    if (!newItemTitle.trim() || !quest) return;
    startTransition(async () => {
      const result = await addChecklistItemAction(quest.id, newItemTitle.trim());
      if (result.ok && result.data) {
        setLocalChecklistItems((prev) => [...prev, result.data!]);
        setNewItemTitle("");
      }
    });
  };

  const handleToggleChecklistItem = (itemId: string) => {
    if (!quest) return;
    setLocalChecklistItems((prev) =>
      prev.map((item) =>
        item.id === itemId ? { ...item, completed: !item.completed } : item,
      ),
    );
    startTransition(async () => {
      await toggleChecklistItemAction(itemId);
    });
  };

  const handleDeleteChecklistItem = (itemId: string) => {
    if (!quest) return;
    setLocalChecklistItems((prev) => prev.filter((item) => item.id !== itemId));
    startTransition(async () => {
      await deleteChecklistItemAction(itemId);
    });
  };

  const toggleDayOfWeek = (day: number) => {
    setDaysOfWeek((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day],
    );
  };

  const inputClass =
    "h-9 w-full rounded-md border bg-background px-3 text-sm outline-none ring-offset-background focus-visible:ring-2 focus-visible:ring-ring";
  const selectClass =
    "h-9 w-full rounded-md border bg-background px-2 text-sm outline-none ring-offset-background focus-visible:ring-2 focus-visible:ring-ring";
  const labelClass = "mb-1.5 block text-xs font-medium";

  const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  return (
    <dialog
      ref={dialogRef}
      className="m-auto max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-lg border bg-card p-0 shadow-xl backdrop:bg-black/50"
      onClose={onClose}
      aria-label={isEdit ? `Edit ${quest?.title}` : "New task"}
    >
      <form onSubmit={handleSubmit}>
        {/* Header */}
        <div className="flex items-center justify-between border-b px-5 py-4">
          <h2 className="text-base font-semibold">{isEdit ? "Edit task" : "New task"}</h2>
          <button
            type="button"
            onClick={handleClose}
            className="rounded p-1 text-muted-foreground hover:bg-muted"
            aria-label="Close"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          {error ? (
            <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          ) : null}

          {/* Title */}
          <div>
            <label className={labelClass} htmlFor="editor-title">Title</label>
            <input
              id="editor-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              maxLength={120}
              placeholder="What do you want to do?"
              className={inputClass}
              autoFocus
            />
          </div>

          {/* Notes */}
          <div>
            <label className={labelClass} htmlFor="editor-notes">Notes</label>
            <textarea
              id="editor-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              maxLength={500}
              rows={2}
              placeholder="Optional details"
              className="w-full resize-none rounded-md border bg-background px-3 py-2 text-sm outline-none ring-offset-background focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          {/* Type + Difficulty */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass} htmlFor="editor-type">Type</label>
              <select
                id="editor-type"
                value={type}
                onChange={(e) => setType(e.target.value as QuestType)}
                className={selectClass}
              >
                <option value="habit">Habit</option>
                <option value="daily">Daily</option>
                <option value="todo">To-Do</option>
              </select>
            </div>
            <div>
              <label className={labelClass} htmlFor="editor-difficulty">Difficulty</label>
              <select
                id="editor-difficulty"
                value={difficulty}
                onChange={(e) =>
                  setDifficulty(e.target.value as "trivial" | "easy" | "medium" | "hard")
                }
                className={selectClass}
              >
                <option value="trivial">Trivial</option>
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </div>
          </div>

          {/* Type-specific fields */}
          {type === "habit" ? (
            <div className="rounded-md border p-3">
              <p className={`${labelClass} mb-2`}>Habit direction</p>
              <div className="flex gap-4">
                <label className="flex cursor-pointer items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={hasPositive}
                    onChange={(e) => setHasPositive(e.target.checked)}
                    className="accent-emerald-600"
                  />
                  Positive (+)
                </label>
                <label className="flex cursor-pointer items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={hasNegative}
                    onChange={(e) => setHasNegative(e.target.checked)}
                    className="accent-red-500"
                  />
                  Negative (−)
                </label>
              </div>
            </div>
          ) : null}

          {type === "daily" ? (
            <div className="rounded-md border p-3">
              <div className="mb-2">
                <label className={labelClass} htmlFor="editor-schedule">Schedule</label>
                <select
                  id="editor-schedule"
                  value={scheduleType}
                  onChange={(e) =>
                    setScheduleType(e.target.value as "daily" | "weekly" | "every_n_days")
                  }
                  className={selectClass}
                >
                  <option value="daily">Every day</option>
                  <option value="weekly">Specific days of week</option>
                  <option value="every_n_days">Every N days</option>
                </select>
              </div>

              {scheduleType === "weekly" ? (
                <div className="mt-2 flex gap-1.5">
                  {DAY_LABELS.map((label, day) => (
                    <button
                      key={day}
                      type="button"
                      onClick={() => toggleDayOfWeek(day)}
                      className={`flex-1 rounded py-1 text-xs font-medium transition-colors ${
                        daysOfWeek.includes(day)
                          ? "bg-primary text-primary-foreground"
                          : "border bg-background text-muted-foreground hover:bg-muted"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              ) : null}

              {scheduleType === "every_n_days" ? (
                <div className="mt-2 flex items-center gap-2 text-sm">
                  <span>Every</span>
                  <input
                    type="number"
                    min={1}
                    max={365}
                    value={everyN}
                    onChange={(e) => setEveryN(Number(e.target.value))}
                    className="h-8 w-20 rounded-md border bg-background px-2 text-center text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  />
                  <span>days</span>
                </div>
              ) : null}
            </div>
          ) : null}

          {type === "todo" ? (
            <div>
              <label className={labelClass} htmlFor="editor-dueDate">Due date</label>
              <input
                id="editor-dueDate"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className={inputClass}
              />
            </div>
          ) : null}

          {/* XP Route */}
          <div>
            <label className={labelClass} htmlFor="editor-skill">Route XP to skill</label>
            <select
              id="editor-skill"
              value={skillId}
              onChange={(e) => setSkillId(e.target.value)}
              className={selectClass}
            >
              <option value="">Character only</option>
              {skills.map((skill) => (
                <option key={skill.id} value={skill.id}>
                  {skill.name}
                </option>
              ))}
            </select>
          </div>

          {/* Tags */}
          <div>
            <div className="flex items-center justify-between">
              <span className={labelClass}>Tags</span>
              <button
                type="button"
                onClick={() => setTagsExpanded((p) => !p)}
                className="text-xs text-muted-foreground hover:text-foreground"
              >
                {tagsExpanded ? "Hide" : "Manage tags"}
              </button>
            </div>

            {/* Tag pills */}
            <div className="flex flex-wrap gap-1.5">
              {allTags.map((tag) => (
                <button
                  key={tag.id}
                  type="button"
                  onClick={() => handleToggleTag(tag.id)}
                  className={`rounded-full px-2.5 py-0.5 text-xs font-medium transition-opacity ${
                    selectedTagIds.includes(tag.id) ? "opacity-100" : "opacity-40"
                  }`}
                  style={{ backgroundColor: tag.color, color: "white" }}
                  aria-pressed={selectedTagIds.includes(tag.id)}
                >
                  {tag.name}
                </button>
              ))}
            </div>

            {/* Create tag */}
            {tagsExpanded ? (
              <div className="mt-2 flex gap-2">
                <div className="flex gap-1">
                  {TAG_COLORS.map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setNewTagColor(color)}
                      className="size-5 rounded-full transition-transform hover:scale-110"
                      style={{
                        backgroundColor: color,
                        outline: newTagColor === color ? "2px solid currentColor" : "none",
                        outlineOffset: "2px",
                      }}
                      aria-label={`Color ${color}`}
                    />
                  ))}
                </div>
                <input
                  value={newTagName}
                  onChange={(e) => setNewTagName(e.target.value)}
                  placeholder="New tag name"
                  maxLength={32}
                  className="h-8 flex-1 rounded-md border bg-background px-2 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleCreateTag();
                    }
                  }}
                />
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={handleCreateTag}
                  disabled={!newTagName.trim() || isPending}
                  className="h-8"
                >
                  Add
                </Button>
              </div>
            ) : null}
          </div>

          {/* Checklist (edit mode only) */}
          {isEdit ? (
            <div>
              <p className={labelClass}>Checklist</p>
              {localChecklistItems.length > 0 ? (
                <ul className="mb-2 space-y-1">
                  {localChecklistItems.map((item) => (
                    <li key={item.id} className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={item.completed}
                        onChange={() => handleToggleChecklistItem(item.id)}
                        className="accent-primary"
                        id={`checklist-${item.id}`}
                      />
                      <label
                        htmlFor={`checklist-${item.id}`}
                        className={`flex-1 text-sm ${item.completed ? "text-muted-foreground line-through" : ""}`}
                      >
                        {item.title}
                      </label>
                      <button
                        type="button"
                        onClick={() => handleDeleteChecklistItem(item.id)}
                        className="text-muted-foreground hover:text-destructive"
                        aria-label={`Delete ${item.title}`}
                      >
                        <Trash2 className="size-3.5" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}
              <div className="flex gap-2">
                <input
                  value={newItemTitle}
                  onChange={(e) => setNewItemTitle(e.target.value)}
                  placeholder="Add checklist item"
                  maxLength={200}
                  className="h-8 flex-1 rounded-md border bg-background px-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddChecklistItem();
                    }
                  }}
                />
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={handleAddChecklistItem}
                  disabled={!newItemTitle.trim() || isPending}
                  className="h-8"
                >
                  <Plus className="size-3.5" aria-hidden="true" />
                </Button>
              </div>
            </div>
          ) : null}
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-2 border-t px-5 py-4">
          <Button type="button" variant="ghost" onClick={handleClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={isPending || !title.trim()}>
            {isPending ? "Saving…" : isEdit ? "Save changes" : "Add task"}
          </Button>
        </div>
      </form>
    </dialog>
  );
}
