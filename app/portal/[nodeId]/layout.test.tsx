import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import NodeLayout from "./layout";

const permissions = vi.hoisted(() => ({ held: [] as string[] }));

vi.mock("@/app/(api)/generated", () => ({
  useGetOrganizationsById: () => ({
    data: { id: "s", name: "Sede Centro", type: "LOCATION" },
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
});

const renderMenu = async (held: string[]) => {
  permissions.held = held;
  const params = Promise.resolve({ nodeId: "s" });
  await act(async () => {
    render(<NodeLayout params={params}>página</NodeLayout>);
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
