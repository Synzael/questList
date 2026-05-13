import { describe, expect, it } from "vitest";

import { applyXp, getQuestRewards, getXpForLevel } from "./gamification";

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
});
