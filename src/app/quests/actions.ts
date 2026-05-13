"use server";

import { currentUser } from "@clerk/nextjs/server";
import { and, desc, eq } from "drizzle-orm";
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
import { applyXp, getQuestRewards } from "@/lib/gamification";
import { createQuestSchema, questIdSchema } from "@/lib/validations/quest";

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

  const rewards = getQuestRewards(quest.difficulty);
  const leveled = applyXp(character.level, character.xp, rewards.xp);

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
      updatedAt: new Date(),
      status: quest.type === "todo" ? "archived" : "active",
    })
    .where(eq(quests.id, quest.id));

  await db
    .update(characters)
    .set({
      level: leveled.level,
      xp: leveled.xp,
      gold: character.gold + rewards.gold,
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
    .set({ status: "archived", updatedAt: new Date() })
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
