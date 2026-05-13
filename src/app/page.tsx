import Link from "next/link";
import { Show, SignInButton, SignUpButton } from "@clerk/nextjs";
import { ArrowRight, CheckCircle2, Coins, Sparkles, Sword } from "lucide-react";

import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const previewStats = [
  { label: "Health", value: "50 / 50" },
  { label: "Level", value: "1" },
  { label: "Gold", value: "0" },
];

export default function Home() {
  return (
    <AppShell>
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-10 sm:px-6 lg:px-8">
        <section className="grid flex-1 items-center gap-10 py-10 lg:grid-cols-[1.05fr_0.95fr]">
          <div className="max-w-2xl">
            <div className="mb-6 inline-flex items-center gap-2 rounded-md border bg-card px-3 py-2 text-sm font-medium text-muted-foreground">
              <Sparkles className="size-4 text-primary" aria-hidden="true" />
              Cozy quests for real-life progress
            </div>
            <h1 className="text-4xl font-semibold tracking-normal text-foreground sm:text-5xl lg:text-6xl">
              QuestList
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-8 text-muted-foreground">
              Turn habits, dailies, and to-dos into XP, gold, drops, and custom
              skills that match the life you are actually building.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Show when="signed-out">
                <SignUpButton mode="modal">
                  <Button size="lg">Start questing</Button>
                </SignUpButton>
                <SignInButton mode="modal">
                  <Button size="lg" variant="secondary">
                    Sign in
                  </Button>
                </SignInButton>
              </Show>
              <Show when="signed-in">
                <Button asChild size="lg">
                  <Link href="/dashboard">
                    Open dashboard
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                </Button>
              </Show>
            </div>
          </div>

          <Card className="overflow-hidden">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sword className="size-5 text-primary" aria-hidden="true" />
                Level 1 Adventurer
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-3 gap-3">
                {previewStats.map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-md border bg-background px-3 py-4 text-center"
                  >
                    <div className="text-xl font-semibold">{stat.value}</div>
                    <div className="mt-1 text-xs font-medium text-muted-foreground">
                      {stat.label}
                    </div>
                  </div>
                ))}
              </div>
              <div className="space-y-3">
                {[
                  "Drink water",
                  "Ship a focused work block",
                  "Practice Spanish",
                ].map((quest) => (
                  <div
                    key={quest}
                    className="flex items-center justify-between rounded-md border bg-muted px-4 py-3"
                  >
                    <span className="font-medium">{quest}</span>
                    <CheckCircle2
                      className="size-5 text-accent"
                      aria-hidden="true"
                    />
                  </div>
                ))}
              </div>
              <div className="flex items-center gap-3 rounded-md border bg-card px-4 py-3">
                <Coins className="size-5 text-primary" aria-hidden="true" />
                <p className="text-sm text-muted-foreground">
                  Finish quests to earn rewards. Miss dailies and your hero
                  feels it tomorrow.
                </p>
              </div>
            </CardContent>
          </Card>
        </section>
      </main>
    </AppShell>
  );
}
