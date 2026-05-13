import { describe, expect, it } from "vitest";

import {
  applyDamage,
  applyTotalXp,
  applyXp,
  getDailyMissDamage,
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
