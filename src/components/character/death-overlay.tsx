"use client";

import { useTransition } from "react";

import { acknowledgeDeathAction } from "@/app/character/actions";
import { Button } from "@/components/ui/button";
import type { Character } from "@/db/schema";

interface DeathOverlayProps {
  character: Character;
}

export function DeathOverlay({ character }: DeathOverlayProps) {
  const [isPending, startTransition] = useTransition();

  const handleRise = () => {
    startTransition(async () => {
      await acknowledgeDeathAction();
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="You fell in battle"
    >
      <div className="relative flex max-w-sm flex-col items-center gap-5 rounded-2xl border border-muted bg-card px-8 py-10 text-center shadow-2xl">
        <div className="text-5xl" aria-hidden="true">🌑</div>

        <div>
          <p className="text-sm font-medium uppercase tracking-widest text-muted-foreground">
            You fell in battle
          </p>
          <h2 className="mt-1 text-3xl font-bold">Rest, brave one.</h2>
        </div>

        <div className="w-full rounded-lg bg-muted/50 p-4 text-sm text-muted-foreground">
          <p>Every hero falls sometimes.</p>
          <ul className="mt-2 space-y-1 text-left">
            <li className="flex items-center gap-2">
              <span className="text-destructive">−</span>
              Dropped to level {character.level}
            </li>
            <li className="flex items-center gap-2">
              <span className="text-destructive">−</span>
              Lost all gold
            </li>
            <li className="flex items-center gap-2">
              <span className="text-emerald-500">+</span>
              HP fully restored
            </li>
          </ul>
        </div>

        {character.deathCount > 1 ? (
          <p className="text-xs text-muted-foreground">
            You have fallen {character.deathCount} times. Each time, you rose again.
          </p>
        ) : null}

        <Button onClick={handleRise} disabled={isPending} className="w-full">
          {isPending ? "…" : "Rise again"}
        </Button>
      </div>
    </div>
  );
}
