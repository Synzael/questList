"use server";

import { currentUser } from "@clerk/nextjs/server";
import { and, desc, eq, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";

import {
  characters,
  questCompletions,
  quests,
  users,
  type Character,
  type Quest,
} from "@/db/schema";
import { getDb } from "@/db";
import {
  applyDamage,
  applyTotalXp,
  getDailyMissDamage,
  getQuestRewards,
} from "@/lib/gamification";
import {
  createQuestSchema,
  questIdSchema,
  updateQuestSchema,
} from "@/lib/validations/quest";

export async function createQuest(formData: FormData) {
  const parsed = createQuestSchema.safeParse({
    title: formData.get("title"),
    notes: formData.get("notes") || undefined,
    type: formData.get("type"),
    difficulty: formData.get("difficulty"),
    dueDate: formData.get("dueDate") || undefined,
  });

  if (!parsed.success) {
    throw new Error(
      parsed.error.issues[0]?.message ?? "Check your quest details.",
    );
  }

  const { userId } = await ensureQuestUser();
  const db = getDb();

  await db.insert(quests).values({
    userId,
    title: parsed.data.title,
    notes: parsed.data.notes,
    type: parsed.data.type,
    difficulty: parsed.data.difficulty,
    dueDate: parsed.data.dueDate,
  });

  revalidatePath("/dashboard");
}

export async function updateQuest(formData: FormData) {
  const parsed = updateQuestSchema.safeParse({
    questId: formData.get("questId"),
    title: formData.get("title"),
    notes: formData.get("notes") || undefined,
    type: formData.get("type"),
    difficulty: formData.get("difficulty"),
    dueDate: formData.get("dueDate") || undefined,
  });

  if (!parsed.success) {
    throw new Error(
      parsed.error.issues[0]?.message ?? "Check your quest details.",
    );
  }

  const { userId } = await ensureQuestUser();
  const db = getDb();

  await db
    .update(quests)
    .set({
      title: parsed.data.title,
      notes: parsed.data.notes,
      type: parsed.data.type,
      difficulty: parsed.data.difficulty,
      dueDate: parsed.data.dueDate,
      updatedAt: new Date(),
    })
    .where(and(eq(quests.id, parsed.data.questId), eq(quests.userId, userId)));

  revalidatePath("/dashboard");
}

export async function completeQuest(formData: FormData) {
  const parsed = questIdSchema.parse({
    questId: formData.get("questId"),
  });

  const { userId, character } = await ensureQuestUser();
  const db = getDb();
  const [quest] = await db
    .select()
    .from(quests)
    .where(and(eq(quests.id, parsed.questId), eq(quests.userId, userId)))
    .limit(1);

  if (!quest || quest.status !== "active") {
    throw new Error("Quest not found.");
  }

  if (quest.completedToday) {
    revalidatePath("/dashboard");
    return;
  }

  const completedAt = new Date();
  const rewards = getQuestRewards(quest.difficulty);

  await db.insert(questCompletions).values({
    questId: quest.id,
    userId,
    xpAwarded: rewards.xp,
    goldAwarded: rewards.gold,
  });

  await db
    .update(quests)
    .set({
      completedToday: true,
      lastCompletedAt: completedAt,
      streak: quest.streak + 1,
      updatedAt: new Date(),
      status: quest.type === "todo" ? "archived" : "active",
      archivedAt: quest.type === "todo" ? completedAt : null,
    })
    .where(eq(quests.id, quest.id));

  await recalculateCharacterRewards(userId, character);

  revalidatePath("/dashboard");
}

export async function undoQuestCompletion(formData: FormData) {
  const parsed = questIdSchema.parse({
    questId: formData.get("questId"),
  });

  const { userId, character } = await ensureQuestUser();
  const db = getDb();
  const [quest] = await db
    .select()
    .from(quests)
    .where(and(eq(quests.id, parsed.questId), eq(quests.userId, userId)))
    .limit(1);

  if (!quest) {
    throw new Error("Quest not found.");
  }

  const [completion] = await db
    .select()
    .from(questCompletions)
    .where(
      and(
        eq(questCompletions.questId, parsed.questId),
        eq(questCompletions.userId, userId),
        isNull(questCompletions.revertedAt),
      ),
    )
    .orderBy(desc(questCompletions.completedAt))
    .limit(1);

  if (!completion) {
    revalidatePath("/dashboard");
    return;
  }

  await db
    .update(questCompletions)
    .set({ revertedAt: new Date() })
    .where(eq(questCompletions.id, completion.id));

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
    .where(and(eq(quests.id, parsed.questId), eq(quests.userId, userId)));

  await recalculateCharacterRewards(userId, character);
  revalidatePath("/dashboard");
}

export async function resetDailyCompletions() {
  const { userId, character } = await ensureQuestUser();
  const db = getDb();
  const activeDailies = await db
    .select()
    .from(quests)
    .where(
      and(
        eq(quests.userId, userId),
        eq(quests.status, "active"),
        eq(quests.type, "daily"),
      ),
    );

  const missedDailies = activeDailies.filter(
    (quest) => !quest.completedToday,
  ).length;
  const damage = getDailyMissDamage(missedDailies);

  await db
    .update(quests)
    .set({ completedToday: false, updatedAt: new Date() })
    .where(
      and(
        eq(quests.userId, userId),
        eq(quests.status, "active"),
        eq(quests.type, "daily"),
      ),
    );

  await db
    .update(characters)
    .set({
      health: applyDamage(character.health, damage),
      updatedAt: new Date(),
    })
    .where(eq(characters.userId, userId));

  revalidatePath("/dashboard");
}

export async function archiveQuest(formData: FormData) {
  const parsed = questIdSchema.parse({
    questId: formData.get("questId"),
  });

  const { userId } = await ensureQuestUser();
  const db = getDb();

  await db
    .update(quests)
    .set({ status: "archived", archivedAt: new Date(), updatedAt: new Date() })
    .where(and(eq(quests.id, parsed.questId), eq(quests.userId, userId)));

  revalidatePath("/dashboard");
}

export async function getQuestBoard(userId: string) {
  const db = getDb();

  const [character] = await db
    .select()
    .from(characters)
    .where(eq(characters.userId, userId))
    .limit(1);

  const activeQuests = await db
    .select()
    .from(quests)
    .where(and(eq(quests.userId, userId), eq(quests.status, "active")))
    .orderBy(desc(quests.createdAt));

  return {
    character,
    quests: activeQuests,
  };
}

async function recalculateCharacterRewards(
  userId: string,
  character: Character,
) {
  const db = getDb();
  const completions = await db
    .select()
    .from(questCompletions)
    .where(
      and(
        eq(questCompletions.userId, userId),
        isNull(questCompletions.revertedAt),
      ),
    );
  const totalXp = completions.reduce(
    (total, completion) => total + completion.xpAwarded,
    0,
  );
  const gold = completions.reduce(
    (total, completion) => total + completion.goldAwarded,
    0,
  );
  const progress = applyTotalXp(totalXp);

  await db
    .update(characters)
    .set({
      level: progress.level,
      xp: progress.xp,
      gold,
      health: character.health,
      updatedAt: new Date(),
    })
    .where(eq(characters.userId, userId));
}

export async function getCurrentQuestBoard() {
  const { userId, character } = await ensureQuestUser();
  const board = await getQuestBoard(userId);

  return {
    character: board.character ?? character,
    quests: board.quests,
  };
}

async function ensureQuestUser(): Promise<{
  userId: string;
  character: Character;
}> {
  const clerkUser = await currentUser();

  if (!clerkUser) {
    throw new Error("You must be signed in.");
  }

  const email = clerkUser.primaryEmailAddress?.emailAddress;

  if (!email) {
    throw new Error("Your account needs a primary email address.");
  }

  const db = getDb();
  const displayName =
    clerkUser.fullName ??
    clerkUser.username ??
    clerkUser.firstName ??
    "Adventurer";

  await db
    .insert(users)
    .values({
      id: clerkUser.id,
      email,
      displayName,
      imageUrl: clerkUser.imageUrl,
    })
    .onConflictDoUpdate({
      target: users.id,
      set: {
        email,
        displayName,
        imageUrl: clerkUser.imageUrl,
        updatedAt: new Date(),
      },
    });

  const [existingCharacter] = await db
    .select()
    .from(characters)
    .where(eq(characters.userId, clerkUser.id))
    .limit(1);

  if (existingCharacter) {
    return { userId: clerkUser.id, character: existingCharacter };
  }

  const [createdCharacter] = await db
    .insert(characters)
    .values({ userId: clerkUser.id })
    .returning();

  if (!createdCharacter) {
    throw new Error("Could not create your character.");
  }

  return { userId: clerkUser.id, character: createdCharacter };
}

export type QuestBoardQuest = Quest;
