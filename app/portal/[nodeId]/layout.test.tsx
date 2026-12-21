import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { FlagsProvider } from "@/app/portal/flags/FlagsProvider";
import NodeLayout from "./layout";

const permissions = vi.hoisted(() => ({ held: [] as string[] }));

const node = vi.hoisted(() => ({ type: "LOCATION" }));
vi.mock("@/app/(api)/generated", () => ({
  useGetOrganizationsById: () => ({
    data: { id: "s", name: "Sede Centro", type: node.type },
  }),
}));
vi.mock("@/app/(hooks)/usePermissions", () => ({
  usePermissions: () => ({
    can: (permission: string) => permissions.held.includes(permission),
    isLoading: false,
  }),
}));
// The frame (top bar, picker) has its own tests; here only the menu matters.
vi.mock("../MenuDrawer", () => ({
  default: ({ listDrawer }: { listDrawer: React.ReactNode }) => (
    <>{listDrawer}</>
  ),
}));

afterEach(() => {
  cleanup();
  permissions.held = [];
  node.type = "LOCATION";
});

const renderMenu = async (held: string[], plansOn = false) => {
  permissions.held = held;
  const params = Promise.resolve({ nodeId: "s" });
  await act(async () => {
    render(
      <FlagsProvider values={{ release_plans_and_payments: plansOn }}>
        <NodeLayout params={params}>página</NodeLayout>
      </FlagsProvider>,
    );
  });
};

describe("menu of a node", () => {
  it("offers the events to who can read them", async () => {
    await renderMenu(["org.read", "events.read"]);

    expect(
      screen.getByRole("link", { name: "Eventos y cursos" }),
    ).toHaveAttribute("href", "/portal/s/event");
  });

  it("hides the events from who cannot read them", async () => {
    await renderMenu(["org.read", "members.read"]);

    expect(
      screen.queryByRole("link", { name: "Eventos y cursos" }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Personas" })).toBeInTheDocument();
  });

  it("hides the administration from who can only read the node and its events", async () => {
    await renderMenu(["org.read", "events.read"]);

    expect(
      screen.queryByRole("link", { name: "Personas" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Cargos y accesos" }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Sede" })).toHaveAttribute(
      "href",
      "/portal/s/location",
    );
  });
});

describe("menu entry «Plan y pagos»", () => {
  // It moved to the user menu (see UserMenu): the side menu never offers it.
  it.each([
    ["a church with the flag on", "CHURCH", true],
    ["a church with the flag off", "CHURCH", false],
    ["a location with the flag on", "LOCATION", true],
  ])("is not in the side menu of %s", async (_name, type, plansOn) => {
    node.type = type;
    await renderMenu(["org.read", "members.read"], plansOn);

    expect(
      screen.queryByRole("link", { name: "Plan y pagos" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText("Plan y pagos")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Personas" })).toBeInTheDocument();
  });
});
