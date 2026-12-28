import { cleanup, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { set } from "date-fns";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithTheme } from "@/app/(components)/renderWithTheme.test-utils";
import { FlagsProvider } from "@/app/portal/flags/FlagsProvider";
import { flag, soleChurchNodes } from "@/app/portal/soleLocation.test-utils";
import { HomeToday } from "./HomeToday";

const hooks = vi.hoisted(() => ({
  useGetEvents: vi.fn(),
  useGetEventsByIdAttendanceSummary: vi.fn(),
  useGetOrganizationsByIdInvitations: vi.fn(),
  useGetMePermissions: vi.fn(),
  useGetMeOrganizations: vi.fn(() => ({ data: [] as object[] })),
}));
vi.mock("@/app/(api)/generated", () => hooks);
vi.mock("@auth0/auth0-react", () => ({
  useAuth0: () => ({ user: { given_name: "Marta" } }),
}));

const answer = (data: unknown) => ({
  data,
  isLoading: false,
  mutate: vi.fn(),
});

// As the API sends it: the generated type says Date, but nothing converts it.
const at = (hours: number, minutes = 0) =>
  set(new Date(), {
    hours,
    minutes,
    seconds: 0,
    milliseconds: 0,
  });

// Both end late in the day, so the first one is still the next whenever this runs.
const service = {
  id: "e1",
  title: "Servicio dominical",
  start: at(0),
  end: at(23, 59),
  address: "Auditorio principal",
  speakers: [{ fullName: "Pedro Salas" }],
};
const course = {
  id: "e2",
  title: "Discipulado",
  start: at(1),
  end: at(23, 59),
};

const invitations = [
  { id: "i1", personName: "Luis Paredes", emailStatus: "FAILED" },
  { id: "i2", email: "carmen@example.com", status: "EXPIRED" },
  { id: "i3", personName: "Ana", emailStatus: "SENT", status: "PENDING" },
];

beforeEach(() => {
  hooks.useGetMePermissions.mockReturnValue(
    answer(["events.read", "attendance.write", "invitations.send"]),
  );
  hooks.useGetEvents.mockReturnValue(answer([course, service]));
  hooks.useGetEventsByIdAttendanceSummary.mockImplementation((id: string) =>
    answer({ total: id === "e1" ? 12 : 0 }),
  );
  hooks.useGetOrganizationsByIdInvitations.mockReturnValue(answer(invitations));
});
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const renderHome = () => renderWithTheme(<HomeToday nodeId="n1" />);

