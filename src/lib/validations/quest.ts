import { z } from "zod";

import { questDifficultySchema } from "@/lib/gamification";

export const questTypeSchema = z.enum(["habit", "daily", "todo"]);

export const createQuestSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(120),
  notes: z.string().trim().max(500).optional(),
  type: questTypeSchema,
  difficulty: questDifficultySchema,
  dueDate: z
    .string()
    .trim()
    .optional()
    .transform((value) => (value ? new Date(`${value}T12:00:00.000Z`) : null))
    .pipe(z.date().nullable()),
  skillId: z
    .string()
    .uuid()
    .optional()
    .or(z.literal("").transform(() => undefined)),
  hasPositive: z.boolean().default(true),
  hasNegative: z.boolean().default(false),
  scheduleType: z.enum(["daily", "weekly", "every_n_days"]).default("daily"),
  scheduleConfig: z
    .object({
      daysOfWeek: z.array(z.number().int().min(0).max(6)).optional(),
      everyN: z.number().int().min(1).max(365).optional(),
    })
    .nullable()
    .optional(),
  tagIds: z.array(z.string().uuid()).default([]),
});

export const updateQuestSchema = createQuestSchema.extend({
  questId: z.string().uuid(),
});

export const questIdSchema = z.object({
  questId: z.string().uuid(),
});

export type QuestType = z.infer<typeof questTypeSchema>;
export type CreateQuestInput = z.infer<typeof createQuestSchema>;
export type UpdateQuestInput = z.infer<typeof updateQuestSchema>;
