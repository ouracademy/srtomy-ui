import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import React from "react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SnackbarContext } from "@/app/(components)/SnackbarContext";
import { FlagsProvider } from "../flags/FlagsProvider";
import { flag, soleChurchNodes } from "../soleLocation.test-utils";
import AttendanceEvent from "./event/[id]/attendance/page";
import LocationPage from "./location/page";
import NewLocationPage from "./location/new/page";
import { DeletePersonButton } from "./person/DeletePersonButton";
import PersonPage from "./person/[id]/page";
import { PersonMemberships } from "./person/PersonMemberships";
import PositionsPage from "./positions/page";
import { ProgramPrompt } from "./event/ProgramPrompt";

// The case the owner cares most about: who administers only the location, with
// nothing on the church, is offered nothing the API would refuse there.
const everything = [
  "org.read",
  "org.update",
  "org.create_child",
  "members.read",
  "members.write",
  "members.delete",
  "events.read",
  "events.write",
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
  owners: [] as object[],
  invitations: [] as object[],
  memberships: [] as object[] | undefined,
  positions: [] as object[],
  form: undefined as
    | { initialValues: object; submit: (values: object) => Promise<void> }
    | undefined,
  updatePerson: vi.fn(),
  invite: vi.fn(),
  eventNode: "church",
  put: vi.fn(),
  post: vi.fn(),
  addOwner: vi.fn(),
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
    useGetOrganizationsByIdAccess: (id: string) =>
      read(id === "church" ? api.owners : []),
    useGetOrganizationsByIdPositions: () => read([]),
    useGetOrganizationsByIdInvitations: () => read(api.invitations),
    useGetPositionsSuggestions: () => read([]),
    useGetIamPermissions: () => read([]),
    // SWR asks for nobody when there is no id.
    useGetPeopleById: (id: string) => {
      const person = {
        id: "p1",
        firstName: "Ana",
        lastName: "Díaz",
        email: "ana@x.org",
        age: null,
        birthdate: null,
      };
      return read(id ? person : undefined);
    },
    useGetPeopleByIdMemberships: () => read(api.memberships),
    useGetOrganizationsByIdPeopleByPersonIdPositions: () => read(api.positions),
    putPeopleById: (...args: unknown[]) => api.updatePerson(...args),
    useGetPeople: () => read(undefined),
    postOrganizationsByIdInvitations: (...args: unknown[]) =>
      api.invite(...args),
    postOrganizationsByIdOwners: (...args: unknown[]) => api.addOwner(...args),
    useGetEventsById: () =>
      read({ id: "e1", title: "Culto", organization: { id: api.eventNode } }),
    useGetEventsByIdSharing: () => read(undefined),
    useGetEventsByIdAttendanceSummary: () => read(undefined),
    useGetEvents: () =>
      read([
        {
          id: "congress",
          title: "Congreso",
          organization: { id: "church" },
          start: new Date(2026, 0, 1),
          end: new Date(2026, 0, 3),
          children: [{ id: "s1" }],
        },
      ]),
  };
});
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: api.push }),
}));
vi.mock("./positions/PositionsManager", () => ({
  PositionsManager: () => null,
}));
vi.mock("./person/PersonForm", () => ({
  // The real payload of the form, without its fields: what saving would send.
  toPersonPayload: (
    values: { memberState: string },
    nodeId: string,
    positionIds: string[],
  ) => ({
    memberState: values.memberState,
    organizationId: nodeId,
    positionIds,
  }),
  PersonForm: (props: {
    canSave?: boolean;
    initialValues: object;
    submit: (values: object) => Promise<void>;
  }) => {
    api.form = props;
    return <span>{props.canSave ? "se puede guardar" : "solo lectura"}</span>;
  },
}));
vi.mock("./event/[id]/attendance/DetailTab", () => ({
  DetailTab: () => null,
}));
vi.mock("./event/[id]/attendance/EventHero", () => ({
  EventHero: ({ canEdit }: { canEdit: boolean }) => (
    <span>{canEdit ? "se puede editar" : "solo lectura"}</span>
  ),
}));

beforeEach(() => {
  api.nodes = soleChurchNodes(1);
  api.held = locationAdmin;
  api.owners = [];
  api.invitations = [];
  api.memberships = [{ organizationId: "church", memberState: "MEMBER" }];
  api.positions = [];
  api.updatePerson.mockReset().mockResolvedValue("p1");
  api.invite.mockReset().mockResolvedValue({ invitation: {} });
  globalThis.history.replaceState(null, "", "/");
  api.eventNode = "church";
  api.put.mockReset().mockResolvedValue({});
  api.post.mockReset().mockResolvedValue({ id: "new" });
  api.addOwner.mockReset().mockResolvedValue(undefined);
  api.push.mockReset();
});
afterEach(cleanup);