describe("HomeToday", () => {
  it("greets by name and shows today's events with their attendance", () => {
    renderHome();

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "Hola, Marta. Hoy hay 2 actividades.",
      }),
    ).toBeTruthy();
    expect(
      screen.getByRole("heading", { level: 2, name: "Servicio dominical" }),
    ).toBeTruthy();
    expect(
      screen.getByText("Auditorio principal · Con Pedro Salas"),
    ).toBeTruthy();
    expect(screen.getByText("12 asistieron")).toBeTruthy();
    expect(screen.getByRole("link", { name: /Discipulado/ })).toBeTruthy();
    expect(screen.getByText("Aún sin asistencia")).toBeTruthy();
    expect(
      screen
        .getByRole("link", { name: "Tomar asistencia" })
        .getAttribute("href"),
    ).toBe("/portal/n1/event/e1/attendance");
  });

  it.each([
    ["the one going on or next", 12, "Discipulado"],
    ["the last once all are over", 22, "Discipulado"],
    ["the first while it lasts", 9, "Servicio dominical"],
  ])("puts first %s", (_case, hour, title) => {
    vi.useFakeTimers({ now: at(hour), toFake: ["Date"] });
    hooks.useGetEvents.mockReturnValue(
      answer([
        { ...course, start: at(18), end: at(20) },
        { ...service, start: at(8), end: at(10) },
      ]),
    );
    renderHome();
    vi.useRealTimers();

    expect(screen.getByRole("heading", { level: 2, name: title })).toBeTruthy();
  });

  it("does not offer to take attendance without attendance.write", () => {
    hooks.useGetMePermissions.mockReturnValue(answer(["events.read"]));
    renderHome();

    expect(screen.getByRole("link", { name: "Ver evento" })).toBeTruthy();
    expect(screen.queryByRole("link", { name: "Tomar asistencia" })).toBeNull();
  });

  it("shows neither block, nor asks for them, without their permissions", () => {
    hooks.useGetMePermissions.mockReturnValue(answer(["members.read"]));
    hooks.useGetEvents.mockReturnValue(answer(undefined));
    renderHome();

    expect(
      screen.getByRole("heading", { level: 1, name: "Hola, Marta." }),
    ).toBeTruthy();
    expect(screen.queryByRole("region")).toBeNull();
    expect(hooks.useGetEvents).toHaveBeenCalledWith(expect.anything(), {
      swr: { enabled: false },
    });
    expect(hooks.useGetOrganizationsByIdInvitations).not.toHaveBeenCalled();
  });

  it("says there is nothing today, and hides an empty list of pending", () => {
    hooks.useGetEvents.mockReturnValue(answer([]));
    hooks.useGetOrganizationsByIdInvitations.mockReturnValue(answer([]));
    renderHome();

    expect(screen.getByText("Hoy no hay eventos ni cursos.")).toBeTruthy();
    expect(screen.queryByText("Te falta resolver")).toBeNull();
  });

  it("lists the invitations that failed or expired", () => {
    renderHome();

    const failed = screen.getByRole("link", { name: /1 invitación no salió/ });
    expect(failed.textContent).toContain("Luis Paredes");
    expect(failed.getAttribute("href")).toBe(
      "/portal/n1/positions?tab=invitaciones",
    );
    expect(
      screen.getByRole("link", { name: /1 invitación vencida/ }).textContent,
    ).toContain("carmen@example.com");
    expect(screen.queryByText(/Ana/)).toBeNull();
  });

  it("lets each block fail on its own and be retried", async () => {
    const user = userEvent.setup();
    const events = answer(undefined);
    hooks.useGetEvents.mockReturnValue(events);
    renderHome();

    expect(
      screen.getByText("No se pudieron cargar los eventos de hoy."),
    ).toBeTruthy();
    expect(screen.getByText("Te falta resolver")).toBeTruthy();

    await user.click(screen.getByRole("button", { name: "Reintentar" }));

    expect(events.mutate).toHaveBeenCalled();
  });

  it("keeps the events when invitations or attendance fail", () => {
    hooks.useGetOrganizationsByIdInvitations.mockReturnValue(answer(undefined));
    hooks.useGetEventsByIdAttendanceSummary.mockReturnValue(answer(undefined));
    renderHome();

    expect(
      screen.getByText("No se pudieron cargar las invitaciones."),
    ).toBeTruthy();
    expect(
      screen.getByRole("heading", { name: "Servicio dominical" }),
    ).toBeTruthy();
    expect(screen.getAllByText("No se pudo cargar la asistencia").length).toBe(
      2,
    );
  });
});

describe("HomeToday at the only location of a church", () => {
  it.each([
    ["is not offered without the permission on the church", [], false],
    ["is offered with it", ["attendance.write"], true],
  ])("taking the attendance of its event %s", (_case, onChurch, offered) => {
    hooks.useGetMeOrganizations.mockReturnValue({ data: soleChurchNodes(1) });
    hooks.useGetMePermissions.mockImplementation(
      ({ organizationId }: { organizationId: string }) =>
        answer(
          organizationId === "church"
            ? onChurch
            : ["events.read", "attendance.write"],
        ),
    );
    hooks.useGetEvents.mockReturnValue(
      answer([{ ...service, organization: { id: "church" } }]),
    );

    renderWithTheme(
      <FlagsProvider values={flag}>
        <HomeToday nodeId="location" />
      </FlagsProvider>,
    );

    expect(screen.queryByRole("link", { name: /asistencia/i }) !== null).toBe(
      offered,
    );
  });
});
