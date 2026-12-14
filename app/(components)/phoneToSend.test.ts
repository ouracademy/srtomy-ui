import { describe, expect, it } from "vitest";
import { phoneToSend } from "./phoneToSend";

describe("phoneToSend", () => {
  it.each(["+51", "+57", " +51 ", "+", "", "  "])(
    "sends no number for %j",
    (phone) => {
      expect(phoneToSend(phone)).toBe("");
    },
  );

  it("sends no number when the form has none", () => {
    expect(phoneToSend(undefined)).toBe("");
  });

  it("keeps a real number as it was typed, without surrounding spaces", () => {
    expect(phoneToSend(" +51999888777 ")).toBe("+51999888777");
    expect(phoneToSend("+57 300 123 4567")).toBe("+57 300 123 4567");
  });
});
