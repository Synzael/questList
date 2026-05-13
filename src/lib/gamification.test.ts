import { describe, expect, it } from "vitest";

import { JITTER_MAX, JITTER_MIN, STREAK_BONUS_CAP } from "./balance";
import {
  applyDamage,
  applyTotalXp,
  applyXp,
  getDailyMissDamage,
  getHabitClickRewards,
  getHabitNegativeDamage,
  getQuestRewards,
  getQuestRewardsWithJitter,
  getXpForLevel,
} from "./gamification";

// Deterministic rand helpers for seeded tests
const randMin = () => 0;   // jitter = JITTER_MIN
const randMax = () => 1;   // jitter = JITTER_MAX
const randMid = () => 0.5; // jitter = midpoint

describe("gamification", () => {
  it("awards larger rewards for harder quests", () => {
    expect(getQuestRewards("hard").xp).toBeGreaterThan(
      getQuestRewards("easy").xp,
    );
    expect(getQuestRewards("hard").gold).toBeGreaterThan(
      getQuestRewards("easy").gold,
    );
  });

  it("increases XP required as levels climb", () => {
    expect(getXpForLevel(5)).toBeGreaterThan(getXpForLevel(2));
  });

  it("levels up when enough XP is awarded", () => {
    expect(applyXp(1, 95, 10)).toEqual({
      level: 2,
      xp: 5,
      leveledUp: true,
      levelsGained: 1,
    });
  });

  it("derives level progress from total XP", () => {
    expect(applyTotalXp(105)).toEqual({ level: 2, xp: 5 });
  });

  it("calculates missed daily damage without going negative", () => {
    expect(getDailyMissDamage(3)).toBe(24);
    expect(getDailyMissDamage(-1)).toBe(0);
  });

  it("clamps damage at zero health", () => {
    expect(applyDamage(10, 24)).toBe(0);
  });
});

describe("habit click rewards", () => {
  it("first click gives full base reward at mid jitter", () => {
    const first = getHabitClickRewards(0, "hard", randMid);
    // base 30 XP × 1.0 factor × 1.0 jitter (mid of 0.8–1.2 = 1.0)
    expect(first.xp).toBe(30);
    expect(first.gold).toBe(10);
  });

  it("reward diminishes with each click", () => {
    const first = getHabitClickRewards(0, "medium", randMid);
    const tenth = getHabitClickRewards(9, "medium", randMid);
    expect(tenth.xp).toBeLessThan(first.xp);
  });

  it("always awards at least 1 XP", () => {
    const many = getHabitClickRewards(100, "trivial");
    expect(many.xp).toBeGreaterThanOrEqual(1);
  });

  it("negative click deals diminishing damage", () => {
    const firstDmg = getHabitNegativeDamage(0, "hard");
    const tenthDmg = getHabitNegativeDamage(9, "hard");
    expect(firstDmg).toBeGreaterThan(0);
    expect(tenthDmg).toBeLessThan(firstDmg);
  });

  it("negative damage is at least 1", () => {
    expect(getHabitNegativeDamage(100, "trivial")).toBeGreaterThanOrEqual(1);
  });
});

describe("quest rewards with jitter", () => {
  it("jitter stays within [JITTER_MIN, JITTER_MAX] range", () => {
    const base = getQuestRewards("hard").xp; // 30
    const low  = getQuestRewardsWithJitter("hard", 0, randMin).xp;
    const high = getQuestRewardsWithJitter("hard", 0, randMax).xp;
    expect(low).toBe(Math.round(base * JITTER_MIN));
    expect(high).toBe(Math.round(base * JITTER_MAX));
  });

  it("streak bonus increases XP up to the cap", () => {
    const noStreak  = getQuestRewardsWithJitter("medium", 0,   randMid).xp;
    const midStreak = getQuestRewardsWithJitter("medium", 5,   randMid).xp;
    const capStreak = getQuestRewardsWithJitter("medium", 100, randMid).xp;
    expect(midStreak).toBeGreaterThan(noStreak);
    // 100-day streak should equal cap (50% bonus)
    const base = getQuestRewards("medium").xp;
    expect(capStreak).toBe(Math.round(base * 1.0 * (1 + STREAK_BONUS_CAP)));
  });

  it("always awards at least 1 XP", () => {
    expect(getQuestRewardsWithJitter("trivial", 0, randMin).xp).toBeGreaterThanOrEqual(1);
  });

  it("gold is never negative", () => {
    expect(getQuestRewardsWithJitter("trivial", 0, randMin).gold).toBeGreaterThanOrEqual(0);
  });
});
