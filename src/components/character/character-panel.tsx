"use client";

import { useState } from "react";

import type { AvatarConfig, AvatarConfigRow, Character } from "@/db/schema";
import { CLASSES, CLASS_UNLOCK_LEVEL } from "@/lib/balance";
import { xpForLevel } from "@/lib/leveling";

import { Avatar } from "./avatar";
import { AvatarEditor } from "./avatar-editor";
import { ClassSelector } from "./class-selector";
import { ClassSkillsPanel } from "./class-skills-panel";
import { StatAllocator } from "./stat-allocator";

const DEFAULT_AVATAR: AvatarConfig = {
  hair: 0,
  skinTone: 2,
  eyeStyle: 0,
  outfitId: 0,
  hasWheelchair: false,
};

interface CharacterPanelProps {
  character: Character;
  avatar: AvatarConfigRow | null;
}

function StatRow({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex items-center justify-between text-xs">
      <span className="font-semibold text-muted-foreground">{label}</span>
      <span className="tabular-nums">{value}</span>
    </div>
  );
}

function ProgressBar({
  value,
  max,
  color,
  label,
}: {
  value: number;
  max: number;
  color: string;
  label: string;
}) {
  const pct = Math.min(100, max > 0 ? (value / max) * 100 : 0);
  return (
    <div>
      <div className="mb-0.5 flex items-center justify-between text-xs">
        <span className="text-muted-foreground">{label}</span>
        <span className="tabular-nums text-muted-foreground">
          {value}/{max}
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-muted">
        <div
          className={`h-full transition-all ${color}`}
          style={{ width: `${pct}%` }}
          role="progressbar"
          aria-valuenow={value}
          aria-valuemax={max}
          aria-label={label}
        />
      </div>
    </div>
  );
}

export function CharacterPanel({ character, avatar }: CharacterPanelProps) {
  const [avatarEditorOpen, setAvatarEditorOpen] = useState(false);
  const [classSelectorOpen, setClassSelectorOpen] = useState(false);

  const avatarConfig: AvatarConfig = avatar
    ? {
        hair: avatar.hair,
        skinTone: avatar.skinTone,
        eyeStyle: avatar.eyeStyle,
        outfitId: avatar.outfitId,
        hasWheelchair: avatar.hasWheelchair,
      }
    : DEFAULT_AVATAR;

  const xpNeeded = xpForLevel(character.level);
  const classInfo = character.characterClass
    ? CLASSES[character.characterClass as keyof typeof CLASSES]
    : null;
  const canChooseClass =
    character.level >= CLASS_UNLOCK_LEVEL && !character.characterClass;

  return (
    <div className="space-y-4 rounded-xl border bg-card p-4 shadow-sm">
      {/* Avatar + identity */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => setAvatarEditorOpen(true)}
          className="shrink-0 overflow-hidden rounded-full border-2 border-muted transition-colors hover:border-primary"
          aria-label="Edit avatar"
          title="Edit avatar"
        >
          <Avatar config={avatarConfig} size={64} aria-hidden />
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <span className="text-sm font-bold">Lv {character.level}</span>
            {classInfo ? (
              <span className="rounded bg-primary/10 px-1.5 py-0.5 text-xs font-semibold text-primary">
                {classInfo.label}
              </span>
            ) : canChooseClass ? (
              <button
                onClick={() => setClassSelectorOpen(true)}
                className="rounded bg-amber-100 px-1.5 py-0.5 text-xs font-semibold text-amber-700 transition-colors hover:bg-amber-200 dark:bg-amber-900/40 dark:text-amber-400"
              >
                Choose class!
              </button>
            ) : null}
          </div>

          <div className="mt-1.5 space-y-1">
            <ProgressBar
              value={character.health}
              max={character.maxHealth}
              color="bg-destructive"
              label="HP"
            />
            {character.characterClass ? (
              <ProgressBar
                value={character.mp}
                max={character.maxMp}
                color="bg-blue-500"
                label="MP"
              />
            ) : null}
            <ProgressBar
              value={character.xp}
              max={xpNeeded}
              color="bg-primary"
              label="XP"
            />
          </div>
        </div>
      </div>

      {/* Currency */}
      <div className="flex gap-3 border-t pt-3">
        <div className="flex items-center gap-1 text-sm">
          <span className="text-amber-500" aria-hidden="true">🪙</span>
          <span className="font-semibold tabular-nums">{character.gold}</span>
          <span className="text-xs text-muted-foreground">gold</span>
        </div>
        <div className="flex items-center gap-1 text-sm">
          <span aria-hidden="true">💎</span>
          <span className="font-semibold tabular-nums">{character.gems}</span>
          <span className="text-xs text-muted-foreground">gems</span>
        </div>
      </div>

      {/* Stats */}
      {character.characterClass ? (
        <div className="space-y-1 border-t pt-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Stats
          </p>
          <StatRow label="STR" value={character.strength} />
          <StatRow label="INT" value={character.intelligence} />
          <StatRow label="CON" value={character.constitution} />
          <StatRow label="PER" value={character.perception} />
        </div>
      ) : null}

      {/* Stat allocation */}
      <StatAllocator character={character} />

      {/* Class skills */}
      {character.characterClass ? (
        <div className="border-t pt-3">
          <ClassSkillsPanel character={character} />
        </div>
      ) : null}

      {/* Modals */}
      <AvatarEditor
        open={avatarEditorOpen}
        onClose={() => setAvatarEditorOpen(false)}
        current={avatar}
      />
      <ClassSelector
        open={classSelectorOpen}
        onClose={() => setClassSelectorOpen(false)}
      />
    </div>
  );
}
