import { describe, expect, it } from "vitest";
import { planLimitTitle } from "./planLimitTitle";

describe("planLimitTitle", () => {
  it.each([
    ["limit.people", "Llegaste al tope de tu plan"],
    ["limit.locations", "Llegaste al tope de tu plan"],
    ["feature.excel_export", "Tu plan no incluye esta función"],
    ["other", "Tu plan no permite esto"],
    [undefined, "Tu plan no permite esto"],
  ])("titles %s as «%s»", (code, title) => {
    expect(planLimitTitle(code)).toBe(title);
  });
});
