import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AttendanceList } from "./AttendanceList";

const api = vi.hoisted(() => ({ people: vi.fn() }));
vi.mock("@/app/(api)/generated", () => ({
  useGetPeople: (params: unknown) => api.people(params),
}));

const people = {
  content: [
    { id: "p1", fullName: "Ana Paz" },
    { id: "p2", fullName: "Tomás Quispe" },
    { id: "p3", fullName: "Luis Mora" },
  ],
  totalElements: 3,
};

beforeEach(() => {
  api.people.mockReset();
  api.people.mockReturnValue({ data: people, isLoading: false });
});
afterEach(cleanup);

const marks = [
  { personId: "p1", source: "MANUAL", markedAt: new Date(2026, 10, 14, 9, 2) },
  {
    personId: "p2",
    source: "QR_TICKET",
    markedAt: new Date(2026, 10, 14, 9, 5),
  },
] as const;

const setup = (canTake = true) => {
  const onChange = vi.fn(() => Promise.resolve());
  render(
    <AttendanceList
      nodeId="n1"
      marks={marks}
      canTake={canTake}
      onChange={onChange}
    />,
  );
  return { onChange, user: userEvent.setup() };
};

const rowOf = (name: string) =>
  screen.getByRole("row", { name: new RegExp(name) });

describe("AttendanceList", () => {
  it("shows how each person came in, and who has not come yet", () => {
    setup();

    expect(within(rowOf("Ana Paz")).getByText("En la lista")).toBeVisible();
    expect(within(rowOf("Tomás")).getByText("Con ticket")).toBeVisible();
    expect(within(rowOf("Luis Mora")).getByText("Aún no")).toBeVisible();
    expect(within(rowOf("Luis Mora")).getByText("Sin hora")).toBeVisible();
  });

  it("marks only the person who has not come", async () => {
    const { onChange, user } = setup();

    await user.click(
      screen.getByRole("button", { name: "Marcar ingreso de Luis Mora" }),
    );

    expect(onChange).toHaveBeenCalledWith({ present: ["p3"] });
  });

  it("takes out only the person who was marked", async () => {
    const { onChange, user } = setup();

    await user.click(screen.getByRole("button", { name: "Quitar Ana Paz" }));

    expect(onChange).toHaveBeenCalledWith({ absent: ["p1"] });
  });

  it("has no buttons for who cannot take attendance", () => {
    setup(false);

    expect(screen.queryByRole("button", { name: /Quitar|Marcar/ })).toBeNull();
    expect(within(rowOf("Ana Paz")).getByText("En la lista")).toBeVisible();
  });

  it("searches by name after the user stops typing", async () => {
    const { user } = setup();

    await user.type(screen.getByLabelText("Buscar persona"), "Lu");

    await vi.waitFor(() =>
      expect(api.people).toHaveBeenLastCalledWith(
        expect.objectContaining({ searchText: "Lu", page: 0 }),
      ),
    );
  });

  it("gives the export button the name being searched", async () => {
    const exportButton = vi.fn((search: string) => (
      <span>exportar «{search}»</span>
    ));
    render(
      <AttendanceList
        nodeId="n1"
        marks={marks}
        canTake
        onChange={vi.fn()}
        exportButton={exportButton}
      />,
    );
    expect(screen.getByText("exportar «»")).toBeInTheDocument();

    await userEvent.type(screen.getByLabelText("Buscar persona"), "Lu");

    expect(await screen.findByText("exportar «Lu»")).toBeInTheDocument();
  });

  it("says when nobody has that name", () => {
    api.people.mockReturnValue({
      data: { content: [], totalElements: 0 },
      isLoading: false,
    });
    setup();

    expect(screen.getByText("Aún no hay personas.")).toBeInTheDocument();
  });
});
