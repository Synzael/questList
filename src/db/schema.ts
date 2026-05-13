import {
  boolean,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: text("id").primaryKey(),
  email: text("email").notNull().unique(),
  displayName: text("display_name"),
  imageUrl: text("image_url"),
  timezone: text("timezone").default("UTC").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const questType = pgEnum("quest_type", ["habit", "daily", "todo"]);
export const questDifficulty = pgEnum("quest_difficulty", ["trivial", "easy", "medium", "hard"]);
export const questStatus = pgEnum("quest_status", ["active", "archived"]);
export const skillStatus = pgEnum("skill_status", ["active", "archived"]);

export interface ScheduleConfig {
  daysOfWeek?: number[];
  everyN?: number;
}

export interface AvatarConfig {
  hair: number;       // 0-4
  skinTone: number;   // 0-4
  eyeStyle: number;   // 0-2
  outfitId: number;   // 0-2
  hasWheelchair: boolean;
}

export const characters = pgTable("characters", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id").notNull().unique().references(() => users.id, { onDelete: "cascade" }),
  level: integer("level").default(1).notNull(),
  xp: integer("xp").default(0).notNull(),
  gold: integer("gold").default(0).notNull(),
  gems: integer("gems").default(0).notNull(),
  health: integer("health").default(50).notNull(),
  maxHealth: integer("max_health").default(50).notNull(),
  mp: integer("mp").default(50).notNull(),
  maxMp: integer("max_mp").default(50).notNull(),
  characterClass: text("character_class"),
  strength: integer("strength").default(0).notNull(),
  intelligence: integer("intelligence").default(0).notNull(),
  constitution: integer("constitution").default(0).notNull(),
  perception: integer("perception").default(0).notNull(),
  statPoints: integer("stat_points").default(0).notNull(),
  deathCount: integer("death_count").default(0).notNull(),
  activeClassSkill: text("active_class_skill"),
  pendingLevelUp: boolean("pending_level_up").default(false).notNull(),
  pendingDeath: boolean("pending_death").default(false).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const avatarConfig = pgTable("avatar_config", {
  userId: text("user_id").primaryKey().references(() => users.id, { onDelete: "cascade" }),
  hair: integer("hair").default(0).notNull(),
  skinTone: integer("skin_tone").default(2).notNull(),
  eyeStyle: integer("eye_style").default(0).notNull(),
  outfitId: integer("outfit_id").default(0).notNull(),
  hasWheelchair: boolean("has_wheelchair").default(false).notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const quests = pgTable("quests", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  notes: text("notes"),
  type: questType("type").notNull(),
  difficulty: questDifficulty("difficulty").default("easy").notNull(),
  status: questStatus("status").default("active").notNull(),
  hasPositive: boolean("has_positive").default(true).notNull(),
  hasNegative: boolean("has_negative").default(false).notNull(),
  counterUp: integer("counter_up").default(0).notNull(),
  counterDown: integer("counter_down").default(0).notNull(),
  scheduleType: text("schedule_type").default("daily").notNull(),
  scheduleConfig: jsonb("schedule_config").$type<ScheduleConfig>(),
  longestStreak: integer("longest_streak").default(0).notNull(),
  dueDate: timestamp("due_date", { withTimezone: true }),
  completedToday: boolean("completed_today").default(false).notNull(),
  lastCompletedAt: timestamp("last_completed_at", { withTimezone: true }),
  streak: integer("streak").default(0).notNull(),
  archivedAt: timestamp("archived_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const tags = pgTable("tags", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  color: text("color").default("#94a3b8").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const taskTags = pgTable(
  "task_tags",
  {
    questId: uuid("quest_id").notNull().references(() => quests.id, { onDelete: "cascade" }),
    tagId: uuid("tag_id").notNull().references(() => tags.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.questId, t.tagId] })],
);

export const checklistItems = pgTable("checklist_items", {
  id: uuid("id").defaultRandom().primaryKey(),
  questId: uuid("quest_id").notNull().references(() => quests.id, { onDelete: "cascade" }),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  completed: boolean("completed").default(false).notNull(),
  position: integer("position").default(0).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const skills = pgTable("skills", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  color: text("color").default("#76b29f").notNull(),
  icon: text("icon").default("sparkles").notNull(),
  level: integer("level").default(1).notNull(),
  xp: integer("xp").default(0).notNull(),
  status: skillStatus("status").default("active").notNull(),
  archivedAt: timestamp("archived_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const questSkillRewards = pgTable("quest_skill_rewards", {
  id: uuid("id").defaultRandom().primaryKey(),
  questId: uuid("quest_id").notNull().references(() => quests.id, { onDelete: "cascade" }),
  skillId: uuid("skill_id").notNull().references(() => skills.id, { onDelete: "cascade" }),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  weight: integer("weight").default(100).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const questCompletions = pgTable("quest_completions", {
  id: uuid("id").defaultRandom().primaryKey(),
  questId: uuid("quest_id").notNull().references(() => quests.id, { onDelete: "cascade" }),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  xpAwarded: integer("xp_awarded").notNull(),
  goldAwarded: integer("gold_awarded").notNull(),
  completedAt: timestamp("completed_at", { withTimezone: true }).defaultNow().notNull(),
  revertedAt: timestamp("reverted_at", { withTimezone: true }),
});

export const skillXpEvents = pgTable("skill_xp_events", {
  id: uuid("id").defaultRandom().primaryKey(),
  questCompletionId: uuid("quest_completion_id").notNull().references(() => questCompletions.id, { onDelete: "cascade" }),
  skillId: uuid("skill_id").notNull().references(() => skills.id, { onDelete: "cascade" }),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  xpAwarded: integer("xp_awarded").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  revertedAt: timestamp("reverted_at", { withTimezone: true }),
});

// ─── Types ────────────────────────────────────────────────────────────────────

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type Character = typeof characters.$inferSelect;
export type NewCharacter = typeof characters.$inferInsert;
export type AvatarConfigRow = typeof avatarConfig.$inferSelect;
export type Quest = typeof quests.$inferSelect;
export type NewQuest = typeof quests.$inferInsert;
export type Tag = typeof tags.$inferSelect;
export type NewTag = typeof tags.$inferInsert;
export type TaskTag = typeof taskTags.$inferSelect;
export type ChecklistItem = typeof checklistItems.$inferSelect;
export type NewChecklistItem = typeof checklistItems.$inferInsert;
export type Skill = typeof skills.$inferSelect;
export type NewSkill = typeof skills.$inferInsert;
export type QuestSkillReward = typeof questSkillRewards.$inferSelect;
export type NewQuestSkillReward = typeof questSkillRewards.$inferInsert;
export type QuestCompletion = typeof questCompletions.$inferSelect;
export type NewQuestCompletion = typeof questCompletions.$inferInsert;
export type SkillXpEvent = typeof skillXpEvents.$inferSelect;
export type NewSkillXpEvent = typeof skillXpEvents.$inferInsert;
