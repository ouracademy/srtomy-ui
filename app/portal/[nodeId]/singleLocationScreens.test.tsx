import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import React from "react";
import { SWRConfig } from "swr";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SnackbarContext } from "@/app/(components)/SnackbarContext";
import { FlagsProvider } from "../flags/FlagsProvider";
import { flag, soleChurchNodes } from "../soleLocation.test-utils";
import LocationPage from "./location/page";
import NewLocationPage from "./location/new/page";
import { DeletePersonButton } from "./person/DeletePersonButton";
import { PersonMemberships } from "./person/PersonMemberships";
import PositionsPage from "./positions/page";
import WhatsAppPage from "./whatsapp/page";

// The case the owner cares most about: who administers only the location, with
// nothing on the church, is offered nothing the API would refuse there.
const everything = [
  "org.read",
  "org.update",
  "org.create_child",
  "members.read",
  "members.write",
  "members.delete",
  "iam.read",
  "iam.manage",
];
// On the only location of a church the API leaves out `members.delete` unless
// it is held on the church too.
const locationAdmin = {
  location: everything.filter((each) => each !== "members.delete"),
};
const churchAdmin = { church: everything, location: everything };

const api = vi.hoisted(() => ({
  nodes: [] as { id: string }[],
  held: {} as Record<string, string[]>,
  access: [] as object[],
  memberships: [] as object[],
  put: vi.fn(),
  post: vi.fn(),
  addOwner: vi.fn(),
  removeOwner: vi.fn(),
  push: vi.fn(),
}));

vi.mock("@/app/(api)/generated", () => {
  const read = (data: unknown) => ({
    data,
    error: undefined,
    isLoading: false,
    mutate: vi.fn(),
  });
  const church = {
    id: "church",
    name: "Iglesia Vida Nueva",
    type: "CHURCH",
    description: "Una familia",
    address: "Av. 1",
  };
  const location = { id: "location", name: "Sede Principal", type: "LOCATION" };
  return {
    useGetMeOrganizations: () => read(api.nodes),
    getGetMeOrganizationsKey: () => "me",
    useGetMe: () => read({ id: "me" }),
    useGetMePermissions: ({ organizationId }: { organizationId: string }) =>
      read(api.held[organizationId] ?? []),
    useGetOrganizationsById: (id: string) =>
      read(id === "church" ? church : location),
    putOrganizationsById: (...args: unknown[]) => api.put(...args),
    putOrganizationsLocationsChildsById: vi.fn(),
    postOrganizationsLocations: (...args: unknown[]) => api.post(...args),
    useGetOrganizationsByIdAccess: () => read(api.access),
    useGetOrganizationsByIdPositions: () => read([]),
    useGetOrganizationsByIdInvitations: () => read([]),
    useGetPositionsSuggestions: () => read([]),
    useGetIamPermissions: () => read([]),
    useGetPeopleById: () => read(undefined),
    useGetPeopleByIdMemberships: () => read(api.memberships),
    postOrganizationsByIdOwners: (...args: unknown[]) => api.addOwner(...args),
    deleteOrganizationsByIdOwnersByBindingId: (...args: unknown[]) =>
      api.removeOwner(...args),
    useGetOrganizationsByIdWhatsapp: () =>
      read({ status: "NOT_CONNECTED", inherited: true }),
    useGetOrganizationsByIdWhatsappLink: () => read({ linked: false }),
  };
});
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: api.push }),
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("./positions/PositionsManager", () => ({
  PositionsManager: () => null,
}));
vi.mock("./whatsapp/MyWhatsAppCard", () => ({ MyWhatsAppCard: () => null }));

beforeEach(() => {
  api.nodes = soleChurchNodes(1) as { id: string }[];
  api.held = locationAdmin;
  api.access = [];
  api.memberships = [];
  api.put.mockReset().mockResolvedValue({});
  api.post.mockReset().mockResolvedValue({ id: "new" });
  api.addOwner.mockReset().mockResolvedValue(undefined);
  api.removeOwner.mockReset().mockResolvedValue(undefined);
  api.push.mockReset();
});
afterEach(cleanup);

