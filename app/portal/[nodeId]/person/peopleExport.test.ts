import { describe, expect, it } from "vitest";
import { peopleRows } from "./peopleExport";

describe("peopleRows", () => {
  it("has the columns of the list and one row per person, in order", () => {
    expect(
      peopleRows([
        {
          id: "p1",
          fullName: "Ana Díaz",
          email: "ana@example.com",
          memberState: "MEMBER",
          phoneNumber: "+51999888777",
          birthdate: "2010-01-01",
        },
        { id: "p2", fullName: "  ", memberState: "VISITOR" },
        { id: "p3", fullName: "Beto Ruiz" },
      ]),
    ).toEqual([
      ["Nombre", "Correo", "Estado"],
      ["Ana Díaz", "ana@example.com", "Miembro"],
      ["Sin nombre", "", "Visitante"],
      ["Beto Ruiz", "", ""],
    ]);
  });
});
