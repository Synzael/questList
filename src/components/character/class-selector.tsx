"use client";

import { useTransition } from "react";

import { selectClassAction } from "@/app/character/actions";
import { Button } from "@/components/ui/button";
import { CLASSES, type ClassKey } from "@/lib/balance";

const CLASS_ICONS: Record<ClassKey, string> = {
  warrior: "⚔️",
  mage:    "🔮",
  rogue:   "🗡️",
  healer:  "✨",
};

interface ClassSelectorProps {
  open: boolean;
  onClose: () => void;
}

export function ClassSelector({ open, onClose }: ClassSelectorProps) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<ClassKey | null>(null);

  if (!open) return null;

  const handleConfirm = () => {
    if (!selected) return;
    setError(null);
    startTransition(async () => {
      const result = await selectClassAction(selected);
      if (result.ok) {
        onClose();
      } else {
        setError(result.error);
      }
    });
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Choose your class"
    >
      <div className="w-full max-w-lg rounded-2xl border bg-card p-6 shadow-2xl">
        <h2 className="text-xl font-bold">Choose Your Class</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          This choice is permanent. Your class determines your primary stat and unlocks class skills.
        </p>

        {error ? (
          <p className="mt-3 rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>
        ) : null}

        <div className="mt-4 grid grid-cols-2 gap-3">
          {(Object.entries(CLASSES) as [ClassKey, (typeof CLASSES)[ClassKey]][]).map(
            ([key, cls]) => (
              <button
                key={key}
                type="button"
                onClick={() => setSelected(key)}
                className={`flex flex-col items-start rounded-xl border-2 p-4 text-left transition-colors ${
                  selected === key
                    ? "border-primary bg-primary/5"
                    : "border-muted hover:border-primary/40 hover:bg-muted/50"
                }`}
                aria-pressed={selected === key}
              >
                <span className="text-2xl" aria-hidden="true">{CLASS_ICONS[key]}</span>
                <span className="mt-1 font-semibold">{cls.label}</span>
                <span className="mt-0.5 text-xs text-muted-foreground">{cls.description}</span>
              </button>
            ),
          )}
        </div>

        <div className="mt-5 flex gap-2">
          <Button variant="ghost" onClick={onClose} className="flex-1">
            Later
          </Button>
          <Button
            onClick={handleConfirm}
            disabled={!selected || isPending}
            className="flex-1"
          >
            {isPending ? "Confirming…" : "Choose " + (selected ? CLASSES[selected].label : "class")}
          </Button>
        </div>
      </div>
    </div>
  );
}

// useState imported at top of module — need to import it
import { useState } from "react";
