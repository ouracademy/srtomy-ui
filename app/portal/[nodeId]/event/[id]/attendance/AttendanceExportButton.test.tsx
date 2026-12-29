import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  itHidesTheExportWithoutPermission,
  trackDownloads,
} from "@/app/(components)/trackDownloads.test-utils";
import { SnackbarContext } from "@/app/(components)/SnackbarContext";
import { FlagsProvider } from "@/app/portal/flags/FlagsProvider";
import { planError } from "@/app/portal/planError.test-utils";
import { AttendanceExportButton } from "./AttendanceExportButton";

const api = vi.hoisted(() => ({
  getPeople: vi.fn(),
  attendance: vi.fn(),
  summary: vi.fn(),
  xlsx: vi.fn(),
  permissions: ["members.read"],
}));

vi.mock("@/app/(api)/generated", () => ({
  getPeople: api.getPeople,
  getEventsByIdAttendance: api.attendance,
  getEventsByIdAttendanceSummary: api.summary,
  useGetMePermissions: () => ({ data: api.permissions, isLoading: false }),
}));
vi.mock("@/app/(components)/xlsx", () => ({
  xlsxFile: async (sheet: string, rows: unknown) => {
    api.xlsx(sheet, rows);
    return new Uint8Array([80, 75]);
  },
}));

const saved = trackDownloads();

beforeEach(() => {
  api.permissions = ["members.read"];
  api.getPeople.mockReset();
  api.attendance.mockReset();
  api.summary.mockReset();
  api.xlsx.mockReset();
});

const renderButton = (search = "") =>
  render(
    <AttendanceExportButton
      nodeId="n1"
      eventId="e1"
      title="Culto dominical"
      search={search}
    />,
  );

describe("AttendanceExportButton", () => {
  itHidesTheExportWithoutPermission(renderButton, () => {
    api.permissions = ["events.read"];
  });

  it("exports every page of the searched list with the marks and totals", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 11, 14, 10));
    api.getPeople
      .mockResolvedValueOnce({
        content: [{ id: "p1", fullName: "Ana Díaz" }],
        totalPages: 2,
      })
      .mockResolvedValueOnce({
        content: [{ id: "p2", fullName: "Beto Ruiz" }],
        totalPages: 2,
      });
    api.attendance.mockResolvedValue({
      marks: [{ personId: "p2", source: "MANUAL" }],
    });
    api.summary.mockResolvedValue({
      total: 4,
      people: 1,
      ticketOnly: 0,
      guests: 3,
    });
    renderButton("a");

    await userEvent.click(
      screen.getByRole("button", { name: "Exportar a Excel" }),
    );

    await waitFor(() =>
      expect(saved).toEqual(["asistencia-culto-dominical-2026-12-14.xlsx"]),
    );
    expect(api.getPeople.mock.calls.map(([params]) => params)).toEqual([
      { organizationId: "n1", searchText: "a", page: 0, size: 100 },
      { organizationId: "n1", searchText: "a", page: 1, size: 100 },
    ]);
    expect(api.attendance).toHaveBeenCalledWith("e1");
    expect(api.summary).toHaveBeenCalledWith("e1");
    expect(api.xlsx).toHaveBeenCalledWith("Asistencia", [
      ["Nombre", "Cómo entró", "Hora"],
      ["Ana Díaz", "Aún no", "Sin hora"],
      ["Beto Ruiz", "En la lista", "Sin hora"],
      [],
      ["Asistieron", "4"],
      ["En la lista", "1"],
      ["Solo con ticket", "0"],
      ["Visitantes", "3"],
    ]);
    vi.useRealTimers();
  });

  it.each([
    ["leaves a limit of the plan to its dialog", true, 0],
    ["says it could not export with the flag of plans off", false, 1],
  ])("%s", async (_, plansOn, messages) => {
    const showMessage = vi.fn();
    api.getPeople.mockRejectedValue(planError("Sin cupo"));
    render(
      <FlagsProvider values={{ release_plans_and_payments: plansOn }}>
        <SnackbarContext.Provider value={{ message: "", showMessage }}>
          <AttendanceExportButton
            nodeId="n1"
            eventId="e1"
            title="Culto"
            search=""
          />
        </SnackbarContext.Provider>
      </FlagsProvider>,
    );
    const button = screen.getByRole("button", { name: "Exportar a Excel" });

    await userEvent.click(button);

    await waitFor(() => expect(api.getPeople).toHaveBeenCalled());
    await waitFor(() => expect(button).toBeEnabled());
    expect(showMessage).toHaveBeenCalledTimes(messages);
  });
});
