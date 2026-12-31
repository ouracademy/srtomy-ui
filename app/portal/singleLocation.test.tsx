import { act, cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SWRConfig } from "swr";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import NodeLayout from "./[nodeId]/layout";
import { FlagsProvider } from "./flags/FlagsProvider";
import MenuDrawer from "./MenuDrawer";
import { flag, soleChurchNodes } from "./soleLocation.test-utils";

const api = vi.hoisted(() => ({
  nodes: [] as { id: string }[],
  loading: false,
  failed: false,
  // Held per node, as GET /me/permissions answers.
  held: {} as Record<string, string[]>,
  pathname: "/portal/location",
  replace: vi.fn(),
}));
vi.mock("@/app/(api)/generated", () => ({
  useGetMeOrganizations: () => ({
    data: api.loading || api.failed ? undefined : api.nodes,
    error: api.failed ? new Error("no") : undefined,
  }),
  useGetMePermissions: ({ organizationId }: { organizationId: string }) => ({
    data: api.held[organizationId] ?? [],
    isLoading: false,
  }),
  getMePermissions: async ({ organizationId }: { organizationId: string }) =>
    api.held[organizationId] ?? [],
  useGetOrganizationsById: (id: string) => ({
    data: api.nodes.find((node) => node.id === id),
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
  api.failed = false;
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

// Each render reads anew: SWR's cache outlives a test.
const withFlag = (ui: React.ReactNode, on: boolean) => (
  <SWRConfig value={{ provider: () => new Map() }}>
    <FlagsProvider values={on ? flag : {}}>{ui}</FlagsProvider>
  </SWRConfig>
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
    [
      "/portal/church/whatsapp",
      "?conexion=completada",
      "/portal/location/whatsapp",
    ],
    ["/portal/church/no-such-page", "?a=1#b", "/portal/location/no-such-page"],
  ])("opens %s%s as the same page of the location", async (from, rest, to) => {
    api.pathname = from;
    globalThis.history.replaceState(null, "", `${from}${rest}`);
    await openLayout("church");

    expect(api.replace).toHaveBeenCalledExactlyOnceWith(`${to}${rest}`);
    expect(screen.queryByText("la página")).not.toBeInTheDocument();
  });

  it("does not move the location", async () => {
    await openLayout("location");

    expect(api.replace).not.toHaveBeenCalled();
    expect(screen.getByText("la página")).toBeInTheDocument();
  });

  it("paints nothing until the API says how many locations there are", async () => {
    api.loading = true;
    await openLayout("church");

    expect(screen.queryByText("la página")).not.toBeInTheDocument();
    expect(api.replace).not.toHaveBeenCalled();
  });

  it("shows the church when the list fails", async () => {
    api.failed = true;
    await openLayout("church");

    expect(screen.getByText("la página")).toBeInTheDocument();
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
  const where = () =>
    screen.getAllByRole("button", { name: /^Cambiar de iglesia/ });

  it("already shows the location where there is no node, as on Mi espacio", async () => {
    openFrame();

    for (const button of where()) {
      expect(button).toHaveAccessibleName(
        /Actual: Iglesia Vida Nueva \/ Sede Principal/,
      );
    }
    expect(
      screen.queryByRole("navigation", { name: "Ruta" }),
    ).not.toBeInTheDocument();
    const picker = await openPicker();
    expect(
      picker.getByRole("link", { name: /Sede Principal/ }),
    ).toHaveAttribute("aria-current", "true");
  });

  it("chooses nothing by itself with several churches", () => {
    api.nodes = [
      ...soleChurchNodes(1),
      { id: "other", name: "Iglesia Betel", type: "CHURCH" },
    ] as { id: string }[];
    openFrame();

    expect(
      screen.queryByRole("button", { name: /^Cambiar de iglesia/ }),
    ).not.toBeInTheDocument();
  });

  it("lists only the location, and offers another one", async () => {
    openFrame("location");
    const picker = await openPicker();

    const list = picker.getByRole("list", { name: /Iglesias/ });
    await vi.waitFor(() =>
      expect(within(list).getAllByRole("link")).toHaveLength(1),
    );
    expect(within(list).getByRole("link")).toHaveTextContent(
      "Sede PrincipalIglesia Vida Nueva",
    );
    expect(
      picker.getByRole("link", { name: "Agregar otra sede" }),
    ).toHaveAttribute("href", "/portal/location/location/new");
  });

  it("lists the groups to who does not read the members of the location", async () => {
    api.held = { location: ["org.read"] };
    openFrame("group");
    const picker = await openPicker();

    expect(
      await picker.findByRole("link", { name: /Grupo Mujeres/ }),
    ).toHaveAttribute("href", "/portal/group");
    expect(
      picker.queryByRole("link", { name: "Agregar otra sede" }),
    ).not.toBeInTheDocument();
  });

  it("finds a very long name by the church", async () => {
    const name = "Sede ".repeat(30).trim();
    api.nodes = soleChurchNodes(1).map((node) =>
      node.id === "location" ? { ...node, name } : node,
    );
    openFrame("location");
    const picker = await openPicker();

    await userEvent.setup().type(picker.getByLabelText("Buscar"), "nueva");

    expect(picker.getByRole("link", { name: /Sede Sede/ })).toHaveTextContent(
      `${name}Iglesia Vida Nueva`,
    );
  });

  it("puts «Iglesia» below the locations when there are two", async () => {
    api.nodes = soleChurchNodes(2);
    openFrame("location");
    const picker = await openPicker();

    const list = picker.getByRole("list", { name: /Iglesias/ });
    const links = within(list).getAllByRole("link");
    expect(links.at(-1)).toHaveTextContent("IglesiaIglesia Vida Nueva");
    expect(links.at(-1)).toHaveAttribute("href", "/portal/church");
    expect(links.at(-1)?.closest("li")).toHaveStyle({
      borderTopStyle: "solid",
    });
  });

  it.each([
    ["to who holds it on the location", ["billing.manage"], "location"],
    ["to nobody else", ["org.update"], "sin plan"],
  ])("offers «Plan y pagos» %s", (_case, held, expected) => {
    api.held = { location: held };
    openFrame("location");

    expect(screen.getByTestId("user-menu")).toHaveTextContent(expected);
  });

  it.each([
    ["the flag off", 1, false],
    ["two locations", 2, true],
  ])("offers no plan on the location with %s", (_case, count, on) => {
    api.nodes = soleChurchNodes(count);
    api.held = { location: ["billing.manage"] };
    openFrame("location", on);

    expect(screen.getByTestId("user-menu")).toHaveTextContent("sin plan");
  });

  it("is as before with the flag off", async () => {
    openFrame("location", false);

    const picker = await openPicker();
    const list = picker.getByRole("list", { name: /Iglesias/ });
    expect(within(list).getAllByRole("link")).toHaveLength(3);
    for (const link of within(list).getAllByRole("link")) {
      expect(link.closest("li")).not.toHaveStyle({ borderTopStyle: "solid" });
    }
    expect(
      picker.getByRole("link", { name: "Agregar sede en Iglesia Vida Nueva" }),
    ).toHaveAttribute("href", "/portal/church/location/new");
  });
});
