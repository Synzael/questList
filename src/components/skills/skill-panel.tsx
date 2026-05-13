import { Archive, Sparkles } from "lucide-react";

import { archiveSkill } from "@/app/skills/actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Skill } from "@/db/schema";
import { getSkillXpForLevel } from "@/lib/skills";

export function SkillPanel({ skills }: { skills: Skill[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Sparkles className="size-4 text-primary" aria-hidden="true" />
          Skills
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {skills.length === 0 ? (
          <p className="rounded-md border bg-background px-4 py-6 text-sm text-muted-foreground">
            Create a skill, then route quest XP into it.
          </p>
        ) : (
          skills.map((skill) => <SkillRow key={skill.id} skill={skill} />)
        )}
      </CardContent>
    </Card>
  );
}

function SkillRow({ skill }: { skill: Skill }) {
  const xpNeeded = getSkillXpForLevel(skill.level);
  const progress = Math.min(100, (skill.xp / xpNeeded) * 100);

  return (
    <article className="rounded-md border bg-background p-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span
              className="size-3 rounded-full"
              style={{ backgroundColor: skill.color }}
              aria-hidden="true"
            />
            <h3 className="break-words font-semibold">{skill.name}</h3>
          </div>
          <p className="mt-1 text-xs font-medium text-muted-foreground">
            Level {skill.level} · {skill.xp} / {xpNeeded} XP
          </p>
        </div>
        <form action={archiveSkill}>
          <input type="hidden" name="skillId" value={skill.id} />
          <Button
            type="submit"
            size="sm"
            variant="outline"
            aria-label={`Archive ${skill.name}`}
          >
            <Archive className="size-4" aria-hidden="true" />
          </Button>
        </form>
      </div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted">
        <div
          className="h-full"
          style={{ width: `${progress}%`, backgroundColor: skill.color }}
        />
      </div>
    </article>
  );
}
