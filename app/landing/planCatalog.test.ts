import { describe, expect, it } from "vitest";
import { formatPrice, plansFromCatalog, pricingIntro } from "./planCatalog";
import { catalogFixture } from "./planCatalog.test-utils";

describe("formatPrice", () => {
  it("writes soles with their sign and other currencies with their code", () => {
    expect(formatPrice(0)).toBe("S/ 0");
    expect(formatPrice(45, "PEN")).toBe("S/ 45");
    expect(formatPrice(4.5, "USD")).toBe("USD 4,50");
  });
});

describe("plansFromCatalog", () => {
  const [free, basic, complete] = plansFromCatalog(catalogFixture);

  it("keeps the order, names and prices of the API", () => {
    expect(
      [free, basic, complete].map((plan) => [
        plan?.name,
        plan?.price,
        plan?.yearlyPrice,
      ]),
    ).toEqual([
      ["Gratis", 0, undefined],
      ["Básico", 45, 450],
      ["Completo", 99, 990],
    ]);
  });

  it("writes the limits, the API's own lines and the extra, in that order", () => {
    expect(basic?.features).toEqual([
      "Todo lo de Gratis",
      "Hasta 150 personas",
      "1 sede",
      "150 mensajes al mes del asistente de IA",
      "50 recordatorios por WhatsApp al mes",
      "Niveles de acceso propios y exportar a Excel",
      "Número de WhatsApp propio: extra de S/ 49 al mes",
    ]);
    expect(complete?.features).toContain("Personas sin límite");
    expect(complete?.features).toContain("Sedes sin límite");
    expect(free?.features).not.toContain(
      expect.stringContaining("Número de WhatsApp propio"),
    );
  });

  it("starts the free plan in the portal and sends a paid one to WhatsApp", () => {
    expect(free?.href).toBe("/portal");
    expect(free?.cta).toBe("Empezar gratis");
    expect(basic?.cta).toBe("Elegir Básico");
    expect(decodeURIComponent(basic?.href ?? "")).toContain(
      "Hola, quiero el plan Básico de Oveja Fiel",
    );
  });

  it("recommends the plan the API marks", () => {
    expect([free, basic, complete].map((plan) => plan?.highlighted)).toEqual([
      false,
      false,
      true,
    ]);
  });
});

describe("pricingIntro", () => {
  it("reads the trial and the months a year saves from the catalog", () => {
    expect(pricingIntro({ ...catalogFixture, trialDays: 30 })).toBe(
      "Tres planes por iglesia, en soles y con IGV incluido. Toda iglesia nueva empieza con 30 días del plan Completo, y si pagas un año te ahorras 2 meses.",
    );
  });
});
