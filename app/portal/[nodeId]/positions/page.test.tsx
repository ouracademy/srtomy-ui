import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import PositionsPage from "./page";

const permissions = vi.hoisted(() => ({ held: [] as string[] }));

vi.mock("@/app/(api)/generated", () => {
  const ok = (data: unknown) => () => ({
    data,
    error: undefined,
    isLoading: false,
    mutate: vi.fn(),
  });
  return {
    useGetIamPermissions: ok([]),
    useGetMe: ok({ id: "me", email: "me@x.org" }),
    useGetMeOrganizations: ok([
      { id: "s", name: "Sede", type: "LOCATION", accessible: true },
    ]),
    useGetOrganizationsById: ok({ id: "s", type: "LOCATION" }),
    useGetOrganizationsByIdAccess: ok([]),
    useGetOrganizationsByIdInvitations: ok([]),
    useGetOrganizationsByIdPositions: ok([]),
    useGetPeopleById: ok(undefined),
    useGetPositionsSuggestions: ok([]),
  };
});
vi.mock("@/app/(hooks)/usePermissions", () => ({
  usePermissions: () => ({
    can: (permission: string) => permissions.held.includes(permission),
    isLoading: false,
  }),
}));
// Each panel has its own tests; here only the tabs matter.
vi.mock("./PositionsManager", () => ({ PositionsManager: () => null }));
vi.mock("./InvitationsPanel", () => ({ InvitationsPanel: () => null }));
vi.mock("./AccessManager", () => ({
  AccessList: () => null,
  OwnersPanel: () => null,
}));

afterEach(() => {
  cleanup();
  permissions.held = [];
});

const renderPage = async (held: string[]) => {
  permissions.held = held;
  const params = Promise.resolve({ nodeId: "s" });
  await act(async () => {
    render(<PositionsPage params={params} />);
  });
};

describe("Cargos y accesos", () => {
  it("has the invitations tab for who can invite", async () => {
    await renderPage(["positions.manage", "invitations.send"]);

    expect(
      screen.getByRole("button", { name: "Invitaciones" }),
    ).toBeInTheDocument();
  });

  it("has no invitations tab for who cannot invite", async () => {
    await renderPage(["positions.manage", "iam.read"]);

    expect(screen.getByRole("button", { name: "Cargos" })).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Invitaciones" }),
    ).not.toBeInTheDocument();
  });
});
