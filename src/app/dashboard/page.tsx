import { auth, currentUser } from "@clerk/nextjs/server";

import { getCurrentQuestBoard } from "@/app/quests/actions";
import { CharacterPanel } from "@/components/character/character-panel";
import { DeathOverlay } from "@/components/character/death-overlay";
import { LevelUpOverlay } from "@/components/character/level-up-overlay";
import { AppShell } from "@/components/layout/app-shell";
import { CreateSkillForm } from "@/components/skills/create-skill-form";
import { SkillPanel } from "@/components/skills/skill-panel";
import { TaskBoard } from "@/components/tasks/task-board";

export default async function DashboardPage() {
  await auth.protect();
  const user = await currentUser();
  const displayName = user?.firstName ?? user?.username ?? "Adventurer";
  const { character, quests, skills, tags, avatar } = await getCurrentQuestBoard();

  return (
    <AppShell>
      {character.pendingDeath ? (
        <DeathOverlay character={character} />
      ) : character.pendingLevelUp ? (
        <LevelUpOverlay character={character} />
      ) : null}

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

        {/* Main layout */}
        <div className="mt-6 grid gap-6 lg:grid-cols-[280px_1fr]">
          <aside className="space-y-4" aria-label="Character and skills">
            <CharacterPanel character={character} avatar={avatar} />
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
