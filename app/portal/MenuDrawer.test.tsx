import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import HomeOutlinedIcon from "@mui/icons-material/HomeOutlined";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithTheme } from "@/app/(components)/renderWithTheme.test-utils";
import { palette } from "@/app/src/palette";
import MenuDrawer from "./MenuDrawer";

const route = vi.hoisted(() => ({ pathname: "/portal/s" }));
vi.mock("next/navigation", () => ({ usePathname: () => route.pathname }));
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
// The bell, the user menu and the assistant have their own tests.
vi.mock("./EventsBell", () => ({ EventsBell: () => null }));
vi.mock("./assistant/AssistantProvider", () => ({
  AssistantTrigger: () => null,
}));
vi.mock("./UserMenu", () => ({
  UserMenu: ({ isChurch }: { isChurch?: boolean }) => (
    <span data-testid="user-menu">{isChurch ? "iglesia" : "otro nodo"}</span>
  ),
}));

const Icon = HomeOutlinedIcon;
const tab = (label: string, position: number) => ({ label, position });
const items = [
  {
    label: "Inicio",
    href: "/portal/s",
    Icon,
    exact: true,
    tab: tab("Inicio", 1),
  },
  {
    label: "Personas",
    href: "/portal/s/person",
    Icon,
    tab: tab("Personas", 2),
  },
  {
    label: "Grupos y ministerios",
    href: "/portal/s/groups",
    Icon,
    tab: tab("Grupos", 4),
  },
  {
    label: "Eventos y cursos",
    href: "/portal/s/event",
    Icon,
    tab: tab("Eventos", 3),
  },
  { label: "Directorio", href: "/portal/s/directory", Icon },
];

beforeEach(() => {
  route.pathname = "/portal/s";
});
afterEach(cleanup);

const sideMenu = () => screen.getByRole("navigation", { name: "Navegación" });
// jsdom is as wide as a desktop, where the phone's bar is not displayed: role
// queries cannot name what is inside it, so it is read by label and text.
const hidden = true;
const phoneBar = () => screen.getByLabelText("Menú del celular");
const inBar = (text: string) =>
  within(phoneBar()).getByText(text).closest("a, button");

describe("MenuDrawer", () => {
  it("shows where the user is and opens the picker from there", async () => {
    const user = userEvent.setup();
    render(<MenuDrawer nodeId="y">contenido</MenuDrawer>);

    const where = within(sideMenu()).getByRole("button", {
      name: "Cambiar de iglesia, sede o grupo. Actual: Iglesia Vida / Sede Centro / Jóvenes",
    });
    expect(where).toHaveTextContent("JóvenesIglesia Vida");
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

  it("traces the path of the node and the current section", () => {
    route.pathname = "/portal/s/person/create";
    render(
      <MenuDrawer nodeId="s" items={items}>
        contenido
      </MenuDrawer>,
    );

    const crumbs = within(
      screen.getByRole("navigation", { name: "Ruta" }),
    ).getAllByRole("listitem");
    expect(crumbs.map((crumb) => crumb.textContent).filter(Boolean)).toEqual([
      "Iglesia Vida",
      "Sede Centro",
      "Personas",
    ]);
    expect(
      within(sideMenu()).getByRole("link", { name: "Personas" }),
    ).toHaveAttribute("aria-current", "page");
  });

  it("always offers Mi espacio at the bottom of the side menu", () => {
    render(<MenuDrawer>contenido</MenuDrawer>);

    expect(
      within(sideMenu()).getByRole("link", { name: "Mi espacio" }),
    ).toHaveAttribute("href", "/portal/me");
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
      within(sideMenu()).getByRole("button", {
        name: "Seleccione iglesia o sede",
      }),
    ).toBeInTheDocument();
  });

  it("says its aside next to the menu and, for phones, under the content", () => {
    render(<MenuDrawer aside={<p>versículo</p>}>contenido</MenuDrawer>);

    expect(within(sideMenu()).getByText("versículo")).toBeInTheDocument();
    expect(screen.getAllByText("versículo")).toHaveLength(2);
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

describe("MenuDrawer on a phone", () => {
  it("has a bottom bar with the main sections and «Más»", () => {
    route.pathname = "/portal/s/event";
    render(
      <MenuDrawer nodeId="s" items={items}>
        contenido
      </MenuDrawer>,
    );

    expect(
      within(phoneBar())
        .getAllByRole("link", { hidden })
        .map((link) => link.textContent),
    ).toEqual(["Inicio", "Personas", "Eventos", "Grupos"]);
    expect(inBar("Más")).toHaveAttribute("aria-haspopup", "dialog");
    expect(inBar("Eventos")).toHaveAttribute("aria-current", "page");
  });

  it("lists only the sections the user has", () => {
    render(
      <MenuDrawer nodeId="s" items={items.slice(3)}>
        contenido
      </MenuDrawer>,
    );

    expect(
      within(phoneBar())
        .getAllByRole("link", { hidden })
        .map((link) => link.textContent),
    ).toEqual(["Eventos"]);
  });

  it("opens a sheet with the rest from «Más», and closes it", async () => {
    const user = userEvent.setup();
    render(
      <MenuDrawer nodeId="s" items={items}>
        contenido
      </MenuDrawer>,
    );

    await user.click(inBar("Más") as Element);

    const sheet = screen.getByRole("dialog", { name: "Más opciones" });
    expect(
      within(sheet)
        .getAllByRole("link")
        .map((link) => link.textContent),
    ).toEqual(["Directorio", "Mi espacio"]);

    await user.click(within(sheet).getByRole("button", { name: "Cerrar" }));
    await vi.waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
  });

  it("has no bottom bar on a screen without sections", () => {
    render(<MenuDrawer>contenido</MenuDrawer>);

    expect(screen.queryByLabelText("Menú del celular")).not.toBeInTheDocument();
  });
});
