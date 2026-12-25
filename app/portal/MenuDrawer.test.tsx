import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FlagsProvider } from "@/app/portal/flags/FlagsProvider";
import MenuDrawer from "./MenuDrawer";

const api = vi.hoisted(() => ({
  isLoading: false,
  nodes: [
    { id: "c", name: "Iglesia Vida", type: "CHURCH", accessible: true },
    {
      id: "s",
      name: "Sede Centro",
      type: "LOCATION",
      parentId: "c",
      accessible: true,
    },
    {
      id: "y",
      name: "Jóvenes",
      type: "MINISTRY",
      parentId: "s",
      accessible: true,
    },
    {
      id: "g",
      name: "Célula Norte",
      type: "GROUP",
      parentId: "s",
      accessible: true,
    },
  ],
}));
const push = vi.hoisted(() => vi.fn());

vi.mock("@/app/(api)/generated", () => ({
  useGetMeOrganizations: () => ({
    data: api.isLoading ? undefined : api.nodes,
  }),
}));
vi.mock("@auth0/auth0-react", () => ({
  useAuth0: () => ({ user: { name: "Ana Díaz" }, logout: vi.fn() }),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("../(hooks)/usePermissions", () => ({
  usePermissions: () => ({ can: () => false, isLoading: false }),
}));
// The bell has its own tests.
vi.mock("./EventsBell", () => ({ EventsBell: () => null }));
beforeEach(() => {
  api.isLoading = false;
  push.mockClear();
});

afterEach(cleanup);

const withPlansOn = (nodeId?: string) => (
  <FlagsProvider values={{ release_plans_and_payments: true }}>
    <MenuDrawer nodeId={nodeId}>contenido</MenuDrawer>
  </FlagsProvider>
);

const userMenuEntries = () =>
  screen.getAllByRole("menuitem").map((item) => item.textContent);

describe("MenuDrawer", () => {
  it("shows where the user is in the top bar and opens the picker from it", async () => {
    const user = userEvent.setup();
    render(<MenuDrawer nodeId="y">contenido</MenuDrawer>);

    const where = screen.getByRole("button", {
      name: "Cambiar de iglesia, sede o grupo. Actual: Iglesia Vida / Sede Centro / Jóvenes",
    });
    expect(where).toHaveTextContent("Sede Centro › Jóvenes");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    await user.click(where);

    const picker = screen.getByRole("dialog");
    expect(
      within(picker).getByRole("textbox", { name: "Buscar" }),
    ).toBeInTheDocument();
    expect(
      within(picker).getByRole("link", { name: /jóvenes/i }),
    ).toBeInTheDocument();
  });

  it("asks to choose a church or location outside a node", () => {
    render(<MenuDrawer>contenido</MenuDrawer>);

    expect(
      screen.getByRole("button", { name: "Seleccione iglesia o sede" }),
    ).toBeInTheDocument();
  });

  it("offers in the open user menu what each node allows as the user changes node", async () => {
    const user = userEvent.setup();
    const { rerender } = render(withPlansOn("c"));
    await user.click(screen.getByRole("button", { name: "Ana Díaz" }));
    expect(userMenuEntries()).toEqual([
      "Perfil",
      "Plan y pagos",
      "Cerrar sesión",
    ]);

    // Location, ministry, group and Mi espacio (no node).
    for (const nodeId of ["s", "y", "g", undefined]) {
      rerender(withPlansOn(nodeId));
      expect(userMenuEntries()).toEqual(["Perfil", "Cerrar sesión"]);
    }

    rerender(withPlansOn("c"));
    await user.click(screen.getByRole("menuitem", { name: "Plan y pagos" }));
    expect(push).toHaveBeenCalledWith("/portal/c/billing");
  });

  it("does not offer «Plan y pagos» while the organizations of the user load", async () => {
    api.isLoading = true;
    const user = userEvent.setup();
    render(withPlansOn("c"));

    await user.click(screen.getByRole("button", { name: "Ana Díaz" }));

    expect(userMenuEntries()).toEqual(["Perfil", "Cerrar sesión"]);
  });
});
