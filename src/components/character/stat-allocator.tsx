"use client";

import { useTransition } from "react";

import { allocateStatAction } from "@/app/character/actions";
import type { Character } from "@/db/schema";
import { statPointsSpent, totalStatPointsEarned } from "@/lib/leveling";

type Stat = "strength" | "intelligence" | "constitution" | "perception";

const STAT_INFO: Record<Stat, { label: string; icon: string; hint: string }> = {
  strength:     { label: "STR", icon: "⚔️", hint: "Boosts XP from tasks" },
  intelligence: { label: "INT", icon: "🔮", hint: "Grows your MP pool" },
  constitution: { label: "CON", icon: "🛡️", hint: "Grows your HP pool" },
  perception:   { label: "PER", icon: "👁️", hint: "Improves drop rates" },
};

interface StatAllocatorProps {
  character: Character;
}

export function StatAllocator({ character }: StatAllocatorProps) {
  const [isPending, startTransition] = useTransition();

  const earned = totalStatPointsEarned(character.level, !!character.characterClass);
  const spent = statPointsSpent(character);
  const available = earned - spent;

  if (!character.characterClass || available <= 0) return null;

  const handleAllocate = (stat: Stat) => {
    startTransition(async () => {
      await allocateStatAction(stat);
    });
  };

  return (
    <div className="rounded-lg border border-primary/40 bg-primary/5 p-3">
      <p className="mb-2 text-xs font-semibold text-primary">
        {available} stat {available === 1 ? "point" : "points"} available
      </p>
      <div className="grid grid-cols-2 gap-1.5">
        {(Object.entries(STAT_INFO) as [Stat, (typeof STAT_INFO)[Stat]][]).map(([stat, info]) => (
          <button
            key={stat}
            onClick={() => handleAllocate(stat)}
            disabled={isPending}
            className="flex items-center gap-1.5 rounded-md border bg-background px-2 py-1.5 text-left text-xs transition-colors hover:border-primary hover:bg-primary/5 disabled:opacity-50"
            title={info.hint}
          >
            <span aria-hidden="true">{info.icon}</span>
            <span className="font-semibold">{info.label}</span>
            <span className="ml-auto tabular-nums text-muted-foreground">
              {character[stat]}
            </span>
            <span className="text-primary">+</span>
          </button>
        ))}
      </div>
    </div>
  );
}
