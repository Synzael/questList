import { describe, expect, it } from "vitest";

import { appConfig } from "./app-config";

describe("appConfig", () => {
  it("names the product", () => {
    expect(appConfig.name).toBe("QuestList");
  });
});
