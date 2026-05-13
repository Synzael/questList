import { Sparkles } from "lucide-react";

import { createSkill } from "@/app/skills/actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const skillColors = ["#76b29f", "#e5a15f", "#8fb3ff", "#d98bb3"];

export function CreateSkillForm() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Sparkles className="size-4 text-primary" aria-hidden="true" />
          Custom Skill
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form action={createSkill} className="grid gap-3">
          <div className="grid gap-2">
            <label htmlFor="skill-name" className="text-sm font-medium">
              Name
            </label>
            <input
              id="skill-name"
              name="name"
              required
              maxLength={40}
              placeholder="Coding"
              className="h-10 rounded-md border bg-background px-3 text-sm outline-none ring-offset-background focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          <fieldset className="grid gap-2">
            <legend className="text-sm font-medium">Color</legend>
            <div className="flex gap-2">
              {skillColors.map((color) => (
                <label
                  key={color}
                  className="flex size-9 cursor-pointer items-center justify-center rounded-md border"
                  style={{ backgroundColor: color }}
                >
                  <span className="sr-only">{color}</span>
                  <input
                    type="radio"
                    name="color"
                    value={color}
                    defaultChecked={color === skillColors[0]}
                    className="size-4 accent-background"
                  />
                </label>
              ))}
            </div>
          </fieldset>

          <input type="hidden" name="icon" value="sparkles" />
          <Button type="submit" size="sm" className="w-full sm:w-fit">
            Add skill
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
