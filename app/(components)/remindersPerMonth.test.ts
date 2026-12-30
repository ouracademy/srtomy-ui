import { describe, expect, it } from "vitest";
import { remindersPerMonth } from "./remindersPerMonth";

describe("remindersPerMonth", () => {
  it.each([
    [0, "0 recordatorios por WhatsApp al mes"],
    [1, "1 recordatorio por WhatsApp al mes"],
    [50, "50 recordatorios por WhatsApp al mes"],
  ])("writes %s reminders", (count, line) => {
    expect(remindersPerMonth(count)).toBe(line);
  });
});
