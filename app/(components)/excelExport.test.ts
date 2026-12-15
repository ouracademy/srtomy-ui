import { describe, expect, it, vi } from "vitest";
import { allPages, exportFileName } from "./excelExport";

describe("allPages", () => {
  it("reads every page until the last and keeps the order", async () => {
    const pages = [["Ana", "Beto"], ["Carla", "Dani"], ["Eva"]];
    const readPage = vi.fn(async (page: number) => ({
      content: pages[page],
      totalPages: pages.length,
    }));

    await expect(allPages(readPage)).resolves.toEqual([
      "Ana",
      "Beto",
      "Carla",
      "Dani",
      "Eva",
    ]);
    expect(readPage.mock.calls.map(([page]) => page)).toEqual([0, 1, 2]);
  });

  it("stops after one page when the API says there are no more", async () => {
    const readPage = vi.fn(async () => ({ content: [], totalPages: 0 }));

    await expect(allPages(readPage)).resolves.toEqual([]);
    expect(readPage).toHaveBeenCalledTimes(1);
  });
});

describe("exportFileName", () => {
  it("has only the slug of the name and the day", () => {
    expect(
      exportFileName(
        "personas",
        "Iglesia Bautista: Sede Ñaña",
        new Date(2026, 11, 4),
      ),
    ).toBe("personas-iglesia-bautista-sede-nana-2026-12-04.xlsx");
  });

  it("still names the file when the name has no letters", () => {
    expect(exportFileName("asistencia", "¿?", new Date(2026, 0, 9))).toBe(
      "asistencia-2026-01-09.xlsx",
    );
  });
});
