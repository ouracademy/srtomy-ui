import { act, cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import NodeLayout from "./[nodeId]/layout";
import { FlagsProvider } from "./flags/FlagsProvider";
import MenuDrawer from "./MenuDrawer";
import { flag, soleChurchNodes } from "./soleLocation.test-utils";

const api = vi.hoisted(() => ({
  nodes: [] as object[],
  loading: false,
  // Held per node, as GET /me/permissions answers.
  held: {} as Record<string, string[]>,
  pathname: "/portal/location",
  replace: vi.fn(),
}));
vi.mock("@/app/(api)/generated", () => ({
  useGetMeOrganizations: () => ({
    data: api.loading ? undefined : api.nodes,
    isLoading: api.loading,
  }),
  useGetMePermissions: ({ organizationId }: { organizationId: string }) => ({
    data: api.held[organizationId] ?? [],
    isLoading: false,
  }),
  useGetOrganizationsById: (id: string) => ({
    data: api.nodes.find((node) => (node as { id: string }).id === id),
  }),
}));
vi.mock("next/navigation", () => ({
  usePathname: () => api.pathname,
  useRouter: () => ({ replace: api.replace }),
}));
vi.mock("./EventsBell", () => ({ EventsBell: () => null }));
vi.mock("./assistant/AssistantProvider", () => ({
  AssistantTrigger: () => null,
}));
vi.mock("./UserMenu", () => ({
  UserMenu: ({ billingChurchId }: { billingChurchId?: string }) => (
    <span data-testid="user-menu">{billingChurchId ?? "sin plan"}</span>
  ),
}));

beforeEach(() => {
  api.nodes = soleChurchNodes(1);
  api.loading = false;
  api.held = {
    church: ["org.read", "org.create_child"],
    location: ["org.read", "members.read"],
  };
  api.pathname = "/portal/location";
  globalThis.history.replaceState(null, "", "/");
});
afterEach(() => {
  cleanup();
  api.replace.mockReset();
});

const withFlag = (ui: React.ReactNode, on: boolean) => (
  <FlagsProvider values={on ? flag : {}}>{ui}</FlagsProvider>
);

const openLayout = (nodeId: string, on = true) =>
  act(async () => {
    render(
      withFlag(
        <NodeLayout params={Promise.resolve({ nodeId })}>la página</NodeLayout>,
        on,
      ),
    );
  });

const openFrame = (nodeId?: string, on = true) =>
  render(withFlag(<MenuDrawer nodeId={nodeId}>contenido</MenuDrawer>, on));

const switcherName = () =>
  screen.getAllByRole("button", { name: /^Cambiar de iglesia/ })[0];

const openPicker = async () => {
  const user = userEvent.setup();
  const [first] = screen.getAllByRole("button", {
    name: /Cambiar de iglesia|Seleccione iglesia/,
  });
  await user.click(first!);
  return within(screen.getByRole("dialog"));
};

describe("the address of a church with a single location", () => {
  it.each([
    ["/portal/church", "", "/portal/location"],
    ["/portal/church/person", "?estado=MEMBER", "/portal/location/person"],
    ["/portal/church/billing", "", "/portal/location/billing"],
    ["/portal/church/no-such-page", "?a=1#b", "/portal/location/no-such-page"],
  ])("opens %s%s as the same page of the location", async (from, rest, to) => {
    api.pathname = from;
    globalThis.history.replaceState(null, "", `${from}${rest}`);
    await openLayout("church");

    expect(api.replace).toHaveBeenCalledExactlyOnceWith(`${to}${rest}`);
    expect(screen.queryByText("la página")).not.toBeInTheDocument();
  });

  it("does not move the location, whose data are the church's", async () => {
    await openLayout("location");

    expect(api.replace).not.toHaveBeenCalled();
    expect(
      screen.getByRole("link", { name: "Datos de la iglesia" }),
    ).toHaveAttribute("href", "/portal/location/location");
  });

  it("paints nothing until the API says how many locations there are", async () => {
    api.loading = true;
    await openLayout("church");

    expect(screen.queryByText("la página")).not.toBeInTheDocument();
    expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
    expect(api.replace).not.toHaveBeenCalled();
  });

  it.each([
    ["the flag off", 1, false],
    ["two locations", 2, true],
    ["no count from the API", undefined, true],
  ])("stays on the church with %s", async (_case, count, on) => {
    api.nodes = soleChurchNodes(count);
    await openLayout("church", on);

    expect(api.replace).not.toHaveBeenCalled();
    expect(screen.getByText("la página")).toBeInTheDocument();
  });
});

describe("the frame of a church with a single location", () => {
  it("names the church with the location under it, and leaves it out of the breadcrumb", () => {
    openFrame("location");

    expect(switcherName()).toHaveAccessibleName(
      /Actual: Iglesia Vida Nueva \/ Sede Principal/,
    );
    expect(screen.getByText("Sede Principal")).toBeInTheDocument();
    const crumbs = screen.getByRole("navigation", { name: "Ruta" });
    expect(crumbs).toHaveTextContent("Iglesia Vida Nueva");
    expect(crumbs).not.toHaveTextContent("Sede Principal");
    expect(screen.getByTestId("user-menu")).toHaveTextContent("location");
  });

  it("reads church › group inside a group", () => {
    openFrame("group");

    const crumbs = screen.getByRole("navigation", { name: "Ruta" });
    expect(crumbs).toHaveTextContent("Iglesia Vida Nueva");
    expect(crumbs).toHaveTextContent("Grupo Mujeres");
    expect(crumbs).not.toHaveTextContent("Sede Principal");
    expect(screen.getByTestId("user-menu")).toHaveTextContent("sin plan");
  });

  it("already shows the location where there is no node, as on Mi espacio", async () => {
    openFrame();

    expect(switcherName()).toHaveAccessibleName(
      /Iglesia Vida Nueva \/ Sede Principal/,
    );
    const picker = await openPicker();
    expect(
      picker.getByRole("link", { name: /Iglesia con una sola sede/ }),
    ).toHaveAttribute("aria-current", "true");
  });

  it("chooses nothing by itself with several churches", () => {
    api.nodes = [
      ...soleChurchNodes(1),
      { id: "other", name: "Iglesia Betel", type: "CHURCH" },
    ];
    openFrame();

    expect(
      screen.queryByRole("button", { name: /^Cambiar de iglesia/ }),
    ).not.toBeInTheDocument();
  });

  it("lists one row for both, and offers another location", async () => {
    openFrame("location");
    const picker = await openPicker();

    const rows = picker.getAllByRole("link", { name: /Sede|Grupo|Iglesia/ });
    expect(rows[0]).toHaveTextContent(
      "Iglesia Vida Nueva › Sede PrincipalIglesia con una sola sede",
    );
    expect(rows[1]).toHaveTextContent("Grupo Mujeres");
    expect(
      picker.getByRole("link", { name: "Agregar otra sede" }),
    ).toHaveAttribute("href", "/portal/location/location/new");
  });

  it("does not offer another location without the permission on the church", async () => {
    api.held = { location: ["org.read", "org.create_child"] };
    openFrame("location");
    const picker = await openPicker();

    expect(
      picker.queryByRole("link", { name: "Agregar otra sede" }),
    ).not.toBeInTheDocument();
  });

  it("finds a very long name by the church or by the location", async () => {
    const name = "Sede ".repeat(30).trim();
    api.nodes = soleChurchNodes(1).map((node) =>
      node.id === "location" ? { ...node, name } : node,
    );
    openFrame("group");
    const picker = await openPicker();

    await userEvent.setup().type(picker.getByLabelText("Buscar"), "nueva");

    expect(
      picker.getByRole("link", { name: /Iglesia con una sola sede/ }),
    ).toHaveTextContent(`Iglesia Vida Nueva › ${name}`);
  });

  it("keeps the row of who only reaches a group closed", async () => {
    api.nodes = soleChurchNodes(1).map((node) => ({
      ...node,
      accessible: node.id === "group",
    }));
    openFrame();

    const picker = await openPicker();
    expect(
      picker.getByRole("link", { name: /Iglesia con una sola sede/ }),
    ).toHaveAttribute("aria-disabled", "true");
  });

  it.each([
    ["the flag off", 1, false],
    ["two locations", 2, true],
  ])("is as before with %s", async (_case, count, on) => {
    api.nodes = soleChurchNodes(count);
    openFrame("location", on);

    expect(screen.getByRole("navigation", { name: "Ruta" })).toHaveTextContent(
      "Sede Principal",
    );
    const picker = await openPicker();
    expect(
      picker.getByRole("link", { name: /^Iglesia Vida Nueva/ }),
    ).toHaveAttribute("href", "/portal/church");
    expect(
      picker.getByRole("link", { name: "Agregar sede en Iglesia Vida Nueva" }),
    ).toHaveAttribute("href", "/portal/church/location/new");
  });
});
