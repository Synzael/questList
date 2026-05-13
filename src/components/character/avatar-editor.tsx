"use client";

import { X } from "lucide-react";
import { useEffect, useRef, useState, useTransition } from "react";

import { updateAvatarAction } from "@/app/character/actions";
import { Button } from "@/components/ui/button";
import type { AvatarConfig, AvatarConfigRow } from "@/db/schema";
import { Avatar } from "./avatar";

interface AvatarEditorProps {
  open: boolean;
  onClose: () => void;
  current: AvatarConfigRow | null;
}

const SKIN_LABELS = ["Porcelain", "Warm Beige", "Golden", "Brown", "Deep"];
const HAIR_LABELS = ["Raven", "Chestnut", "Auburn", "Honey", "Silver"];
const EYE_LABELS = ["Round", "Almond", "Wide"];
const OUTFIT_LABELS = ["Navy", "Forest", "Plum"];

export function AvatarEditor({ open, onClose, current }: AvatarEditorProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [isPending, startTransition] = useTransition();

  const [config, setConfig] = useState<AvatarConfig>({
    hair: current?.hair ?? 0,
    skinTone: current?.skinTone ?? 2,
    eyeStyle: current?.eyeStyle ?? 0,
    outfitId: current?.outfitId ?? 0,
    hasWheelchair: current?.hasWheelchair ?? false,
  });

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) dialog.showModal();
    else dialog.close();
  }, [open]);

  useEffect(() => {
    if (current) {
      setConfig({
        hair: current.hair,
        skinTone: current.skinTone,
        eyeStyle: current.eyeStyle,
        outfitId: current.outfitId,
        hasWheelchair: current.hasWheelchair,
      });
    }
  }, [current, open]);

  const set = <K extends keyof AvatarConfig>(key: K, value: AvatarConfig[K]) =>
    setConfig((prev) => ({ ...prev, [key]: value }));

  const handleSave = () => {
    startTransition(async () => {
      await updateAvatarAction(config);
      onClose();
    });
  };

  return (
    <dialog
      ref={dialogRef}
      className="m-auto max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-lg border bg-card p-0 shadow-xl backdrop:bg-black/50"
      onClose={onClose}
      aria-label="Customize your avatar"
    >
      <div className="flex items-center justify-between border-b px-5 py-4">
        <h2 className="text-base font-semibold">Customize Avatar</h2>
        <button
          onClick={onClose}
          className="rounded p-1 text-muted-foreground hover:bg-muted"
          aria-label="Close"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      </div>

      <div className="space-y-5 p-5">
        {/* Live preview */}
        <div className="flex justify-center">
          <Avatar config={config} size={120} aria-hidden />
        </div>

        <PickerRow
          label="Skin tone"
          count={5}
          value={config.skinTone}
          onChange={(v) => set("skinTone", v)}
          labels={SKIN_LABELS}
          renderSwatch={(i) => (
            <span
              className="block size-6 rounded-full border-2"
              style={{
                backgroundColor: ["#FDDBB4","#F5C18A","#D4956A","#A0624A","#6B3A2E"][i],
                borderColor: config.skinTone === i ? "var(--color-primary)" : "transparent",
              }}
            />
          )}
        />

        <PickerRow
          label="Hair"
          count={5}
          value={config.hair}
          onChange={(v) => set("hair", v)}
          labels={HAIR_LABELS}
          renderSwatch={(i) => (
            <span
              className="block size-6 rounded-full border-2"
              style={{
                backgroundColor: ["#2C1810","#6B4226","#C4832B","#D4A843","#E8E8E8"][i],
                borderColor: config.hair === i ? "var(--color-primary)" : "transparent",
              }}
            />
          )}
        />

        <PickerRow
          label="Eyes"
          count={3}
          value={config.eyeStyle}
          onChange={(v) => set("eyeStyle", v)}
          labels={EYE_LABELS}
        />

        <PickerRow
          label="Outfit"
          count={3}
          value={config.outfitId}
          onChange={(v) => set("outfitId", v)}
          labels={OUTFIT_LABELS}
          renderSwatch={(i) => (
            <span
              className="block size-6 rounded-full border-2"
              style={{
                backgroundColor: ["#4a6fa5","#5c8a5c","#8a5c7a"][i],
                borderColor: config.outfitId === i ? "var(--color-primary)" : "transparent",
              }}
            />
          )}
        />

        {/* Wheelchair toggle */}
        <label className="flex cursor-pointer items-center justify-between rounded-md border p-3">
          <span className="text-sm font-medium">Wheelchair</span>
          <button
            type="button"
            role="switch"
            aria-checked={config.hasWheelchair}
            onClick={() => set("hasWheelchair", !config.hasWheelchair)}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
              config.hasWheelchair ? "bg-primary" : "bg-muted"
            }`}
          >
            <span
              className={`inline-block size-4 rounded-full bg-white shadow transition-transform ${
                config.hasWheelchair ? "translate-x-6" : "translate-x-1"
              }`}
            />
          </button>
        </label>
      </div>

      <div className="flex justify-end gap-2 border-t px-5 py-4">
        <Button variant="ghost" onClick={onClose}>Cancel</Button>
        <Button onClick={handleSave} disabled={isPending}>
          {isPending ? "Saving…" : "Save"}
        </Button>
      </div>
    </dialog>
  );
}

function PickerRow({
  label,
  count,
  value,
  onChange,
  labels,
  renderSwatch,
}: {
  label: string;
  count: number;
  value: number;
  onChange: (v: number) => void;
  labels: string[];
  renderSwatch?: (i: number) => React.ReactNode;
}) {
  return (
    <div>
      <p className="mb-2 text-xs font-medium">{label}</p>
      <div className="flex gap-2">
        {Array.from({ length: count }, (_, i) => (
          <button
            key={i}
            type="button"
            onClick={() => onChange(i)}
            title={labels[i]}
            className={`flex items-center justify-center rounded-md border p-1 transition-colors ${
              value === i ? "border-primary bg-primary/10" : "border-transparent hover:bg-muted"
            }`}
            aria-pressed={value === i}
            aria-label={labels[i]}
          >
            {renderSwatch ? (
              renderSwatch(i)
            ) : (
              <span className="px-1 text-xs font-medium">{labels[i]}</span>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}
