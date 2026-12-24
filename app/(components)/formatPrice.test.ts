import { describe, expect, it } from "vitest";
import { formatPrice } from "./formatPrice";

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
