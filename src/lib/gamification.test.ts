import { describe, expect, it } from "vitest";

import {
  applyDamage,
  applyTotalXp,
  applyXp,
  getDailyMissDamage,
  getHabitClickRewards,
  getHabitNegativeDamage,
  getQuestRewards,
  getXpForLevel,
} from "./gamification";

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
  it("first click gives full reward", () => {
    const first = getHabitClickRewards(0, "hard");
    expect(first.xp).toBe(30);
    expect(first.gold).toBe(10);
  });

  it("reward diminishes with each click", () => {
    const first = getHabitClickRewards(0, "medium");
    const tenth = getHabitClickRewards(9, "medium");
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
