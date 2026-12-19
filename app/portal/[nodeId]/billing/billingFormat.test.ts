import { describe, expect, it } from "vitest";
import { formatLimit, formatPrice } from "./billingFormat";

describe("formatPrice", () => {
  it("writes soles with S/ and no decimals when the amount is whole", () => {
    expect(formatPrice(45, "PEN")).toBe("S/ 45");
    expect(formatPrice(990, "PEN")).toBe("S/ 990");
  });

  it("keeps two decimals when the amount has cents", () => {
    expect(formatPrice(44.9, "PEN")).toBe("S/ 44,90");
  });

  it("names any other currency by its code", () => {
    expect(formatPrice(12, "USD")).toBe("USD 12");
  });
});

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
