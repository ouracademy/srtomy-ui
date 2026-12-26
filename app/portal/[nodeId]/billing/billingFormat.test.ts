import { describe, expect, it } from "vitest";
import {
  formatLimit,
  formatUsage,
  pluralize,
  usagePercent,
} from "./billingFormat";

describe("formatLimit", () => {
  it("says there is no limit when the plan has no maximum", () => {
    expect(formatLimit(undefined, "personas")).toBe("Personas sin límite");
    expect(formatLimit(null as unknown as undefined, "sedes")).toBe(
      "Sedes sin límite",
    );
  });

  it("says up to how many the plan allows", () => {
    expect(formatLimit(150, "personas")).toBe("Hasta 150 personas");
    expect(formatLimit(1, "sedes")).toBe("Hasta 1 sede");
  });
});

describe("formatUsage", () => {
  it("counts against the maximum, or says there is none", () => {
    expect(formatUsage(1, 1, "sedes")).toBe("1 de 1 sede");
    expect(formatUsage(0, 2, "sedes")).toBe("0 de 2 sedes");
    expect(formatUsage(1, undefined, "personas")).toBe("1 persona, sin límite");
    expect(formatUsage(0, undefined, "personas")).toBe(
      "0 personas, sin límite",
    );
  });
});

describe("pluralize", () => {
  it("takes the singular only for 1, with any unit", () => {
    expect(pluralize(1, "mensaje", "mensajes")).toBe("mensaje");
    expect(pluralize(0, "mensaje", "mensajes")).toBe("mensajes");
    expect(pluralize(2, "conversación", "conversaciones")).toBe(
      "conversaciones",
    );
  });
});

describe("usagePercent", () => {
  it("is the share of the maximum used", () => {
    expect(usagePercent(25, 50)).toBe(50);
  });

  it("never passes 100", () => {
    expect(usagePercent(60, 50)).toBe(100);
  });

  it("never goes below 0", () => {
    expect(usagePercent(-5, 50)).toBe(0);
    expect(usagePercent(5, -1)).toBe(0);
  });

  it("is empty or full when the maximum is 0", () => {
    expect(usagePercent(0, 0)).toBe(0);
    expect(usagePercent(30, 0)).toBe(100);
  });
});