const showMessage = vi.fn();
const show = (ui: React.ReactNode, on = true) =>
  act(async () => {
    render(
      <SWRConfig value={{ provider: () => new Map() }}>
        <FlagsProvider values={on ? flag : {}}>
          <SnackbarContext.Provider value={{ message: "", showMessage }}>
            <React.Suspense>{ui}</React.Suspense>
          </SnackbarContext.Provider>
        </FlagsProvider>
      </SWRConfig>,
    );
  });
const at = (nodeId: string) => Promise.resolve({ nodeId });
const button = (name: string | RegExp) =>
  screen.queryByRole("button", { name });

describe("deleting a person from the only location", () => {
  const person = { id: "p1", name: "Ana Díaz" };
  const remove = async (on: boolean) => {
    await show(<DeletePersonButton person={person} nodeId="location" />, on);
    await userEvent.setup().click(button("Eliminar")!);
  };

  it("is not offered to who administers only the location", async () => {
    await show(<DeletePersonButton person={person} nodeId="location" />);

    expect(button("Eliminar")).not.toBeInTheDocument();
  });

  it("says it removes from the church", async () => {
    api.held = churchAdmin;
    await remove(true);

    expect(
      screen.getByText("Eliminar a Ana Díaz de la iglesia"),
    ).toBeInTheDocument();
  });

  it("says it removes from the location with the flag off", async () => {
    api.held = churchAdmin;
    await remove(false);

    expect(
      screen.getByText("Quitar a Ana Díaz de esta sede"),
    ).toBeInTheDocument();
  });
});

