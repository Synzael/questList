import { describe, expect, it } from "vitest";

import {
  applySkillTotalXp,
  getSkillRouteXp,
  getSkillXpForLevel,
} from "./skills";

describe("skills", () => {
  it("requires more XP at higher skill levels", () => {
    expect(getSkillXpForLevel(4)).toBeGreaterThan(getSkillXpForLevel(1));
  });

  it("derives skill progress from total XP", () => {
    expect(applySkillTotalXp(80)).toEqual({ level: 2, xp: 5 });
  });

  it("routes weighted quest XP into skills", () => {
    expect(getSkillRouteXp(30, 100)).toBe(30);
    expect(getSkillRouteXp(30, 50)).toBe(15);
    expect(getSkillRouteXp(30, 150)).toBe(30);
  });
});
