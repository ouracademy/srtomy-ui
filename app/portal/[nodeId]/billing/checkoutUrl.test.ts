import { describe, expect, it } from "vitest";
import { isSafeCheckoutUrl } from "./checkoutUrl";

const own = "http://localhost:3000";

describe("isSafeCheckoutUrl", () => {
  it.each(["https://pay.example/c/1", `${own}/portal/c1/billing?pago=x`])(
    "opens %s",
    (url) => {
      expect(isSafeCheckoutUrl(url, own)).toBe(true);
    },
  );

  it.each([
    "http://other.example",
    "javascript:alert(1)",
    "data:text/html,x",
    "/portal",
    "",
  ])("does not open %j", (url) => {
    expect(isSafeCheckoutUrl(url, own)).toBe(false);
  });
});
