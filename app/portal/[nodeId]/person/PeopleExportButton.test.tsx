import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FlagsProvider } from "@/app/portal/flags/FlagsProvider";
import { PeopleExportButton } from "./PeopleExportButton";

const api = vi.hoisted(() => ({
  getPeople: vi.fn(),
  permissions: ["members.read"],
}));

vi.mock("@/app/(api)/generated", () => ({
  getPeople: api.getPeople,
  useGetMePermissions: () => ({ data: api.permissions, isLoading: false }),
  useGetOrganizationsById: () => ({ data: { name: "Iglesia Central" } }),
}));

let saved: string[] = [];

beforeEach(() => {
  saved = [];
  api.permissions = ["members.read"];
  api.getPeople.mockReset();
  URL.createObjectURL = vi.fn(() => "blob:local");
  URL.revokeObjectURL = vi.fn();
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
    this: HTMLAnchorElement,
  ) {
    saved.push(this.download);
  });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const renderButton = (flagOn: boolean, filters = {}) =>
  render(
    <FlagsProvider values={{ release_excel_export: flagOn }}>
      <PeopleExportButton
        nodeId="n1"
        searchText=""
        memberState={undefined}
        {...filters}
      />
    </FlagsProvider>,
  );

describe("PeopleExportButton", () => {
  it("is not there while the flag is off", () => {
    renderButton(false);
    expect(
      screen.queryByRole("button", { name: "Exportar a Excel" }),
    ).not.toBeInTheDocument();
  });

  it("is not there for whoever cannot see the people", () => {
    api.permissions = ["events.read"];
    renderButton(true);
    expect(
      screen.queryByRole("button", { name: "Exportar a Excel" }),
    ).not.toBeInTheDocument();
  });

  it("exports every page of the filtered list under the node's name", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 11, 14, 10));
    api.getPeople
      .mockResolvedValueOnce({ content: [{ id: "p1" }], totalPages: 2 })
      .mockResolvedValueOnce({ content: [{ id: "p2" }], totalPages: 2 });
    renderButton(true, { searchText: "ana", memberState: "MEMBER" });

    await userEvent.click(
      screen.getByRole("button", { name: "Exportar a Excel" }),
    );

    await waitFor(() =>
      expect(saved).toEqual(["personas-iglesia-central-2026-12-14.xlsx"]),
    );
    expect(api.getPeople.mock.calls.map(([params]) => params)).toEqual([
      {
        organizationId: "n1",
        searchText: "ana",
        memberState: "MEMBER",
        page: 0,
        size: 100,
      },
      {
        organizationId: "n1",
        searchText: "ana",
        memberState: "MEMBER",
        page: 1,
        size: 100,
      },
    ]);
    vi.useRealTimers();
  });
});
