import { describe, expect, it } from "vitest";
import { whatsappLink } from "./content";

describe("whatsappLink", () => {
  it("opens a chat with the church line", () => {
    expect(whatsappLink()).toBe("https://wa.me/51941475889");
  });

  it("encodes the message", () => {
    expect(whatsappLink("Hola, quiero el plan Red")).toBe(
      "https://wa.me/51941475889?text=Hola%2C%20quiero%20el%20plan%20Red",
    );
  });
});
