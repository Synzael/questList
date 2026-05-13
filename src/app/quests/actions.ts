"use server";

import { currentUser } from "@clerk/nextjs/server";
import { and, count, desc, eq, gte, inArray, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";

import {
  avatarConfig,
  characters,
  checklistItems,
  questCompletions,
  questSkillRewards,
  quests,
  skills,
  skillXpEvents,
  tags,
  taskTags,
  users,
  type AvatarConfigRow,
  type Character,
  type ChecklistItem,
  type Quest,
  type Skill,
  type Tag,
} from "@/db/schema";
import { recalculateSkills } from "@/app/skills/actions";
import { getDb } from "@/db";
import {
  applyDamage,
  getDailyMissDamage,
  getHabitClickRewards,
  getHabitNegativeDamage,
  getQuestRewardsWithJitter,
} from "@/lib/gamification";
import { MISS_DAMAGE_BY_DIFFICULTY } from "@/lib/balance";
import { applyTotalXp } from "@/lib/leveling";
import { isDailyDue, updateStreakAfterComplete, updateStreakAfterMiss } from "@/lib/schedule";
import { getSkillRouteXp } from "@/lib/skills";
import type { CreateQuestInput, UpdateQuestInput } from "@/lib/validations/quest";

// ─── Types ────────────────────────────────────────────────────────────────────

export type QuestWithRelations = Quest & {
  skill: Skill | null;
  skillRoute: typeof questSkillRewards.$inferSelect | null;
  tags: Tag[];
  checklistItems: ChecklistItem[];
};

export type ActionResult<T = void> =
  | { ok: true; data?: T }
  | { ok: false; error: string };

// ─── Quest CRUD ───────────────────────────────────────────────────────────────

export async function createQuestAction(input: CreateQuestInput): Promise<ActionResult> {
  try {
    const { userId } = await ensureQuestUser();
    const db = getDb();

    const [quest] = await db
      .insert(quests)
      .values({
        userId,
        title: input.title,
        notes: input.notes,
        type: input.type,
        difficulty: input.difficulty,
        dueDate: input.dueDate,
        hasPositive: input.hasPositive,
        hasNegative: input.hasNegative,
        scheduleType: input.scheduleType,
        scheduleConfig: input.scheduleConfig ?? null,
      })
      .returning();

    if (quest) {
      if (input.skillId) await setQuestSkillRoute(userId, quest.id, input.skillId);
      if (input.tagIds.length > 0) await setTaskTagsById(quest.id, input.tagIds);
    }

    revalidatePath("/dashboard");
    return { ok: true };
  } catch (error) {
    console.error("createQuestAction failed:", error);
    return { ok: false, error: "Could not create task. Please try again." };
  }
}

export async function updateQuestAction(input: UpdateQuestInput): Promise<ActionResult> {
  try {
    const { userId } = await ensureQuestUser();
    const db = getDb();

    await db
      .update(quests)
      .set({
        title: input.title,
        notes: input.notes,
        type: input.type,
        difficulty: input.difficulty,
        dueDate: input.dueDate,
        hasPositive: input.hasPositive,
        hasNegative: input.hasNegative,
        scheduleType: input.scheduleType,
        scheduleConfig: input.scheduleConfig ?? null,
        updatedAt: new Date(),
      })
      .where(and(eq(quests.id, input.questId), eq(quests.userId, userId)));

    await setQuestSkillRoute(userId, input.questId, input.skillId);
    await setTaskTagsById(input.questId, input.tagIds);

    revalidatePath("/dashboard");
    return { ok: true };
  } catch (error) {
    console.error("updateQuestAction failed:", error);
    return { ok: false, error: "Could not update task. Please try again." };
  }
}

export async function completeQuestAction(questId: string): Promise<ActionResult> {
  try {
    const { userId, character } = await ensureQuestUser();
    const db = getDb();

    const [quest] = await db
      .select()
      .from(quests)
      .where(and(eq(quests.id, questId), eq(quests.userId, userId)))
      .limit(1);

    if (!quest || quest.status !== "active") return { ok: false, error: "Task not found." };
    if (quest.completedToday) return { ok: true };

    const completedAt = new Date();

    // Apply active class skill bonus (Iron Will: +50% XP)
    let xpMultiplier = 1;
    if (character.activeClassSkill === "iron_will") {
      xpMultiplier = 1.5;
      await db
        .update(characters)
        .set({ activeClassSkill: null, updatedAt: new Date() })
        .where(eq(characters.userId, userId));
    }

    const streak = quest.type === "daily" ? quest.streak : 0;
    const rawRewards = getQuestRewardsWithJitter(quest.difficulty, streak);
    const rewards = {
      xp: Math.round(rawRewards.xp * xpMultiplier),
      gold: rawRewards.gold,
    };

    const streakUpdate = updateStreakAfterComplete(quest.streak, quest.longestStreak);

    const [completion] = await db
      .insert(questCompletions)
      .values({ questId: quest.id, userId, xpAwarded: rewards.xp, goldAwarded: rewards.gold })
      .returning();

    if (completion) await awardSkillXp(userId, quest.id, completion.id, rewards.xp);

    await db
      .update(quests)
      .set({
        completedToday: true,
        lastCompletedAt: completedAt,
        streak: streakUpdate.streak,
        longestStreak: streakUpdate.longestStreak,
        updatedAt: new Date(),
        status: quest.type === "todo" ? "archived" : "active",
        archivedAt: quest.type === "todo" ? completedAt : null,
      })
      .where(eq(quests.id, quest.id));

    await recalculateCharacterRewards(userId, character);
    await recalculateSkills(userId);
    revalidatePath("/dashboard");
    return { ok: true };
  } catch (error) {
    console.error("completeQuestAction failed:", error);
    return { ok: false, error: "Could not complete task." };
  }
}

export async function undoQuestCompletionAction(questId: string): Promise<ActionResult> {
  try {
    const { userId, character } = await ensureQuestUser();
    const db = getDb();

    const [quest] = await db
      .select()
      .from(quests)
      .where(and(eq(quests.id, questId), eq(quests.userId, userId)))
      .limit(1);

    if (!quest) return { ok: false, error: "Task not found." };

    const [completion] = await db
      .select()
      .from(questCompletions)
      .where(
        and(
          eq(questCompletions.questId, questId),
          eq(questCompletions.userId, userId),
          isNull(questCompletions.revertedAt),
        ),
      )
      .orderBy(desc(questCompletions.completedAt))
      .limit(1);

    if (!completion) return { ok: true };

    await db
      .update(questCompletions)
      .set({ revertedAt: new Date() })
      .where(eq(questCompletions.id, completion.id));

    await db
      .update(skillXpEvents)
      .set({ revertedAt: new Date() })
      .where(eq(skillXpEvents.questCompletionId, completion.id));

    await db
      .update(quests)
      .set({
        completedToday: false,
        lastCompletedAt: null,
        streak: Math.max(0, quest.streak - 1),
        status: "active",
        archivedAt: null,
        updatedAt: new Date(),
      })
      .where(and(eq(quests.id, questId), eq(quests.userId, userId)));

    await recalculateCharacterRewards(userId, character);
    await recalculateSkills(userId);
    revalidatePath("/dashboard");
    return { ok: true };
  } catch (error) {
    console.error("undoQuestCompletionAction failed:", error);
    return { ok: false, error: "Could not undo completion." };
  }
}

export async function archiveQuestAction(questId: string): Promise<ActionResult> {
  try {
    const { userId } = await ensureQuestUser();
    const db = getDb();

    await db
      .update(quests)
      .set({ status: "archived", archivedAt: new Date(), updatedAt: new Date() })
      .where(and(eq(quests.id, questId), eq(quests.userId, userId)));

    revalidatePath("/dashboard");
    return { ok: true };
  } catch (error) {
    console.error("archiveQuestAction failed:", error);
    return { ok: false, error: "Could not archive task." };
  }
}

// ─── Habit Clicks ─────────────────────────────────────────────────────────────

export async function clickHabitAction(
  questId: string,
  direction: "up" | "down",
): Promise<ActionResult> {
  try {
    const { userId, character } = await ensureQuestUser();
    const db = getDb();

    const [quest] = await db
      .select()
      .from(quests)
      .where(and(eq(quests.id, questId), eq(quests.userId, userId)))
      .limit(1);

    if (!quest || quest.type !== "habit" || quest.status !== "active") {
      return { ok: false, error: "Habit not found." };
    }

    const todayStart = new Date();
    todayStart.setUTCHours(0, 0, 0, 0);

    const [todayCount] = await db
      .select({ count: count() })
      .from(questCompletions)
      .where(
        and(
          eq(questCompletions.questId, questId),
          eq(questCompletions.userId, userId),
          gte(questCompletions.completedAt, todayStart),
          isNull(questCompletions.revertedAt),
        ),
      );

    const clickCount = Number(todayCount?.count ?? 0);

    if (direction === "up") {
      const rewards = getHabitClickRewards(clickCount, quest.difficulty);
      const [completion] = await db
        .insert(questCompletions)
        .values({ questId, userId, xpAwarded: rewards.xp, goldAwarded: rewards.gold })
        .returning();

      if (completion) await awardSkillXp(userId, questId, completion.id, rewards.xp);

      await db
        .update(quests)
        .set({ counterUp: quest.counterUp + 1, updatedAt: new Date() })
        .where(eq(quests.id, questId));

      await recalculateCharacterRewards(userId, character);
      await recalculateSkills(userId);
    } else {
      const damage = getHabitNegativeDamage(clickCount, quest.difficulty);
      const newHp = applyDamage(character.health, damage);

      await db
        .update(quests)
        .set({ counterDown: quest.counterDown + 1, updatedAt: new Date() })
        .where(eq(quests.id, questId));

      if (newHp <= 0 && !character.pendingDeath) {
        await handleDeath(userId, character);
      } else {
        await db
          .update(characters)
          .set({ health: newHp, updatedAt: new Date() })
          .where(eq(characters.userId, userId));
      }
    }

    revalidatePath("/dashboard");
    return { ok: true };
  } catch (error) {
    console.error("clickHabitAction failed:", error);
    return { ok: false, error: "Could not register habit click." };
  }
}

// ─── Tags ─────────────────────────────────────────────────────────────────────

export async function createTagAction(name: string, color: string): Promise<ActionResult<Tag>> {
  try {
    const { userId } = await ensureQuestUser();
    const db = getDb();

    const [tag] = await db
      .insert(tags)
      .values({ userId, name: name.trim().slice(0, 32), color })
      .returning();

    revalidatePath("/dashboard");
    return { ok: true, data: tag };
  } catch (error) {
    console.error("createTagAction failed:", error);
    return { ok: false, error: "Could not create tag." };
  }
}

export async function deleteTagAction(tagId: string): Promise<ActionResult> {
  try {
    const { userId } = await ensureQuestUser();
    const db = getDb();

    await db.delete(tags).where(and(eq(tags.id, tagId), eq(tags.userId, userId)));

    revalidatePath("/dashboard");
    return { ok: true };
  } catch (error) {
    console.error("deleteTagAction failed:", error);
    return { ok: false, error: "Could not delete tag." };
  }
}

// ─── Checklist ────────────────────────────────────────────────────────────────

export async function addChecklistItemAction(
  questId: string,
  title: string,
): Promise<ActionResult<ChecklistItem>> {
  try {
    const { userId } = await ensureQuestUser();
    const db = getDb();

    const [posResult] = await db
      .select({ count: count() })
      .from(checklistItems)
      .where(eq(checklistItems.questId, questId));

    const position = Number(posResult?.count ?? 0);
    const [item] = await db
      .insert(checklistItems)
      .values({ questId, userId, title: title.trim().slice(0, 200), position })
      .returning();

    revalidatePath("/dashboard");
    return { ok: true, data: item };
  } catch (error) {
    console.error("addChecklistItemAction failed:", error);
    return { ok: false, error: "Could not add checklist item." };
  }
}

export async function toggleChecklistItemAction(itemId: string): Promise<ActionResult> {
  try {
    const { userId } = await ensureQuestUser();
    const db = getDb();

    const [item] = await db
      .select()
      .from(checklistItems)
      .where(and(eq(checklistItems.id, itemId), eq(checklistItems.userId, userId)))
      .limit(1);

    if (!item) return { ok: false, error: "Item not found." };

    await db
      .update(checklistItems)
      .set({ completed: !item.completed })
      .where(eq(checklistItems.id, itemId));

    revalidatePath("/dashboard");
    return { ok: true };
  } catch (error) {
    console.error("toggleChecklistItemAction failed:", error);
    return { ok: false, error: "Could not toggle item." };
  }
}

export async function deleteChecklistItemAction(itemId: string): Promise<ActionResult> {
  try {
    const { userId } = await ensureQuestUser();
    const db = getDb();

    await db
      .delete(checklistItems)
      .where(and(eq(checklistItems.id, itemId), eq(checklistItems.userId, userId)));

    revalidatePath("/dashboard");
    return { ok: true };
  } catch (error) {
    console.error("deleteChecklistItemAction failed:", error);
    return { ok: false, error: "Could not delete item." };
  }
}

// ─── Example Tasks ────────────────────────────────────────────────────────────

const EXAMPLE_TASKS = {
  habit: {
    title: "Morning exercise",
    notes: "Even a 10-minute walk counts",
    type: "habit" as const,
    difficulty: "medium" as const,
    hasPositive: true,
    hasNegative: true,
    scheduleType: "daily" as const,
  },
  daily: {
    title: "Drink 8 glasses of water",
    notes: "Stay hydrated throughout the day",
    type: "daily" as const,
    difficulty: "easy" as const,
    hasPositive: true,
    hasNegative: false,
    scheduleType: "daily" as const,
  },
  todo: {
    title: "Review weekly goals",
    notes: "Take 15 minutes to reflect on progress",
    type: "todo" as const,
    difficulty: "easy" as const,
    hasPositive: true,
    hasNegative: false,
    scheduleType: "daily" as const,
  },
} as const;

export async function seedExampleTaskAction(
  type: "habit" | "daily" | "todo",
): Promise<ActionResult> {
  try {
    const { userId } = await ensureQuestUser();
    const db = getDb();

    await db.insert(quests).values({ userId, ...EXAMPLE_TASKS[type] });
    revalidatePath("/dashboard");
    return { ok: true };
  } catch (error) {
    console.error("seedExampleTaskAction failed:", error);
    return { ok: false, error: "Could not add example task." };
  }
}

// ─── Board Query ──────────────────────────────────────────────────────────────

export async function getQuestBoard(userId: string) {
  const db = getDb();

  const [character] = await db
    .select()
    .from(characters)
    .where(eq(characters.userId, userId))
    .limit(1);

  const [activeQuests, activeSkills, userTags, avatar] = await Promise.all([
    db
      .select()
      .from(quests)
      .where(and(eq(quests.userId, userId), eq(quests.status, "active")))
      .orderBy(desc(quests.createdAt)),
    db
      .select()
      .from(skills)
      .where(and(eq(skills.userId, userId), eq(skills.status, "active")))
      .orderBy(desc(skills.updatedAt)),
    db.select().from(tags).where(eq(tags.userId, userId)).orderBy(tags.name),
    db.select().from(avatarConfig).where(eq(avatarConfig.userId, userId)).limit(1),
  ]);

  const questIds = activeQuests.map((q) => q.id);

  const [routes, questTagRows, questChecklistItems] = await Promise.all([
    db.select().from(questSkillRewards).where(eq(questSkillRewards.userId, userId)),
    questIds.length > 0
      ? db
          .select({ questId: taskTags.questId, tag: tags })
          .from(taskTags)
          .innerJoin(tags, eq(taskTags.tagId, tags.id))
          .where(inArray(taskTags.questId, questIds))
      : [],
    questIds.length > 0
      ? db
          .select()
          .from(checklistItems)
          .where(inArray(checklistItems.questId, questIds))
          .orderBy(checklistItems.position)
      : [],
  ]);

  const skillMap = new Map(activeSkills.map((s) => [s.id, s]));
  const routeMap = new Map(routes.map((r) => [r.questId, r]));

  const tagsByQuest = new Map<string, Tag[]>();
  for (const row of questTagRows) {
    const existing = tagsByQuest.get(row.questId) ?? [];
    tagsByQuest.set(row.questId, [...existing, row.tag]);
  }

  const checklistByQuest = new Map<string, ChecklistItem[]>();
  for (const item of questChecklistItems) {
    const existing = checklistByQuest.get(item.questId) ?? [];
    checklistByQuest.set(item.questId, [...existing, item]);
  }

  const questsWithRelations: QuestWithRelations[] = activeQuests.map((quest) => {
    const route = routeMap.get(quest.id);
    return {
      ...quest,
      skill: route ? (skillMap.get(route.skillId) ?? null) : null,
      skillRoute: route ?? null,
      tags: tagsByQuest.get(quest.id) ?? [],
      checklistItems: checklistByQuest.get(quest.id) ?? [],
    };
  });

  return {
    character,
    quests: questsWithRelations,
    skills: activeSkills,
    tags: userTags,
    avatar: avatar[0] ?? null,
  };
}

export async function getCurrentQuestBoard() {
  const { userId, character } = await ensureQuestUser();
  const board = await getQuestBoard(userId);
  return {
    character: board.character ?? character,
    quests: board.quests,
    skills: board.skills,
    tags: board.tags,
    avatar: board.avatar,
  };
}

// ─── Daily Reset (System-Level) ───────────────────────────────────────────────

export async function resetAllDailies(): Promise<{ usersProcessed: number }> {
  const db = getDb();
  const now = new Date();

  const allUsers = await db.select({ id: users.id }).from(users);

  await Promise.all(
    allUsers.map(async (user) => {
      const [character] = await db
        .select()
        .from(characters)
        .where(eq(characters.userId, user.id))
        .limit(1);

      if (!character) return;

      const activeDailies = await db
        .select()
        .from(quests)
        .where(
          and(
            eq(quests.userId, user.id),
            eq(quests.status, "active"),
            eq(quests.type, "daily"),
          ),
        );

      const dueDailies = activeDailies.filter((d) =>
        isDailyDue(d.scheduleType, d.scheduleConfig, d.lastCompletedAt, now),
      );

      const missedDailies = dueDailies.filter((d) => !d.completedToday);
      const completedDailies = dueDailies.filter((d) => d.completedToday);

      // Scale damage by difficulty instead of a flat amount
      const totalDamage = missedDailies.reduce(
        (sum, d) => sum + MISS_DAMAGE_BY_DIFFICULTY[d.difficulty],
        0,
      );

      await Promise.all([
        ...missedDailies.map((d) => {
          const { streak, longestStreak } = updateStreakAfterMiss(d.streak, d.longestStreak);
          return db
            .update(quests)
            .set({ completedToday: false, streak, longestStreak, updatedAt: new Date() })
            .where(eq(quests.id, d.id));
        }),
        ...completedDailies.map((d) =>
          db
            .update(quests)
            .set({ completedToday: false, updatedAt: new Date() })
            .where(eq(quests.id, d.id)),
        ),
      ]);

      if (totalDamage > 0 && !character.pendingDeath) {
        const newHp = applyDamage(character.health, totalDamage);
        if (newHp <= 0) {
          await handleDeath(user.id, character);
        } else {
          await db
            .update(characters)
            .set({ health: newHp, updatedAt: new Date() })
            .where(eq(characters.userId, user.id));
        }
      }
    }),
  );

  return { usersProcessed: allUsers.length };
}

// ─── Death ────────────────────────────────────────────────────────────────────

async function handleDeath(userId: string, character: Character) {
  const db = getDb();

  // Lose 1 level (floor at 1), all gold, reset HP; flag pending death screen
  const newLevel = Math.max(1, character.level - 1);
  await db
    .update(characters)
    .set({
      health: character.maxHealth,
      gold: 0,
      level: newLevel,
      xp: 0,
      deathCount: character.deathCount + 1,
      pendingDeath: true,
      updatedAt: new Date(),
    })
    .where(eq(characters.userId, userId));
}

// ─── Internals ────────────────────────────────────────────────────────────────

async function setTaskTagsById(questId: string, tagIds: string[]) {
  const db = getDb();
  await db.delete(taskTags).where(eq(taskTags.questId, questId));
  if (tagIds.length === 0) return;
  await db.insert(taskTags).values(tagIds.map((tagId) => ({ questId, tagId })));
}

async function setQuestSkillRoute(userId: string, questId: string, skillId?: string) {
  const db = getDb();
  await db
    .delete(questSkillRewards)
    .where(
      and(
        eq(questSkillRewards.userId, userId),
        eq(questSkillRewards.questId, questId),
      ),
    );

  if (!skillId) return;

  const [skill] = await db
    .select()
    .from(skills)
    .where(and(eq(skills.id, skillId), eq(skills.userId, userId), eq(skills.status, "active")))
    .limit(1);

  if (!skill) throw new Error("Skill not found.");
  await db.insert(questSkillRewards).values({ questId, skillId, userId, weight: 100 });
}

async function awardSkillXp(
  userId: string,
  questId: string,
  questCompletionId: string,
  questXp: number,
) {
  const db = getDb();
  const [route] = await db
    .select()
    .from(questSkillRewards)
    .where(and(eq(questSkillRewards.userId, userId), eq(questSkillRewards.questId, questId)))
    .limit(1);

  if (!route) return;

  const [skill] = await db
    .select()
    .from(skills)
    .where(and(eq(skills.id, route.skillId), eq(skills.userId, userId), eq(skills.status, "active")))
    .limit(1);

  if (!skill) return;

  const xpAwarded = getSkillRouteXp(questXp, route.weight);
  if (xpAwarded <= 0) return;

  await db.insert(skillXpEvents).values({ questCompletionId, skillId: route.skillId, userId, xpAwarded });
}

async function recalculateCharacterRewards(userId: string, character: Character) {
  const db = getDb();
  const completions = await db
    .select()
    .from(questCompletions)
    .where(and(eq(questCompletions.userId, userId), isNull(questCompletions.revertedAt)));

  const totalXp = completions.reduce((sum, c) => sum + c.xpAwarded, 0);
  const gold = completions.reduce((sum, c) => sum + c.goldAwarded, 0);
  const progress = applyTotalXp(totalXp);

  const prevLevel = character.level;
  const leveledUp = progress.level > prevLevel;

  await db
    .update(characters)
    .set({
      level: progress.level,
      xp: progress.xp,
      gold,
      health: character.health,
      pendingLevelUp: leveledUp ? true : character.pendingLevelUp,
      updatedAt: new Date(),
    })
    .where(eq(characters.userId, userId));
}

async function ensureQuestUser(): Promise<{ userId: string; character: Character }> {
  const clerkUser = await currentUser();
  if (!clerkUser) throw new Error("You must be signed in.");

  const email = clerkUser.primaryEmailAddress?.emailAddress;
  if (!email) throw new Error("Your account needs a primary email address.");

  const db = getDb();
  const displayName =
    clerkUser.fullName ?? clerkUser.username ?? clerkUser.firstName ?? "Adventurer";

  await db
    .insert(users)
    .values({ id: clerkUser.id, email, displayName, imageUrl: clerkUser.imageUrl })
    .onConflictDoUpdate({
      target: users.id,
      set: { email, displayName, imageUrl: clerkUser.imageUrl, updatedAt: new Date() },
    });

  const [existingCharacter] = await db
    .select()
    .from(characters)
    .where(eq(characters.userId, clerkUser.id))
    .limit(1);

  if (existingCharacter) return { userId: clerkUser.id, character: existingCharacter };

  const [createdCharacter] = await db
    .insert(characters)
    .values({ userId: clerkUser.id })
    .returning();

  if (!createdCharacter) throw new Error("Could not create your character.");
  return { userId: clerkUser.id, character: createdCharacter };
}
