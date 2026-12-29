import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  itHidesTheExportWithoutPermission,
  trackDownloads,
} from "@/app/(components)/trackDownloads.test-utils";
import { SnackbarContext } from "@/app/(components)/SnackbarContext";
import { FlagsProvider } from "@/app/portal/flags/FlagsProvider";
import { planError } from "@/app/portal/planError.test-utils";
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

const saved = trackDownloads();

beforeEach(() => {
  api.permissions = ["members.read"];
  api.getPeople.mockReset();
});

const renderButton = (filters = {}) =>
  render(
    <PeopleExportButton
      nodeId="n1"
      searchText=""
      memberState={undefined}
      {...filters}
    />,
  );

describe("PeopleExportButton", () => {
  itHidesTheExportWithoutPermission(renderButton, () => {
    api.permissions = ["events.read"];
  });

  it("exports every page of the filtered list under the node's name", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 11, 14, 10));
    api.getPeople
      .mockResolvedValueOnce({ content: [{ id: "p1" }], totalPages: 2 })
      .mockResolvedValueOnce({ content: [{ id: "p2" }], totalPages: 2 });
    renderButton({ searchText: "ana", memberState: "MEMBER" });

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

  it.each([
    ["leaves a limit of the plan to its dialog", true, 0],
    ["says it could not export with the flag of plans off", false, 1],
  ])("%s", async (_, plansOn, messages) => {
    const showMessage = vi.fn();
    api.getPeople.mockRejectedValue(planError("Sin cupo"));
    render(
      <FlagsProvider values={{ release_plans_and_payments: plansOn }}>
        <SnackbarContext.Provider value={{ message: "", showMessage }}>
          <PeopleExportButton
            nodeId="n1"
            searchText=""
            memberState={undefined}
          />
        </SnackbarContext.Provider>
      </FlagsProvider>,
    );
    const button = screen.getByRole("button", { name: "Exportar a Excel" });

    await userEvent.click(button);

    await waitFor(() => expect(api.getPeople).toHaveBeenCalled());
    await waitFor(() => expect(button).toBeEnabled());
    expect(showMessage).toHaveBeenCalledTimes(messages);
  });
});
