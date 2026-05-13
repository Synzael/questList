import { describe, expect, it } from "vitest";

import {
  isDailyDue,
  updateStreakAfterComplete,
  updateStreakAfterMiss,
} from "./schedule";

const MONDAY = new Date("2025-01-06T12:00:00Z"); // UTC Monday (day 1)
const WEDNESDAY = new Date("2025-01-08T12:00:00Z"); // UTC Wednesday (day 3)
const SUNDAY = new Date("2025-01-05T12:00:00Z"); // UTC Sunday (day 0)

describe("isDailyDue", () => {
  it("daily schedule is always due", () => {
    expect(isDailyDue("daily", null, null, MONDAY)).toBe(true);
    expect(isDailyDue("daily", null, null, SUNDAY)).toBe(true);
  });

  it("weekly schedule is due on configured days only", () => {
    const config = { daysOfWeek: [1, 3] }; // Mon, Wed
    expect(isDailyDue("weekly", config, null, MONDAY)).toBe(true);
    expect(isDailyDue("weekly", config, null, WEDNESDAY)).toBe(true);
    expect(isDailyDue("weekly", config, null, SUNDAY)).toBe(false);
  });

  it("weekly schedule defaults to Monday when no config", () => {
    expect(isDailyDue("weekly", null, null, MONDAY)).toBe(true);
    expect(isDailyDue("weekly", null, null, WEDNESDAY)).toBe(false);
  });

  it("every_n_days is due when enough days have passed", () => {
    const config = { everyN: 3 };
    const lastCompleted = new Date("2025-01-03T12:00:00Z");
    // Jan 3 → Jan 6 = 3 days → due
    expect(isDailyDue("every_n_days", config, lastCompleted, MONDAY)).toBe(
      true,
    );
    // Jan 3 → Jan 5 = 2 days → not due yet
    expect(isDailyDue("every_n_days", config, lastCompleted, SUNDAY)).toBe(
      false,
    );
  });

  it("every_n_days is due when never completed before", () => {
    expect(isDailyDue("every_n_days", { everyN: 7 }, null, MONDAY)).toBe(true);
  });

  it("unknown schedule type defaults to due", () => {
    expect(isDailyDue("unknown_type", null, null, MONDAY)).toBe(true);
  });
});

describe("streak tracking", () => {
  it("increments streak on completion", () => {
    expect(updateStreakAfterComplete(4, 4)).toEqual({
      streak: 5,
      longestStreak: 5,
    });
  });

  it("updates longest streak when current exceeds it", () => {
    expect(updateStreakAfterComplete(9, 7)).toEqual({
      streak: 10,
      longestStreak: 10,
    });
  });

  it("preserves longest streak when it stays higher", () => {
    expect(updateStreakAfterComplete(3, 20)).toEqual({
      streak: 4,
      longestStreak: 20,
    });
  });

  it("resets streak to 0 on miss, preserving longest", () => {
    expect(updateStreakAfterMiss(12, 15)).toEqual({
      streak: 0,
      longestStreak: 15,
    });
  });
});
