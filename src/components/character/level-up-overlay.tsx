"use client";

import { useTransition } from "react";

import { acknowledgeLevelUpAction } from "@/app/character/actions";
import { Button } from "@/components/ui/button";
import type { Character } from "@/db/schema";
import { CLASS_UNLOCK_LEVEL } from "@/lib/balance";

interface LevelUpOverlayProps {
  character: Character;
}

export function LevelUpOverlay({ character }: LevelUpOverlayProps) {
  const [isPending, startTransition] = useTransition();

  const handleDismiss = () => {
    startTransition(async () => {
      await acknowledgeLevelUpAction();
    });
  };

  const unlockedClass = character.level === CLASS_UNLOCK_LEVEL && !character.characterClass;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Level up!"
    >
      {/* Animated rings — hidden when prefers-reduced-motion */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center motion-safe:animate-ping">
        <div className="size-64 rounded-full border-4 border-primary/20" />
      </div>
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <div className="size-48 rounded-full border-2 border-primary/30 motion-safe:animate-pulse" />
      </div>

      <div className="relative flex max-w-sm flex-col items-center gap-4 rounded-2xl border bg-card px-8 py-10 text-center shadow-2xl">
        {/* Star burst */}
        <div className="text-6xl motion-safe:animate-bounce" aria-hidden="true">⭐</div>

        <div>
          <p className="text-sm font-medium uppercase tracking-widest text-primary">
            Level Up!
          </p>
          <h2 className="mt-1 text-4xl font-bold">Level {character.level}</h2>
        </div>

        <p className="text-sm text-muted-foreground">
          {unlockedClass
            ? "You've reached level 10 — choose your class below to unlock stat points and class skills!"
            : character.characterClass
              ? "You earned a stat point. Invest it wisely."
              : "Keep completing tasks to grow stronger."}
        </p>

        <Button onClick={handleDismiss} disabled={isPending} className="mt-2 w-full">
          {isPending ? "…" : "Keep going!"}
        </Button>
      </div>
    </div>
  );
}
