/**
 * leveling.ts — character XP progression.
 *
 * Formula from spec: xpForLevel(n) = floor(n² × 25 + n × 75)
 * This gives a soft exponential curve:
 *   Lv 1 → 100 XP   Lv 5  → 1 000 XP
 *   Lv 10 → 3 250 XP  Lv 20 → 11 500 XP
 *
 * Change only this file to re-tune the progression curve.
 */

import { STAT_POINTS_PER_LEVEL, CLASS_UNLOCK_LEVEL } from "@/lib/balance";

/** XP required to advance from level `n` to level `n+1`. */
export function xpForLevel(n: number): number {
  return Math.max(1, Math.floor(n * n * 25 + n * 75));
}

/** Derive level and XP remainder from a lifetime total XP value. */
export function applyTotalXp(totalXp: number): { level: number; xp: number } {
  let level = 1;
  let remaining = Math.max(0, totalXp);

  while (remaining >= xpForLevel(level)) {
    remaining -= xpForLevel(level);
    level += 1;
  }

  return { level, xp: remaining };
}

/** Apply an XP award to a current level+xp, returning new values and whether a level-up occurred. */
export function applyXpGain(
  currentLevel: number,
  currentXp: number,
  xpAwarded: number,
): { level: number; xp: number; leveledUp: boolean; levelsGained: number } {
  let level = currentLevel;
  let xp = currentXp + xpAwarded;
  const startLevel = currentLevel;

  while (xp >= xpForLevel(level)) {
    xp -= xpForLevel(level);
    level += 1;
  }

  return { level, xp, leveledUp: level > startLevel, levelsGained: level - startLevel };
}

/**
 * How many stat points a character should have earned by their current level.
 * Points are only granted from the level after class selection onward.
 */
export function totalStatPointsEarned(level: number, hasClass: boolean): number {
  if (!hasClass || level <= CLASS_UNLOCK_LEVEL) return 0;
  return (level - CLASS_UNLOCK_LEVEL) * STAT_POINTS_PER_LEVEL;
}

/** Stat points already spent = sum of all stat values. */
export function statPointsSpent(character: {
  strength: number;
  intelligence: number;
  constitution: number;
  perception: number;
}): number {
  return (
    character.strength +
    character.intelligence +
    character.constitution +
    character.perception
  );
}
