import { act, cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { FlagsProvider } from "@/app/portal/flags/FlagsProvider";
import NodeLayout from "./layout";
import type { PortalMenuItem } from "../PortalMenu";

const permissions = vi.hoisted(() => ({ held: [] as string[] }));

const node = vi.hoisted(() => ({ type: "LOCATION" }));
vi.mock("next/navigation", () => ({
  usePathname: () => "/portal/s",
  useRouter: () => ({ replace: vi.fn() }),
}));
vi.mock("@/app/(api)/generated", () => ({
  useGetMeOrganizations: () => ({ data: [] }),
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
vi.mock("../MenuDrawer", async () => {
  const { PortalMenu } = await import("../PortalMenu");
  return {
    default: ({ items }: { items: PortalMenuItem[] }) => (
      <PortalMenu items={items} />
    ),
  };
});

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
    expect(
      screen.getByRole("link", { name: "Datos de la sede" }),
    ).toHaveAttribute("href", "/portal/s/location");
  });
});

describe("names that follow the type of the node", () => {
  it.each([
    ["CHURCH", "Datos de la iglesia", "Sedes"],
    ["LOCATION", "Datos de la sede", "Grupos y ministerios"],
    ["GROUP", "Datos del grupo", "Grupos"],
    ["MINISTRY", "Datos del ministerio", "Grupos"],
  ])("of a %s are «%s» and «%s»", async (type, data, children) => {
    node.type = type;
    await renderMenu(["org.read", "members.read"]);

    expect(screen.getByRole("link", { name: data })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: children })).toBeInTheDocument();
  });

  it("groups the administration apart and calls the summary «Inicio»", async () => {
    await renderMenu(["org.read", "members.read"]);

    const admin = screen.getByRole("list", { name: "Administrar" });
    expect(
      within(admin)
        .getAllByRole("link")
        .map((link) => link.textContent),
    ).toEqual(["Datos de la sede", "Cargos y accesos", "WhatsApp"]);
    expect(screen.getByRole("link", { name: "Inicio" })).toHaveAttribute(
      "href",
      "/portal/s",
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
