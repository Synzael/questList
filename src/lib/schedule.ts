import type { ScheduleConfig } from "@/db/schema";

export type ScheduleType = "daily" | "weekly" | "every_n_days";

export function isDailyDue(
  scheduleType: string,
  scheduleConfig: ScheduleConfig | null | undefined,
  lastCompletedAt: Date | null,
  now: Date,
): boolean {
  if (scheduleType === "daily") return true;

  if (scheduleType === "weekly") {
    const daysOfWeek = scheduleConfig?.daysOfWeek ?? [1];
    return daysOfWeek.includes(now.getUTCDay());
  }

  if (scheduleType === "every_n_days") {
    const n = scheduleConfig?.everyN ?? 1;
    if (!lastCompletedAt) return true;
    const msSinceLast = now.getTime() - lastCompletedAt.getTime();
    const daysSinceLast = Math.floor(msSinceLast / (1000 * 60 * 60 * 24));
    return daysSinceLast >= n;
  }

  return true;
}

export function updateStreakAfterMiss(
  currentStreak: number,
  longestStreak: number,
): { streak: number; longestStreak: number } {
  return { streak: 0, longestStreak };
}

export function updateStreakAfterComplete(
  currentStreak: number,
  longestStreak: number,
): { streak: number; longestStreak: number } {
  const newStreak = currentStreak + 1;
  return {
    streak: newStreak,
    longestStreak: Math.max(longestStreak, newStreak),
  };
}
