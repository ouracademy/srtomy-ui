import { describe, expect, it } from "vitest";
import { attendanceRows } from "./attendanceExport";

describe("attendanceRows", () => {
  it("has the columns of the list, one row per person, and the totals", () => {
    const at = new Date(2026, 11, 14, 9, 5);
    expect(
      attendanceRows(
        [
          { id: "p1", fullName: "Ana Díaz", email: "ana@example.com" },
          { id: "p2", fullName: "Beto Ruiz" },
          { id: "p3", fullName: "  " },
        ],
        [
          { personId: "p1", source: "QR_TICKET", markedAt: at },
          { personId: "p3", source: "MANUAL" },
          { personId: "fuera", source: "QR_EVENT", markedAt: at },
        ],
        { total: 5, people: 2, ticketOnly: 1, guests: 2 },
      ),
    ).toEqual([
      ["Nombre", "Cómo entró", "Hora"],
      [
        "Ana Díaz",
        "Con ticket",
        at.toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit" }),
      ],
      ["Beto Ruiz", "Aún no", "Sin hora"],
      ["Sin nombre", "En la lista", "Sin hora"],
      [],
      ["Asistieron", "5"],
      ["En la lista", "2"],
      ["Solo con ticket", "1"],
      ["Visitantes", "2"],
    ]);
  });

  it("counts zero when the totals are not there", () => {
    expect(attendanceRows([], [], {}).slice(-4)).toEqual([
      ["Asistieron", "0"],
      ["En la lista", "0"],
      ["Solo con ticket", "0"],
      ["Visitantes", "0"],
    ]);
  });
});
