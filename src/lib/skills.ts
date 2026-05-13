export function getSkillXpForLevel(level: number) {
  return Math.max(0, Math.floor(75 * Math.pow(level, 1.45)));
}

export function applySkillTotalXp(totalXp: number) {
  let level = 1;
  let remainingXp = Math.max(0, totalXp);

  while (remainingXp >= getSkillXpForLevel(level)) {
    remainingXp -= getSkillXpForLevel(level);
    level += 1;
  }

  return {
    level,
    xp: remainingXp,
  };
}

export function getSkillRouteXp(questXp: number, weight: number) {
  const safeWeight = Math.min(100, Math.max(0, weight));
  return Math.floor((questXp * safeWeight) / 100);
}
