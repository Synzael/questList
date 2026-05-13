import { describe, expect, it } from "vitest";

import { applyTotalXp, applyXpGain, statPointsSpent, totalStatPointsEarned, xpForLevel } from "./leveling";

describe("xpForLevel", () => {
  it("returns the spec formula: floor(n² × 25 + n × 75)", () => {
    expect(xpForLevel(1)).toBe(100);   // 1*25 + 1*75
    expect(xpForLevel(2)).toBe(250);   // 4*25 + 2*75
    expect(xpForLevel(5)).toBe(1000);  // 25*25 + 5*75
    expect(xpForLevel(10)).toBe(3250); // 100*25 + 10*75
  });

  it("is always at least 1", () => {
    expect(xpForLevel(0)).toBeGreaterThanOrEqual(1);
  });

  it("strictly increases with level", () => {
    for (let n = 1; n < 20; n++) {
      expect(xpForLevel(n + 1)).toBeGreaterThan(xpForLevel(n));
    }
  });
});

describe("applyTotalXp", () => {
  it("starts at level 1 with 0 XP when total is 0", () => {
    expect(applyTotalXp(0)).toEqual({ level: 1, xp: 0 });
  });

  it("advances to level 2 after earning xpForLevel(1) XP", () => {
    const { level } = applyTotalXp(xpForLevel(1));
    expect(level).toBe(2);
  });

  it("remainder after level-up is correct", () => {
    const extra = 42;
    const { level, xp } = applyTotalXp(xpForLevel(1) + extra);
    expect(level).toBe(2);
    expect(xp).toBe(extra);
  });

  it("handles large XP totals without infinite loop", () => {
    const result = applyTotalXp(1_000_000);
    expect(result.level).toBeGreaterThan(10);
    expect(result.xp).toBeGreaterThanOrEqual(0);
  });
});

describe("applyXpGain", () => {
  it("detects level-up correctly", () => {
    const { leveledUp, level } = applyXpGain(1, 90, 15);
    expect(leveledUp).toBe(true);
    expect(level).toBe(2);
  });

  it("no level-up when XP stays below threshold", () => {
    const { leveledUp } = applyXpGain(1, 50, 10);
    expect(leveledUp).toBe(false);
  });

  it("reports levelsGained for multi-level jumps", () => {
    const { levelsGained } = applyXpGain(1, 0, 10_000);
    expect(levelsGained).toBeGreaterThan(1);
  });
});

describe("stat point budget", () => {
  it("earns 0 points before class is selected", () => {
    expect(totalStatPointsEarned(15, false)).toBe(0);
  });

  it("earns 0 points at exactly the unlock level", () => {
    expect(totalStatPointsEarned(10, true)).toBe(0);
  });

  it("earns 1 point per level beyond the unlock level", () => {
    expect(totalStatPointsEarned(12, true)).toBe(2);
    expect(totalStatPointsEarned(15, true)).toBe(5);
  });

  it("calculates spent stat points correctly", () => {
    expect(
      statPointsSpent({ strength: 3, intelligence: 1, constitution: 2, perception: 0 }),
    ).toBe(6);
  });
});
