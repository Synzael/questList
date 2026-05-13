"use server";

import { currentUser } from "@clerk/nextjs/server";
import { and, desc, eq, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";

import { getDb } from "@/db";
import { skillXpEvents, skills, users } from "@/db/schema";
import { applySkillTotalXp } from "@/lib/skills";
import {
  createSkillSchema,
  skillIdSchema,
  updateSkillSchema,
} from "@/lib/validations/skill";

export async function createSkill(formData: FormData) {
  const parsed = createSkillSchema.safeParse({
    name: formData.get("name"),
    color: formData.get("color") || undefined,
    icon: formData.get("icon") || undefined,
  });

  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message ?? "Check your skill.");
  }

  const userId = await ensureSkillUser();
  const db = getDb();

  await db.insert(skills).values({
    userId,
    name: parsed.data.name,
    color: parsed.data.color,
    icon: parsed.data.icon,
  });

  revalidatePath("/dashboard");
}

export async function updateSkill(formData: FormData) {
  const parsed = updateSkillSchema.safeParse({
    skillId: formData.get("skillId"),
    name: formData.get("name"),
    color: formData.get("color") || undefined,
    icon: formData.get("icon") || undefined,
  });

  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message ?? "Check your skill.");
  }

  const userId = await ensureSkillUser();
  const db = getDb();

  await db
    .update(skills)
    .set({
      name: parsed.data.name,
      color: parsed.data.color,
      icon: parsed.data.icon,
      updatedAt: new Date(),
    })
    .where(and(eq(skills.id, parsed.data.skillId), eq(skills.userId, userId)));

  revalidatePath("/dashboard");
}

export async function archiveSkill(formData: FormData) {
  const parsed = skillIdSchema.parse({
    skillId: formData.get("skillId"),
  });

  const userId = await ensureSkillUser();
  const db = getDb();

  await db
    .update(skills)
    .set({ status: "archived", archivedAt: new Date(), updatedAt: new Date() })
    .where(and(eq(skills.id, parsed.skillId), eq(skills.userId, userId)));

  revalidatePath("/dashboard");
}

export async function getUserSkills(userId: string) {
  const db = getDb();

  return db
    .select()
    .from(skills)
    .where(and(eq(skills.userId, userId), eq(skills.status, "active")))
    .orderBy(desc(skills.updatedAt));
}

export async function recalculateSkills(userId: string) {
  const db = getDb();
  const userSkills = await getUserSkills(userId);

  await Promise.all(
    userSkills.map(async (skill) => {
      const events = await db
        .select()
        .from(skillXpEvents)
        .where(
          and(
            eq(skillXpEvents.skillId, skill.id),
            isNull(skillXpEvents.revertedAt),
          ),
        );
      const totalXp = events.reduce(
        (total, event) => total + event.xpAwarded,
        0,
      );
      const progress = applySkillTotalXp(totalXp);

      await db
        .update(skills)
        .set({
          level: progress.level,
          xp: progress.xp,
          updatedAt: new Date(),
        })
        .where(and(eq(skills.id, skill.id), eq(skills.userId, userId)));
    }),
  );
}

async function ensureSkillUser() {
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

  return clerkUser.id;
}
