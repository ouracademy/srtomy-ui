import { describe, expect, it } from "vitest";
import { handleDates } from "./date";

describe("handleDates", () => {
  it("parses local ISO date-times into Date objects", () => {
    const body = { startsAt: "2025-03-15T10:30:00" };

    handleDates(body);

    expect(body.startsAt).toBeInstanceOf(Date);
    expect((body.startsAt as unknown as Date).getFullYear()).toBe(2025);
    expect((body.startsAt as unknown as Date).getHours()).toBe(10);
  });

  it("parses zoned ISO date-times into the right instant", () => {
    const body = { createdAt: "2025-03-15T10:30:00Z" };

    handleDates(body);

    expect((body.createdAt as unknown as Date).toISOString()).toBe(
      "2025-03-15T10:30:00.000Z",
    );
  });

  it("parses a zoned date-time with a fraction of a second", () => {
    const body = { expiresAt: "2025-03-15T10:30:00.123456Z" };

    handleDates(body);

    expect((body.expiresAt as unknown as Date).toISOString()).toBe(
      "2025-03-15T10:30:00.123Z",
    );
  });

  it("leaves a zoned date-time of an impossible day as text", () => {
    const body = {
      leap: "2024-02-29T10:00:00Z",
      notLeap: "2025-02-29T10:00:00Z",
      april: "2025-04-31T10:00:00-05:00",
    };

    handleDates(body);

    expect(body.leap).toBeInstanceOf(Date);
    expect(body.notLeap).toBe("2025-02-29T10:00:00Z");
    expect(body.april).toBe("2025-04-31T10:00:00-05:00");
  });

  it("converts dates nested in objects and arrays", () => {
    const body = {
      event: { date: "2025-01-02T03:04:05" },
      items: [{ date: "2025-01-02T03:04:05" }],
    };

    handleDates(body);

    expect(body.event.date).toBeInstanceOf(Date);
    expect(body.items[0]?.date).toBeInstanceOf(Date);
  });

  it("leaves other values untouched", () => {
    const body = {
      name: "Ana",
      birthdate: "2000-05-01",
      age: 25,
      active: true,
      nothing: null,
    };

    handleDates(body);

    expect(body).toEqual({
      name: "Ana",
      birthdate: "2000-05-01",
      age: 25,
      active: true,
      nothing: null,
    });
  });

  it("ignores null, undefined and primitive bodies", () => {
    expect(() => {
      handleDates(null);
      handleDates(undefined);
      handleDates("2025-01-02T03:04:05");
    }).not.toThrow();
  });
});
