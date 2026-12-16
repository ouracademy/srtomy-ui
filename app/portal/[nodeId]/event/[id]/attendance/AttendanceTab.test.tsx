import type { ReactNode } from "react";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SnackbarProvider } from "@/app/(components)/SnackbarContext";
import { AttendanceTab } from "./AttendanceTab";

const api = vi.hoisted(() => ({
  patch: vi.fn(),
  mutate: vi.fn(),
  attendance: vi.fn(),
  registrations: vi.fn(),
  shown: vi.fn(),
}));
vi.mock("@/app/(api)/generated", () => ({
  patchEventsByIdAttendance: (...args: unknown[]) => api.patch(...args),
  useGetEventsByIdAttendance: (id: string, options?: unknown) =>
    api.attendance(id, options),
  useGetEventsByIdRegistrations: (id: string) => api.registrations(id),
}));
vi.mock("./AttendanceTotal", () => ({
  AttendanceTotal: ({
    eventId,
    expected,
  }: {
    eventId: string;
    expected?: number;
  }) => (
    <div data-testid="total">
      {eventId} {expected ?? "sin esperados"}
    </div>
  ),
}));
vi.mock("./AttendanceTools", () => ({
  AttendanceTools: ({
    eventId,
    title,
    guestCount,
  }: {
    eventId: string;
    title: string;
    guestCount: number;
  }) => (
    <div data-testid="tools">
      {eventId} {title} {guestCount} visitantes
    </div>
  ),
}));
vi.mock("./AttendanceExportButton", () => ({
  AttendanceExportButton: ({
    eventId,
    title,
    search,
  }: {
    eventId: string;
    title: string;
    search: string;
  }) => (
    <div data-testid="export">
      {eventId} {title} «{search}»
    </div>
  ),
}));
vi.mock("./AttendanceList", () => ({
  AttendanceList: ({
    onChange,
    exportButton,
  }: {
    onChange: (change: {
      present?: string[];
      absent?: string[];
    }) => Promise<void>;
    exportButton?: (search: string) => ReactNode;
  }) => (
    <>
      {exportButton?.("ana")}
      <button type="button" onClick={() => void onChange({ present: ["p3"] })}>
        marcar a p3
      </button>
      <button type="button" onClick={() => void onChange({ absent: ["p1"] })}>
        quitar a p1
      </button>
    </>
  ),
}));

beforeEach(() => {
  api.patch.mockReset();
  api.mutate.mockReset();
  api.attendance.mockReturnValue({
    data: { marks: [], guestCount: 3 },
    isLoading: false,
    mutate: api.mutate,
  });
  api.registrations.mockReturnValue({ data: undefined });
});
afterEach(cleanup);

const setup = (
  props: {
    canTake?: boolean;
    children?: { id: string; title: string; start: Date }[];
  } = {},
) => {
  render(
    <SnackbarProvider>
      <AttendanceTab
        nodeId="n1"
        eventId="e1"
        event={{ id: "e1", title: "Congreso", children: props.children }}
        canTake={props.canTake ?? true}
      />
    </SnackbarProvider>,
  );
  return userEvent.setup();
};

describe("AttendanceTab", () => {
  it("shows how many came, the list and the tools of who takes attendance", () => {
    setup();

    expect(screen.getByTestId("total")).toHaveTextContent("e1 sin esperados");
    expect(screen.getByTestId("tools")).toHaveTextContent(
      "e1 Congreso 3 visitantes",
    );
    expect(
      screen.getByRole("button", { name: "marcar a p3" }),
    ).toBeInTheDocument();
  });

  it("hides the tools from who cannot take attendance", () => {
    setup({ canTake: false });

    expect(screen.queryByTestId("tools")).toBeNull();
  });

  it("says how many are expected when people signed up", () => {
    api.registrations.mockReturnValue({
      data: [
        { status: "CONFIRMED" },
        { status: "CONFIRMED" },
        { status: "CANCELLED" },
      ],
    });
    setup();

    expect(screen.getByTestId("total")).toHaveTextContent("e1 2");
  });

  // A QR check-in made while the screen is open is not in its list: sending
  // only who changed keeps it (srtomy-ui#241).
  it("sends only who the leader marked, and reads the list again", async () => {
    api.patch.mockResolvedValue(undefined);
    const user = setup();

    await user.click(screen.getByRole("button", { name: "marcar a p3" }));

    expect(api.patch).toHaveBeenCalledWith("e1", { present: ["p3"] });
    expect(api.mutate).toHaveBeenCalled();
  });

  it("sends only who the leader took out", async () => {
    api.patch.mockResolvedValue(undefined);
    const user = setup();

    await user.click(screen.getByRole("button", { name: "quitar a p1" }));

    expect(api.patch).toHaveBeenCalledWith("e1", { absent: ["p1"] });
  });

  it("says when the change could not be saved", async () => {
    api.patch.mockRejectedValue(new Error("caída"));
    const user = setup();

    await user.click(screen.getByRole("button", { name: "marcar a p3" }));

    expect(
      await screen.findByText("No se pudo guardar la asistencia"),
    ).toBeVisible();
    expect(api.mutate).not.toHaveBeenCalled();
  });

  // So the leader sees the people who check in by QR without touching anything.
  it("reads the list again every 10 seconds", () => {
    setup();

    expect(api.attendance).toHaveBeenCalledWith("e1", {
      swr: { refreshInterval: 10_000 },
    });
  });

  it("shows the whole event as chosen at first", async () => {
    setup({
      children: [
        { id: "c1", title: "Apertura", start: new Date(2026, 10, 13, 9) },
      ],
    });

    expect(screen.getByLabelText("Asistencia de")).toHaveTextContent(
      "Todo el evento",
    );
  });

  it("has no session selector without a program", () => {
    setup();

    expect(screen.queryByLabelText("Asistencia de")).toBeNull();
  });

  it("takes the attendance of one session of the program", async () => {
    const user = setup({
      children: [
        { id: "c1", title: "Apertura", start: new Date(2026, 10, 13, 9) },
      ],
    });

    await user.click(screen.getByLabelText("Asistencia de"));
    await user.click(await screen.findByRole("option", { name: /Apertura/ }));

    expect(screen.getByTestId("total")).toHaveTextContent("c1");
    expect(screen.getByTestId("tools")).toHaveTextContent("c1 Apertura");
    expect(screen.getByTestId("export")).toHaveTextContent("c1 Apertura «ana»");
  });

  it("exports the attendance of the event with the list's search", () => {
    setup();

    expect(screen.getByTestId("export")).toHaveTextContent("e1 Congreso «ana»");
  });
});
