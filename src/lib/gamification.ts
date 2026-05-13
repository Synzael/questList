import { z } from "zod";

export const questDifficultySchema = z.enum([
  "trivial",
  "easy",
  "medium",
  "hard",
]);

export type QuestDifficulty = z.infer<typeof questDifficultySchema>;

const difficultyRewards: Record<QuestDifficulty, { xp: number; gold: number }> =
  {
    trivial: { xp: 5, gold: 1 },
    easy: { xp: 10, gold: 3 },
    medium: { xp: 18, gold: 6 },
    hard: { xp: 30, gold: 10 },
  };

export function getQuestRewards(difficulty: QuestDifficulty) {
  return difficultyRewards[difficulty];
}

export function getXpForLevel(level: number) {
  return Math.max(0, Math.floor(100 * Math.pow(level, 1.5)));
}

export function applyXp(
  currentLevel: number,
  currentXp: number,
  xpAwarded: number,
) {
  let nextLevel = currentLevel;
  let nextXp = currentXp + xpAwarded;

  while (nextXp >= getXpForLevel(nextLevel)) {
    nextXp -= getXpForLevel(nextLevel);
    nextLevel += 1;
  }

  return {
    level: nextLevel,
    xp: nextXp,
    leveledUp: nextLevel > currentLevel,
  };
}

export function applyTotalXp(totalXp: number) {
  let level = 1;
  let remainingXp = Math.max(0, totalXp);

  while (remainingXp >= getXpForLevel(level)) {
    remainingXp -= getXpForLevel(level);
    level += 1;
  }

  return {
    level,
    xp: remainingXp,
  };
}

export function getDailyMissDamage(missedDailies: number) {
  return Math.max(0, missedDailies) * 8;
}

export function applyDamage(currentHealth: number, damage: number) {
  return Math.max(0, currentHealth - Math.max(0, damage));
}
