import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import HomeOutlinedIcon from "@mui/icons-material/HomeOutlined";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithTheme } from "@/app/(components)/renderWithTheme.test-utils";
import { palette } from "@/app/src/palette";
import { FlagsProvider } from "@/app/portal/flags/FlagsProvider";
import MenuDrawer from "./MenuDrawer";

const route = vi.hoisted(() => ({ pathname: "/portal/s" }));
const push = vi.hoisted(() => vi.fn());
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
vi.mock("next/navigation", () => ({
  usePathname: () => route.pathname,
  useRouter: () => ({ push }),
}));
vi.mock("@/app/(api)/generated", () => ({
  useGetMeOrganizations: () => ({
    data: api.isLoading ? undefined : api.nodes,
  }),
}));
vi.mock("@auth0/auth0-react", () => ({
  useAuth0: () => ({ user: { name: "Ana Díaz" }, logout: vi.fn() }),
}));
vi.mock("../(hooks)/usePermissions", () => ({
  usePermissions: () => ({ can: () => false, isLoading: false }),
}));
// The bell and the assistant have their own tests.
vi.mock("./EventsBell", () => ({ EventsBell: () => null }));
vi.mock("./assistant/AssistantProvider", () => ({
  AssistantTrigger: () => null,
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
  api.isLoading = false;
  push.mockClear();
});
afterEach(cleanup);

const sideMenu = () => screen.getByRole("navigation", { name: "Navegación" });
// jsdom is as wide as a desktop, where the phone's bar is not displayed: role
// queries cannot name what is inside it, so it is read by label and text.
const hidden = true;
const phoneBar = () => screen.getByLabelText("Menú del celular");
const inBar = (text: string) =>
  within(phoneBar()).getByText(text).closest("a, button");

const withPlansOn = (nodeId?: string) => (
  <FlagsProvider values={{ release_plans_and_payments: true }}>
    <MenuDrawer nodeId={nodeId}>contenido</MenuDrawer>
  </FlagsProvider>
);

const userMenuEntries = () =>
  screen.getAllByRole("menuitem").map((item) => item.textContent);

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

  it("offers in the open user menu what each node allows as the user changes node", async () => {
    const user = userEvent.setup();
    const { rerender } = render(withPlansOn("c"));
    await user.click(screen.getByRole("button", { name: "Ana Díaz" }));
    expect(userMenuEntries()).toEqual([
      "Mi espacio",
      "Perfil",
      "Plan y pagos",
      "Cerrar sesión",
    ]);

    // Location, ministry, group and Mi espacio (no node).
    for (const nodeId of ["s", "y", "g", undefined]) {
      rerender(withPlansOn(nodeId));
      expect(userMenuEntries()).toEqual([
        "Mi espacio",
        "Perfil",
        "Cerrar sesión",
      ]);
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

    expect(userMenuEntries()).toEqual([
      "Mi espacio",
      "Perfil",
      "Cerrar sesión",
    ]);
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