const showMessage = vi.fn();
const show = (ui: React.ReactNode, on = true) =>
  act(async () => {
    render(
      <FlagsProvider values={on ? flag : {}}>
        <SnackbarContext.Provider value={{ message: "", showMessage }}>
          <React.Suspense>{ui}</React.Suspense>
        </SnackbarContext.Provider>
      </FlagsProvider>,
    );
  });
const at = (nodeId: string) => Promise.resolve({ nodeId });
const button = (name: string | RegExp) =>
  screen.queryByRole("button", { name });

describe("deleting a person from the only location", () => {
  const person = { id: "p1", name: "Ana Díaz" };

  it("is not offered to who administers only the location", async () => {
    await show(<DeletePersonButton person={person} nodeId="location" />);

    expect(button("Eliminar")).not.toBeInTheDocument();
  });

  it("says it removes from the church", async () => {
    api.held = churchAdmin;
    await show(<DeletePersonButton person={person} nodeId="location" />);

    await userEvent.setup().click(button("Eliminar")!);

    expect(
      screen.getByText("Eliminar a Ana Díaz de la iglesia"),
    ).toBeInTheDocument();
  });

  it.each([
    ["is not offered without the church's permission", locationAdmin, false],
    ["is offered with it", churchAdmin, true],
  ])("from the list of places %s", async (_case, held, offered) => {
    api.held = held;
    api.memberships = [
      {
        organizationId: "location",
        organizationName: "Sede Principal",
        organizationType: "LOCATION",
      },
    ];
    await show(
      <PersonMemberships personId="p1" personName="Ana" nodeId="group" />,
    );

    expect(button("Quitar de Sede Principal") !== null).toBe(offered);
  });
});

describe("a person who hangs only from the church", () => {
  const params = () => Promise.resolve({ nodeId: "location", id: "p1" });

  it.each([
    ["cannot be saved", locationAdmin, "solo lectura"],
    ["can be saved", churchAdmin, "se puede guardar"],
  ])("%s", async (_case, held, expected) => {
    api.held = held;
    await show(<PersonPage params={params()} />);

    expect(screen.getByText(expected)).toBeInTheDocument();
  });

  it("keeps their state and positions of the church when saved", async () => {
    api.held = churchAdmin;
    api.positions = [{ id: "pos-1", name: "Diácono", permissions: [] }];
    await show(<PersonPage params={params()} />);

    await act(async () => api.form?.submit(api.form.initialValues));

    expect(api.updatePerson).toHaveBeenCalledWith("p1", {
      memberState: "MEMBER",
      organizationId: "location",
      positionIds: ["pos-1"],
    });
  });

  it.each([
    ["their places could not be read", undefined],
    ["their place in the church could not be read", []],
    [
      "they are only in a group that hangs from the church",
      [{ organizationId: "group-of-the-church" }],
    ],
  ])("is not saved as a visitor when %s", async (_case, memberships) => {
    api.held = churchAdmin;
    api.memberships = memberships;
    await show(<PersonPage params={params()} />);

    expect(screen.getByText("solo lectura")).toBeInTheDocument();
  });

  it.each([
    ["is closed without the church's permissions", ["members.read"], true],
    ["is open with them", everything, false],
  ])("their row of the church %s", async (_case, onChurch, closed) => {
    api.held = { ...locationAdmin, church: onChurch };
    api.memberships = [
      {
        organizationId: "church",
        organizationName: "Iglesia Vida Nueva",
        organizationType: "CHURCH",
        memberState: "MEMBER",
      },
    ];
    await show(
      <PersonMemberships personId="p1" personName="Ana" nodeId="location" />,
    );

    const state = screen.getByRole("combobox", {
      name: "Estado en Iglesia Vida Nueva",
    });
    expect(state.getAttribute("aria-disabled") === "true").toBe(closed);
    expect(button("Quitar de Iglesia Vida Nueva") === null).toBe(closed);
  });

  it("is not mistaken for someone of the location", async () => {
    api.memberships = [{ organizationId: "location" }];
    await show(<PersonPage params={params()} />);

    expect(screen.getByText("se puede guardar")).toBeInTheDocument();
  });
});

describe("inviting from the only location", () => {
  // The API takes, on the only location, who is of the church and not of it.
  it("offers who hangs only from the church, on the location", async () => {
    api.held = {
      location: [...everything, "invitations.send"],
      church: [...everything, "invitations.send"],
    };
    globalThis.history.replaceState(null, "", "?tab=invitaciones&persona=p1");
    await show(<PositionsPage params={at("location")} />);
    const user = userEvent.setup();

    await user.click(button("Enviar invitación")!);

    await waitFor(() =>
      expect(api.invite).toHaveBeenCalledWith(
        "location",
        expect.objectContaining({ personId: "p1" }),
      ),
    );
  });
});

