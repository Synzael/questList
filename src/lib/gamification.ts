import { z } from "zod";

import {
  BASE_REWARDS,
  HABIT_DAMAGE_FRACTION,
  JITTER_MAX,
  JITTER_MIN,
  STREAK_BONUS_CAP,
  STREAK_BONUS_PER_DAY,
} from "@/lib/balance";
import { xpForLevel } from "@/lib/leveling";

// Re-export so existing imports keep working
export { xpForLevel as getXpForLevel, applyTotalXp, applyXpGain as applyXp } from "@/lib/leveling";

export const questDifficultySchema = z.enum(["trivial", "easy", "medium", "hard"]);
export type QuestDifficulty = z.infer<typeof questDifficultySchema>;

/** Deterministic base rewards (no jitter) — used for display labels. */
export function getQuestRewards(difficulty: QuestDifficulty) {
  return BASE_REWARDS[difficulty];
}

/**
 * Actual rewards awarded on completion — applies ±20% jitter and an optional
 * streak bonus. Pass a seeded `rand` function in tests for determinism.
 */
export function getQuestRewardsWithJitter(
  difficulty: QuestDifficulty,
  streak = 0,
  rand: () => number = Math.random,
): { xp: number; gold: number } {
  const base = BASE_REWARDS[difficulty];
  const jitter = JITTER_MIN + rand() * (JITTER_MAX - JITTER_MIN);
  const streakBonus = Math.min(STREAK_BONUS_CAP, streak * STREAK_BONUS_PER_DAY);

  return {
    xp:   Math.max(1, Math.round(base.xp   * jitter * (1 + streakBonus))),
    gold: Math.max(0, Math.round(base.gold  * jitter)),
  };
}

function diminishingFactor(clickCount: number): number {
  return 1 / (1 + Math.log(1 + clickCount));
}

export function getHabitClickRewards(
  todayClickCount: number,
  difficulty: QuestDifficulty,
  rand: () => number = Math.random,
): { xp: number; gold: number } {
  const base = BASE_REWARDS[difficulty];
  const factor = diminishingFactor(todayClickCount);
  const jitter = JITTER_MIN + rand() * (JITTER_MAX - JITTER_MIN);
  return {
    xp:   Math.max(1, Math.round(base.xp   * factor * jitter)),
    gold: Math.max(0, Math.round(base.gold  * factor * jitter)),
  };
}

export function getHabitNegativeDamage(
  todayClickCount: number,
  difficulty: QuestDifficulty,
): number {
  const base = BASE_REWARDS[difficulty].xp;
  const factor = diminishingFactor(todayClickCount);
  return Math.max(1, Math.round(base * HABIT_DAMAGE_FRACTION * factor));
}

export function getDailyMissDamage(missedDailies: number): number {
  return Math.max(0, missedDailies) * 8;
}

export function applyDamage(currentHealth: number, damage: number): number {
  return Math.max(0, currentHealth - Math.max(0, damage));
}
