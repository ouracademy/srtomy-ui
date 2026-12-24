import { describe, expect, it } from "vitest";
import { formatLimit } from "./billingFormat";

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
