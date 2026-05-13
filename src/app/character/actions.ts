"use server";

import { currentUser } from "@clerk/nextjs/server";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";

import { getDb } from "@/db";
import { avatarConfig, characters } from "@/db/schema";
import type { AvatarConfig } from "@/db/schema";
import {
  CLASS_SKILLS,
  CLASS_UNLOCK_LEVEL,
  CLASSES,
  HP_PER_CON,
  MP_PER_INT,
  STARTING_HP,
  STARTING_MP,
  type ClassKey,
  type ClassSkillKey,
} from "@/lib/balance";
import { statPointsSpent, totalStatPointsEarned } from "@/lib/leveling";
import type { ActionResult } from "@/app/quests/actions";

// ─── Class Selection ──────────────────────────────────────────────────────────

export async function selectClassAction(classKey: ClassKey): Promise<ActionResult> {
  try {
    const userId = await requireUserId();
    if (!(classKey in CLASSES)) return { ok: false, error: "Unknown class." };

    const db = getDb();
    const [character] = await db
      .select()
      .from(characters)
      .where(eq(characters.userId, userId))
      .limit(1);

    if (!character) return { ok: false, error: "Character not found." };
    if (character.level < CLASS_UNLOCK_LEVEL) {
      return { ok: false, error: `Reach level ${CLASS_UNLOCK_LEVEL} to choose a class.` };
    }
    if (character.characterClass) {
      return { ok: false, error: "You have already chosen a class." };
    }

    await db
      .update(characters)
      .set({ characterClass: classKey, updatedAt: new Date() })
      .where(eq(characters.userId, userId));

    revalidatePath("/dashboard");
    return { ok: true };
  } catch (error) {
    console.error("selectClassAction failed:", error);
    return { ok: false, error: "Could not select class." };
  }
}

// ─── Stat Allocation ─────────────────────────────────────────────────────────

export async function allocateStatAction(
  stat: "strength" | "intelligence" | "constitution" | "perception",
): Promise<ActionResult> {
  try {
    const userId = await requireUserId();
    const db = getDb();
    const [character] = await db
      .select()
      .from(characters)
      .where(eq(characters.userId, userId))
      .limit(1);

    if (!character) return { ok: false, error: "Character not found." };

    const earned = totalStatPointsEarned(character.level, !!character.characterClass);
    const spent = statPointsSpent(character);
    const available = earned - spent;

    if (available <= 0) return { ok: false, error: "No stat points available." };

    const newValue = character[stat] + 1;
    const updates: Record<string, unknown> = { [stat]: newValue, updatedAt: new Date() };

    // Constitution and Intelligence grow the stat pools
    if (stat === "constitution") {
      const newMaxHp = STARTING_HP + newValue * HP_PER_CON;
      updates.maxHealth = newMaxHp;
      updates.health = Math.min(character.health, newMaxHp);
    }
    if (stat === "intelligence") {
      const newMaxMp = STARTING_MP + newValue * MP_PER_INT;
      updates.maxMp = newMaxMp;
    }

    await db.update(characters).set(updates).where(eq(characters.userId, userId));
    revalidatePath("/dashboard");
    return { ok: true };
  } catch (error) {
    console.error("allocateStatAction failed:", error);
    return { ok: false, error: "Could not allocate stat." };
  }
}

// ─── Class Skill Usage ────────────────────────────────────────────────────────

export async function useClassSkillAction(skillKey: ClassSkillKey): Promise<ActionResult> {
  try {
    const userId = await requireUserId();
    const skill = CLASS_SKILLS[skillKey];
    if (!skill) return { ok: false, error: "Unknown skill." };

    const db = getDb();
    const [character] = await db
      .select()
      .from(characters)
      .where(eq(characters.userId, userId))
      .limit(1);

    if (!character) return { ok: false, error: "Character not found." };
    if (character.characterClass !== skill.classKey) {
      return { ok: false, error: "Wrong class for this skill." };
    }
    if (character.level < skill.unlockLevel) {
      return { ok: false, error: `Reach level ${skill.unlockLevel} to use this skill.` };
    }
    if (character.mp < skill.mpCost) {
      return { ok: false, error: "Not enough MP." };
    }

    const updates: Record<string, unknown> = {
      mp: character.mp - skill.mpCost,
      updatedAt: new Date(),
    };

    switch (skill.effectType) {
      case "next_task_xp_bonus":
        updates.activeClassSkill = skillKey;
        break;
      case "restore_mp":
        updates.mp = Math.min(character.maxMp, character.mp - skill.mpCost + skill.effectValue);
        break;
      case "gain_gold":
        updates.gold = character.gold + skill.effectValue;
        break;
      case "restore_hp":
        updates.health = Math.min(character.maxHealth, character.health + skill.effectValue);
        break;
    }

    await db.update(characters).set(updates).where(eq(characters.userId, userId));
    revalidatePath("/dashboard");
    return { ok: true };
  } catch (error) {
    console.error("useClassSkillAction failed:", error);
    return { ok: false, error: "Could not use skill." };
  }
}

// ─── Avatar ───────────────────────────────────────────────────────────────────

export async function updateAvatarAction(config: AvatarConfig): Promise<ActionResult> {
  try {
    const userId = await requireUserId();
    const db = getDb();

    await db
      .insert(avatarConfig)
      .values({
        userId,
        hair: config.hair,
        skinTone: config.skinTone,
        eyeStyle: config.eyeStyle,
        outfitId: config.outfitId,
        hasWheelchair: config.hasWheelchair,
      })
      .onConflictDoUpdate({
        target: avatarConfig.userId,
        set: {
          hair: config.hair,
          skinTone: config.skinTone,
          eyeStyle: config.eyeStyle,
          outfitId: config.outfitId,
          hasWheelchair: config.hasWheelchair,
          updatedAt: new Date(),
        },
      });

    revalidatePath("/dashboard");
    return { ok: true };
  } catch (error) {
    console.error("updateAvatarAction failed:", error);
    return { ok: false, error: "Could not save avatar." };
  }
}

// ─── Acknowledgements ─────────────────────────────────────────────────────────

export async function acknowledgeLevelUpAction(): Promise<ActionResult> {
  try {
    const userId = await requireUserId();
    const db = getDb();
    await db
      .update(characters)
      .set({ pendingLevelUp: false, updatedAt: new Date() })
      .where(eq(characters.userId, userId));
    revalidatePath("/dashboard");
    return { ok: true };
  } catch (error) {
    console.error("acknowledgeLevelUpAction failed:", error);
    return { ok: false, error: "Failed." };
  }
}

export async function acknowledgeDeathAction(): Promise<ActionResult> {
  try {
    const userId = await requireUserId();
    const db = getDb();
    await db
      .update(characters)
      .set({ pendingDeath: false, updatedAt: new Date() })
      .where(eq(characters.userId, userId));
    revalidatePath("/dashboard");
    return { ok: true };
  } catch (error) {
    console.error("acknowledgeDeathAction failed:", error);
    return { ok: false, error: "Failed." };
  }
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

async function requireUserId(): Promise<string> {
  const clerkUser = await currentUser();
  if (!clerkUser) throw new Error("Not authenticated.");
  return clerkUser.id;
}
