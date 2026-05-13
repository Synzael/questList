import { auth, currentUser } from "@clerk/nextjs/server";
import { Coins, Heart, Sparkles } from "lucide-react";

import { getCurrentQuestBoard } from "@/app/quests/actions";
import { AppShell } from "@/components/layout/app-shell";
import { TaskBoard } from "@/components/tasks/task-board";
import { CreateSkillForm } from "@/components/skills/create-skill-form";
import { SkillPanel } from "@/components/skills/skill-panel";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getXpForLevel } from "@/lib/gamification";

export default async function DashboardPage() {
  await auth.protect();
  const user = await currentUser();
  const displayName = user?.firstName ?? user?.username ?? "Adventurer";
  const { character, quests, skills, tags } = await getCurrentQuestBoard();
  const xpNeeded = getXpForLevel(character.level);
  const xpPercent = Math.min(100, (character.xp / xpNeeded) * 100);
  const hpPercent = Math.min(100, (character.health / character.maxHealth) * 100);

  return (
    <AppShell>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        {/* Page header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-medium text-muted-foreground">Welcome back</p>
            <h1 className="text-3xl font-semibold tracking-normal">
              {displayName}&apos;s quest board
            </h1>
          </div>
          <div className="rounded-md border bg-card px-4 py-2.5 text-sm font-medium text-muted-foreground">
            {quests.length} active {quests.length === 1 ? "task" : "tasks"}
          </div>
        </div>

        {/* Character stats */}
        <section className="mt-6 grid gap-4 md:grid-cols-3" aria-label="Character stats">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                <Heart className="size-4 text-destructive" aria-hidden="true" />
                Health
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-semibold">
                {character.health}
                <span className="text-base font-normal text-muted-foreground">
                  /{character.maxHealth}
                </span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full bg-destructive transition-all"
                  style={{ width: `${hpPercent}%` }}
                  role="progressbar"
                  aria-valuenow={character.health}
                  aria-valuemax={character.maxHealth}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                <Sparkles className="size-4 text-primary" aria-hidden="true" />
                Experience · Lv {character.level}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-semibold">
                {character.xp}
                <span className="text-base font-normal text-muted-foreground">
                  /{xpNeeded} XP
                </span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full bg-primary transition-all"
                  style={{ width: `${xpPercent}%` }}
                  role="progressbar"
                  aria-valuenow={character.xp}
                  aria-valuemax={xpNeeded}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                <Coins className="size-4 text-amber-500" aria-hidden="true" />
                Gold
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-semibold">{character.gold}</div>
            </CardContent>
          </Card>
        </section>

        {/* Skills sidebar + task board */}
        <div className="mt-6 grid gap-6 lg:grid-cols-[280px_1fr]">
          <aside className="space-y-4" aria-label="Skills">
            <CreateSkillForm />
            <SkillPanel skills={skills} />
          </aside>

          <section aria-label="Tasks">
            <TaskBoard quests={quests} skills={skills} tags={tags} />
          </section>
        </div>
      </main>
    </AppShell>
  );
}
