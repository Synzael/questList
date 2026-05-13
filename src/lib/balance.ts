/**
 * balance.ts — all tunable game constants in one place.
 *
 * Change numbers here to re-balance without hunting through logic files.
 */

import type { QuestDifficulty } from "@/lib/gamification";

// ─── XP / Gold rewards ────────────────────────────────────────────────────────

export const BASE_REWARDS: Record<QuestDifficulty, { xp: number; gold: number }> = {
  trivial: { xp: 5,  gold: 1  },
  easy:    { xp: 10, gold: 3  },
  medium:  { xp: 18, gold: 6  },
  hard:    { xp: 30, gold: 10 },
};

// Task reward jitter: each award is multiplied by a random factor in this range.
export const JITTER_MIN = 0.8;
export const JITTER_MAX = 1.2;

// Daily streak bonus: +5% XP per consecutive day, capped at +50%.
export const STREAK_BONUS_PER_DAY = 0.05;
export const STREAK_BONUS_CAP     = 0.50;

// ─── Habit click diminishing returns ─────────────────────────────────────────

// factor = 1 / (1 + ln(1 + clickCount))
// Negative habit click damage as fraction of base XP.
export const HABIT_DAMAGE_FRACTION = 0.5;

// ─── Daily miss damage ────────────────────────────────────────────────────────

export const MISS_DAMAGE_BY_DIFFICULTY: Record<QuestDifficulty, number> = {
  trivial: 3,
  easy:    6,
  medium:  10,
  hard:    15,
};

// ─── Character stats ──────────────────────────────────────────────────────────

export const STARTING_HP  = 50;
export const STARTING_MP  = 50;
export const HP_PER_CON   = 5;   // +HP per constitution point
export const MP_PER_INT   = 5;   // +MP per intelligence point

// ─── Classes ──────────────────────────────────────────────────────────────────

export const CLASSES = {
  warrior: { label: "Warrior", stat: "strength",     description: "Masters of brute force. Strength boosts task XP." },
  mage:    { label: "Mage",    stat: "intelligence",  description: "Scholars of the arcane. Intelligence grows your MP pool." },
  rogue:   { label: "Rogue",   stat: "perception",    description: "Quick and perceptive. Perception improves drop rates." },
  healer:  { label: "Healer",  stat: "constitution",  description: "Stalwart protectors. Constitution grows your HP pool." },
} as const;

export type ClassKey = keyof typeof CLASSES;

export const CLASS_UNLOCK_LEVEL = 10;
export const STAT_POINTS_PER_LEVEL = 1; // awarded each level after class selection

// ─── Class skills ─────────────────────────────────────────────────────────────

export const CLASS_SKILLS = {
  iron_will: {
    classKey: "warrior" as ClassKey,
    label: "Iron Will",
    description: "Your next task completion awards 50% bonus XP.",
    mpCost: 20,
    unlockLevel: 11,
    // Effect is applied as activeClassSkill flag on the character
    effectType: "next_task_xp_bonus" as const,
    effectValue: 0.5,
  },
  arcane_focus: {
    classKey: "mage" as ClassKey,
    label: "Arcane Focus",
    description: "Meditate and restore 30 MP.",
    mpCost: 0,
    unlockLevel: 11,
    effectType: "restore_mp" as const,
    effectValue: 30,
  },
  lucky_draw: {
    classKey: "rogue" as ClassKey,
    label: "Lucky Draw",
    description: "A quick score nets you 30 gold.",
    mpCost: 10,
    unlockLevel: 11,
    effectType: "gain_gold" as const,
    effectValue: 30,
  },
  mend: {
    classKey: "healer" as ClassKey,
    label: "Mend",
    description: "Restore 30 HP.",
    mpCost: 25,
    unlockLevel: 11,
    effectType: "restore_hp" as const,
    effectValue: 30,
  },
} as const;

export type ClassSkillKey = keyof typeof CLASS_SKILLS;
export type ClassSkill = (typeof CLASS_SKILLS)[ClassSkillKey];
