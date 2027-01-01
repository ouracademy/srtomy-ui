import { afterEach, describe, expect, it, vi } from "vitest";
import {
  formatDay,
  formatLimit,
  formatReminders,
  formatUsage,
  paidText,
  pluralize,
  trialText,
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
    expect(formatUsage(1, undefined, "personas")).toBe("Sin límite");
    expect(formatUsage(0, undefined, "personas")).toBe("Sin límite");
  });
});

describe("formatReminders", () => {
  it.each([
    [0, "Sin recordatorios"],
    [1, "1 recordatorio por WhatsApp al mes"],
    [73, "73 recordatorios por WhatsApp al mes"],
  ])("writes the line of a plan with %s", (count, line) => {
    expect(formatReminders(count)).toBe(line);
  });

  it.each([undefined, null as unknown as undefined])(
    "says nothing when the API sends no number (%s)",
    (count) => {
      expect(formatReminders(count)).toBeUndefined();
    },
  );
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

describe("trialText", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it.each([
    [
      15,
      "Estás probando el plan Completo: te quedan 15 días. Termina el 5 de enero.",
    ],
    [
      2,
      "Estás probando el plan Completo: te quedan 2 días. Termina el 5 de enero.",
    ],
    [1, "Hoy es el último día de tu prueba del plan Completo."],
    [0, "Tu prueba terminó."],
  ])("with %s days left says it", (daysLeft, text) => {
    expect(trialText("Completo", daysLeft, "2027-01-05")).toBe(text);
  });

  // West and east of Lima: the day is the one the API sent.
  it.each(["Pacific/Honolulu", "America/Los_Angeles", "Asia/Tokyo"])(
    "keeps the last day in the time zone %s",
    (zone) => {
      vi.stubEnv("TZ", zone);

      expect(trialText("Completo", 12, "2027-01-01")).toContain(
        "Termina el 1 de enero.",
      );
    },
  );

  // What the API leaves out arrives as null, whatever the generated type says.
  const missing = null as unknown as undefined;

  it.each([
    [12, missing, "Estás probando el plan Completo: te quedan 12 días."],
    [
      missing,
      "2027-01-05",
      "Estás probando el plan Completo. Termina el 5 de enero.",
    ],
    [missing, missing, "Estás probando el plan Completo."],
  ])(
    "says only what it knows with %s days and end %s",
    (daysLeft, endsOn, text) => {
      expect(trialText("Completo", daysLeft, endsOn)).toBe(text);
    },
  );

  it.each([
    [
      12,
      "Estás en tu periodo de prueba: te quedan 12 días. Termina el 5 de enero.",
    ],
    [1, "Hoy es el último día de tu prueba."],
  ])("names no plan when there is no name, with %s days", (daysLeft, text) => {
    expect(trialText(undefined, daysLeft, "2027-01-05")).toBe(text);
  });
});

describe("the dates of a payment", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it.each([
    ["a month away", "2027-01-28", "28 de enero"],
    ["a year away", "2027-12-31", "31 de diciembre de 2027"],
  ])("says the year only of a day %s", (_, date, text) => {
    vi.useFakeTimers({ now: new Date("2027-01-01T15:00:00Z") });

    expect(formatDay(date)).toBe(text);
  });

  it("reads today in Lima, not on the device", () => {
    // 1 March in UTC, still 28 February in Lima.
    vi.useFakeTimers({ now: new Date("2027-03-01T03:00:00Z") });

    expect(
      paidText(
        { periodStart: "2027-03-01", periodEnd: "2027-03-31" },
        "Básico",
      ),
    ).toContain("Básico empieza el 1 de marzo");
  });
});
