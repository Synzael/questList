import { z } from "zod";

export const skillColorSchema = z
  .string()
  .regex(/^#[0-9a-fA-F]{6}$/, "Choose a valid color.");

export const createSkillSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(40),
  color: skillColorSchema.default("#76b29f"),
  icon: z.string().trim().min(1).max(32).default("sparkles"),
});

export const updateSkillSchema = createSkillSchema.extend({
  skillId: z.string().uuid(),
});

export const skillIdSchema = z.object({
  skillId: z.string().uuid(),
});
