import Link from "next/link";
import { Show, SignInButton, UserButton } from "@clerk/nextjs";
import { ListTodo } from "lucide-react";

import { Button } from "@/components/ui/button";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="border-b bg-card/80 backdrop-blur">
        <nav
          className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8"
          aria-label="Main navigation"
        >
          <Link
            href="/"
            className="flex items-center gap-2 text-lg font-semibold"
            aria-label="QuestList home"
          >
            <span className="flex size-9 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <ListTodo className="size-5" aria-hidden="true" />
            </span>
            QuestList
          </Link>

          <div className="flex items-center gap-3">
            <Show when="signed-in">
              <Button asChild variant="ghost">
                <Link href="/dashboard">Dashboard</Link>
              </Button>
              <UserButton />
            </Show>
            <Show when="signed-out">
              <SignInButton mode="modal">
                <Button variant="ghost">Sign in</Button>
              </SignInButton>
            </Show>
          </div>
        </nav>
      </header>
      {children}
    </div>
  );
}