describe("inviting a church-only person without the church's permission", () => {
  beforeEach(() => {
    api.held = {
      location: [...everything, "invitations.send"],
      church: everything,
    };
    api.invitations = [
      { id: "i1", email: "ana@x.org", personId: "p1", emailStatus: "FAILED" },
    ];
    globalThis.history.replaceState(null, "", "?tab=invitaciones&persona=p1");
  });

  it("says who invites them and does not send", async () => {
    await show(<PositionsPage params={at("location")} />);

    expect(screen.getByRole("dialog")).toHaveTextContent(
      "la invita quien administra la iglesia",
    );
    expect(button("Enviar invitación")).toBeDisabled();
  });

  it("does not offer to send their invitation again", async () => {
    globalThis.history.replaceState(null, "", "?tab=invitaciones");
    await show(<PositionsPage params={at("location")} />);

    expect(button(/^Cancelar la invitación/)).toBeInTheDocument();
    expect(button(/^Reenviar/)).not.toBeInTheDocument();
  });

  it("invites who belongs to the location", async () => {
    api.memberships = [{ organizationId: "location" }];
    await show(<PositionsPage params={at("location")} />);

    await userEvent.setup().click(button("Enviar invitación")!);

    await waitFor(() => expect(api.invite).toHaveBeenCalled());
  });
});

describe("Propietarios at the only location", () => {
  const owner = {
    bindingId: "b1",
    source: "DIRECT",
    userId: "me",
    email: "me@x.org",
  };
  const openTab = async () => userEvent.setup().click(button("Propietarios")!);

  it("is not offered to who administers only the location", async () => {
    await show(<PositionsPage params={at("location")} />);

    expect(button("Cargos")).toBeInTheDocument();
    expect(button("Propietarios")).not.toBeInTheDocument();
  });

  it("reads and adds the Owners of the church", async () => {
    api.held = churchAdmin;
    api.owners = [owner];
    await show(<PositionsPage params={at("location")} />);
    await openTab();
    const user = userEvent.setup();

    await user.type(
      screen.getByLabelText(/Correo del nuevo Propietario/),
      "otro@x.org",
    );
    await user.click(button("Agregar Propietario")!);

    expect(api.addOwner).toHaveBeenCalledWith("church", {
      email: "otro@x.org",
    });
  });

  it("only lets an Owner add or remove", async () => {
    api.held = churchAdmin;
    api.owners = [{ ...owner, userId: "someone-else" }];
    await show(<PositionsPage params={at("location")} />);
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
    api.nodes = soleChurchNodes(count);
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
      screen.getByRole("heading", { name: "Datos de la iglesia" }),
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

  it("has no church name without the permission on the church", async () => {
    await show(<LocationPage params={at("location")} />);

    expect(churchName()).not.toBeInTheDocument();
    expect(screen.getByLabelText(/^Nombre de la sede/)).toBeInTheDocument();
  });

  it("has no church name with two locations", async () => {
    api.held = churchAdmin;
    api.nodes = soleChurchNodes(2);
    await show(<LocationPage params={at("location")} />);

    expect(churchName()).not.toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Datos de la sede" }),
    ).toBeInTheDocument();
  });

  it("registers another location under the church", async () => {
    await show(<NewLocationPage params={at("location")} />);
    const user = userEvent.setup();

    await user.type(screen.getByLabelText(/^Nombre/), "Sede Norte");
    await user.click(button("Guardar")!);

    await waitFor(() =>
      expect(api.post).toHaveBeenCalledWith(
        expect.objectContaining({ parentId: "church" }),
      ),
    );
    expect(api.push).toHaveBeenCalledWith("/portal/church/groups");
  });
});

describe("an event of the church listed at the only location", () => {
  const open = () =>
    show(
      <AttendanceEvent
        params={Promise.resolve({ nodeId: "location", id: "e1" })}
      />,
    );

  it("takes the permission held on the church", async () => {
    await open();

    expect(screen.getByText("solo lectura")).toBeInTheDocument();
  });

  it("can be edited when it is the location's", async () => {
    api.eventNode = "location";
    await open();

    expect(screen.getByText("se puede editar")).toBeInTheDocument();
  });

  it.each([
    ["is not offered to who administers only the location", locationAdmin, 0],
    ["is offered to who can write on the church", churchAdmin, 1],
  ])("adding to its program %s", async (_case, held, offered) => {
    api.held = held;
    await show(
      <ProgramPrompt
        nodeId="location"
        picked={{
          start: new Date(2026, 0, 2, 10),
          end: new Date(2026, 0, 2, 11),
        }}
        onChoose={vi.fn()}
      />,
    );

    expect(screen.queryAllByRole("button")).toHaveLength(offered);
  });
});
