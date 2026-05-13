import { auth, currentUser } from "@clerk/nextjs/server";
import { Coins, Heart, Shield, Sparkles } from "lucide-react";

import { getCurrentQuestBoard } from "@/app/quests/actions";
import { AppShell } from "@/components/layout/app-shell";
import { CreateQuestForm } from "@/components/quests/create-quest-form";
import { QuestBoard } from "@/components/quests/quest-board";
import { CreateSkillForm } from "@/components/skills/create-skill-form";
import { SkillPanel } from "@/components/skills/skill-panel";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getXpForLevel } from "@/lib/gamification";

export default async function DashboardPage() {
  await auth.protect();
  const user = await currentUser();
  const displayName = user?.firstName ?? user?.username ?? "Adventurer";
  const { character, quests, skills } = await getCurrentQuestBoard();
  const xpNeeded = getXpForLevel(character.level);

  return (
    <AppShell>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-col gap-2">
            <p className="text-sm font-medium text-muted-foreground">
              Welcome back
            </p>
            <h1 className="text-3xl font-semibold tracking-normal">
              {displayName}&apos;s quest board
            </h1>
          </div>
          <div className="rounded-md border bg-card px-4 py-3 text-sm font-medium text-muted-foreground">
            {quests.length} active {quests.length === 1 ? "quest" : "quests"}
          </div>
        </div>

        <section className="mt-8 grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Heart className="size-4 text-destructive" aria-hidden="true" />
                Health
              </CardTitle>
            </CardHeader>
            <CardContent className="text-3xl font-semibold">
              {character.health} / {character.maxHealth}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Sparkles className="size-4 text-primary" aria-hidden="true" />
                Experience
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-semibold">
                {character.xp} / {xpNeeded} XP
              </div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full bg-primary"
                  style={{
                    width: `${Math.min(100, (character.xp / xpNeeded) * 100)}%`,
                  }}
                />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Coins className="size-4 text-primary" aria-hidden="true" />
                Gold
              </CardTitle>
            </CardHeader>
            <CardContent className="text-3xl font-semibold">
              {character.gold}
            </CardContent>
          </Card>
        </section>

        <section className="mt-4 grid gap-4 md:grid-cols-[1fr_2fr]">
          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Shield className="size-4 text-accent" aria-hidden="true" />
                  Character
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <div className="flex justify-between gap-3">
                  <span className="text-muted-foreground">Level</span>
                  <span className="font-semibold">{character.level}</span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-muted-foreground">Class</span>
                  <span className="font-semibold">
                    {character.characterClass ?? "Unchosen"}
                  </span>
                </div>
              </CardContent>
            </Card>
            <CreateSkillForm />
          </div>
          <div className="space-y-4">
            <CreateQuestForm skills={skills} />
            <SkillPanel skills={skills} />
          </div>
        </section>

        {skills.length > 0 ? (
          <section className="mt-4 grid gap-4 md:grid-cols-2">
            {skills.slice(0, 4).map((skill) => (
              <div
                key={skill.id}
                className="rounded-md border bg-card px-4 py-3"
              >
                <div className="flex items-center gap-2 font-semibold">
                  <span
                    className="size-3 rounded-full"
                    style={{ backgroundColor: skill.color }}
                    aria-hidden="true"
                  />
                  {skill.name}
                </div>
                <p className="mt-1 text-sm text-muted-foreground">
                  Level {skill.level} custom skill
                </p>
              </div>
            ))}
          </section>
        ) : null}

        <div className="mt-8">
          <QuestBoard quests={quests} skills={skills} />
        </div>
      </main>
    </AppShell>
  );
}