describe("«Pertenece a» at a church with a single location", () => {
  const places = [
    {
      organizationId: "church",
      organizationName: "Iglesia Vida Nueva",
      organizationType: "CHURCH",
    },
    {
      organizationId: "location",
      organizationName: "Sede Principal",
      organizationType: "LOCATION",
    },
  ];
  const open = async (on = true) => {
    api.memberships = places;
    await show(
      <PersonMemberships personId="p1" personName="Ana" nodeId="group" />,
      on,
    );
  };
  const state = (place: string) =>
    screen.queryByRole("combobox", { name: `Estado en ${place}` });

  it("has no row of the church", async () => {
    await open();

    expect(state("Sede Principal")).toBeInTheDocument();
    expect(state("Iglesia Vida Nueva")).not.toBeInTheDocument();
  });

  it("does not offer to add the person to the church", async () => {
    await show(
      <PersonMemberships personId="p1" personName="Ana" nodeId="location" />,
    );

    await userEvent
      .setup()
      .click(
        screen.getByRole("combobox", { name: /Agregar a una sede, grupo/ }),
      );

    expect(
      screen.getByRole("option", { name: "Grupo Mujeres" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("option", { name: "Iglesia Vida Nueva" }),
    ).not.toBeInTheDocument();
  });

  it.each([
    ["is not offered without members.delete there", locationAdmin, false],
    ["is offered with it", churchAdmin, true],
  ])("«Quitar» from the location %s", async (_case, held, offered) => {
    api.held = held;
    await open();

    expect(button("Quitar de Sede Principal") !== null).toBe(offered);
  });

  it("is as before with the flag off", async () => {
    await open(false);

    expect(state("Iglesia Vida Nueva")).toBeInTheDocument();
    expect(button("Quitar de Sede Principal")).toBeInTheDocument();
  });
});

describe("Propietarios at the only location", () => {
  const owner = (userId: string) => ({
    bindingId: "b1",
    source: "DIRECT",
    userId,
    email: "me@x.org",
  });
  const openTab = async () => {
    await show(<PositionsPage params={at("location")} />);
    await userEvent.setup().click(button("Propietarios")!);
  };

  it("is not offered to who administers only the location", async () => {
    await show(<PositionsPage params={at("location")} />);

    expect(button("Personas con acceso")).toBeInTheDocument();
    expect(button("Propietarios")).not.toBeInTheDocument();
  });

  it("adds and removes the Owners of the church", async () => {
    api.held = churchAdmin;
    api.access = [owner("me")];
    await openTab();
    const user = userEvent.setup();

    await user.type(
      screen.getByLabelText(/Correo del nuevo Propietario/),
      "otro@x.org",
    );
    await user.click(button("Agregar Propietario")!);
    await user.click(button(/^Quitar Propietario/)!);
    await user.click(button("Eliminar")!);

    expect(api.addOwner).toHaveBeenCalledWith("church", {
      email: "otro@x.org",
    });
    await waitFor(() =>
      expect(api.removeOwner).toHaveBeenCalledWith("church", "b1"),
    );
  });

  it("shows no buttons to an administrator who is not an Owner", async () => {
    api.held = churchAdmin;
    api.access = [owner("someone-else")];
    await openTab();

    expect(screen.getByText("me@x.org")).toBeInTheDocument();
    expect(button("Agregar Propietario")).not.toBeInTheDocument();
    expect(button(/^Quitar Propietario/)).not.toBeInTheDocument();
  });

  it.each([
    ["two locations", 2, true],
    ["the flag off", 1, false],
  ])("is not there with %s", async (_case, count, on) => {
    api.held = churchAdmin;
    api.nodes = soleChurchNodes(count) as { id: string }[];
    await show(<PositionsPage params={at("location")} />, on);

    expect(button("Propietarios")).not.toBeInTheDocument();
  });
});

describe("the data of the only location", () => {
  const churchName = () => screen.queryByLabelText(/^Nombre de la iglesia/);
  const rename = async (name: string) => {
    const user = userEvent.setup();
    await user.clear(churchName()!);
    await user.type(churchName()!, name);
    await user.click(button("Guardar cambios")!);
  };

  it("saves the church's name too, keeping the rest of the church", async () => {
    api.held = churchAdmin;
    await show(<LocationPage params={at("location")} />);
    expect(
      screen.getByRole("heading", { name: "Datos de la sede" }),
    ).toBeInTheDocument();

    await rename("Iglesia Nueva Vida");

    await waitFor(() => expect(api.put).toHaveBeenCalledTimes(2));
    expect(api.put).toHaveBeenLastCalledWith(
      "church",
      expect.objectContaining({
        name: "Iglesia Nueva Vida",
        description: "Una familia",
        address: "Av. 1",
      }),
    );
  });

  it("says what was saved when the church's name fails", async () => {
    api.held = churchAdmin;
    api.put.mockResolvedValueOnce({}).mockRejectedValueOnce(new Error("no"));
    await show(<LocationPage params={at("location")} />);

    await rename("Otra");

    await waitFor(() =>
      expect(showMessage).toHaveBeenCalledWith(
        expect.stringContaining("pero no el nombre de la iglesia"),
      ),
    );
  });

  it.each([
    ["without org.update on the church", locationAdmin, 1, true],
    ["with two locations", churchAdmin, 2, true],
    ["with the flag off", churchAdmin, 1, false],
  ])("has no church name %s", async (_case, held, count, on) => {
    api.held = held;
    api.nodes = soleChurchNodes(count) as { id: string }[];
    await show(<LocationPage params={at("location")} />, on);

    expect(churchName()).not.toBeInTheDocument();
    expect(screen.getByLabelText(/^Nombre/)).toBeInTheDocument();
  });

  it.each([
    ["under the church", true, "church"],
    ["on the node of the address with the flag off", false, "location"],
  ])("registers another location %s", async (_case, on, parent) => {
    await show(<NewLocationPage params={at("location")} />, on);
    const user = userEvent.setup();

    await user.type(screen.getByLabelText(/^Nombre/), "Sede Norte");
    await user.click(button("Guardar")!);

    await waitFor(() =>
      expect(api.post).toHaveBeenCalledWith(
        expect.objectContaining({ parentId: parent }),
      ),
    );
    expect(api.push).toHaveBeenCalledWith(`/portal/${parent}/groups`);
  });
});

// From the location the API calls the church's number inherited, and the
// church's own screen now leads here.
describe("the church's WhatsApp at the only location", () => {
  const connect = () => button("Conectar WhatsApp");

  it("is connected from there by who can edit the church", async () => {
    api.held = churchAdmin;
    await show(<WhatsAppPage params={at("location")} />);

    expect(connect()).toBeInTheDocument();
  });

  it.each([
    ["to who administers only the location", locationAdmin, true],
    ["with the flag off", churchAdmin, false],
  ])("is not offered %s", async (_case, held, on) => {
    api.held = held;
    await show(<WhatsAppPage params={at("location")} />, on);

    expect(connect()).not.toBeInTheDocument();
  });
});
