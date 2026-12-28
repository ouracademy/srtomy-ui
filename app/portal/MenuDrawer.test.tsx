import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderWithTheme } from "@/app/(components)/renderWithTheme.test-utils";
import { palette } from "@/app/src/palette";
import MenuDrawer from "./MenuDrawer";

vi.mock("@/app/(api)/generated", () => ({
  useGetMeOrganizations: () => ({
    data: [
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
    ],
  }),
}));
vi.mock("../(hooks)/usePermissions", () => ({
  usePermissions: () => ({ can: () => false, isLoading: false }),
}));
// The bell and the user menu have their own tests.
vi.mock("./EventsBell", () => ({ EventsBell: () => null }));
vi.mock("./UserMenu", () => ({
  UserMenu: ({ isChurch }: { isChurch?: boolean }) => (
    <span data-testid="user-menu">{isChurch ? "iglesia" : "otro nodo"}</span>
  ),
}));

afterEach(cleanup);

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

  it("divides the dark side menu with its own faint line", () => {
    renderWithTheme(<MenuDrawer nodeId="s">contenido</MenuDrawer>);

    expect(screen.getByRole("separator", { hidden: true })).toHaveStyle({
      borderColor: palette.nightLine,
    });
  });

  it("asks to choose a church or location outside a node", () => {
    render(<MenuDrawer>contenido</MenuDrawer>);

    expect(
      screen.getByRole("button", { name: "Seleccione iglesia o sede" }),
    ).toBeInTheDocument();
  });

  it("tells the user menu whether the current node is a church", () => {
    const { rerender } = render(<MenuDrawer nodeId="c">contenido</MenuDrawer>);
    expect(screen.getByTestId("user-menu")).toHaveTextContent("iglesia");

    rerender(<MenuDrawer nodeId="s">contenido</MenuDrawer>);
    expect(screen.getByTestId("user-menu")).toHaveTextContent("otro nodo");

    rerender(<MenuDrawer>contenido</MenuDrawer>);
    expect(screen.getByTestId("user-menu")).toHaveTextContent("otro nodo");
  });
});
