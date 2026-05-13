"use client";

import { useTransition } from "react";

import { useClassSkillAction } from "@/app/character/actions";
import type { Character } from "@/db/schema";
import { CLASS_SKILLS, type ClassSkillKey } from "@/lib/balance";

interface ClassSkillsPanelProps {
  character: Character;
}

export function ClassSkillsPanel({ character }: ClassSkillsPanelProps) {
  const [isPending, startTransition] = useTransition();

  if (!character.characterClass) return null;

  const availableSkills = (
    Object.entries(CLASS_SKILLS) as [ClassSkillKey, (typeof CLASS_SKILLS)[ClassSkillKey]][]
  ).filter(
    ([, skill]) =>
      skill.classKey === character.characterClass &&
      character.level >= skill.unlockLevel,
  );

  if (availableSkills.length === 0) return null;

  const handleUse = (key: ClassSkillKey) => {
    startTransition(async () => {
      await useClassSkillAction(key);
    });
  };

  return (
    <div className="space-y-1.5">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        Class Skills
      </p>
      {availableSkills.map(([key, skill]) => {
        const isActive = character.activeClassSkill === key;
        const canAfford = character.mp >= skill.mpCost;

        return (
          <button
            key={key}
            onClick={() => handleUse(key)}
            disabled={isPending || !canAfford || isActive}
            className={`flex w-full items-start gap-2 rounded-md border px-3 py-2 text-left text-xs transition-colors disabled:opacity-50 ${
              isActive
                ? "border-primary bg-primary/10 text-primary"
                : "hover:border-primary/40 hover:bg-muted/50"
            }`}
            title={canAfford ? undefined : "Not enough MP"}
          >
            <span className="flex-1">
              <span className="font-semibold">{skill.label}</span>
              {isActive ? (
                <span className="ml-1 rounded bg-primary/20 px-1 text-primary">Active</span>
              ) : null}
              <br />
              <span className="text-muted-foreground">{skill.description}</span>
            </span>
            {skill.mpCost > 0 ? (
              <span className="shrink-0 rounded bg-blue-100 px-1.5 py-0.5 font-semibold text-blue-700 dark:bg-blue-900/40 dark:text-blue-400">
                {skill.mpCost} MP
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
