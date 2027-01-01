import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Suspense } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SnackbarContext } from "@/app/(components)/SnackbarContext";
import { FlagsProvider } from "@/app/portal/flags/FlagsProvider";
import { planError } from "@/app/portal/planError.test-utils";
import { unhandledRejectionsOf } from "@/app/portal/unhandledRejections.test-utils";
import NewLocationPage from "./page";

const api = vi.hoisted(() => ({ postOrganizationsLocations: vi.fn() }));
vi.mock("@/app/(api)/generated", () => ({
  useGetMeOrganizations: () => ({ data: [] }),
  getGetMeOrganizationsKey: () => ["/v1/me/organizations"],
  postOrganizationsLocations: api.postOrganizationsLocations,
}));
const push = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
const showMessage = vi.fn();

afterEach(() => {
  cleanup();
  api.postOrganizationsLocations.mockReset();
  push.mockReset();
  showMessage.mockReset();
});

// The page reads its params with `React.use`, so it renders once the promise resolves.
const renderPage = (plansOn = false) =>
  act(async () => {
    render(
      <FlagsProvider values={{ release_plans_and_payments: plansOn }}>
        <SnackbarContext.Provider value={{ message: "", showMessage }}>
          <Suspense>
            <NewLocationPage params={Promise.resolve({ nodeId: "church-1" })} />
          </Suspense>
        </SnackbarContext.Provider>
      </FlagsProvider>,
    );
  });

const saveLocation = async () => {
  const user = userEvent.setup();
  await user.type(await screen.findByLabelText(/^Nombre/), "Sede Norte");
  await user.click(screen.getByRole("button", { name: "Guardar" }));
  await waitFor(() =>
    expect(api.postOrganizationsLocations).toHaveBeenCalledOnce(),
  );
};

describe("registering a location", () => {
  it("sends no phone when the phone field was left with only its country code", async () => {
    api.postOrganizationsLocations.mockResolvedValue({ id: "loc-1" });
    await renderPage();
    const user = userEvent.setup();

    await user.type(await screen.findByLabelText(/^Nombre/), "Sede Norte");
    await user.click(screen.getByRole("button", { name: "Guardar" }));

    await waitFor(() =>
      expect(api.postOrganizationsLocations).toHaveBeenCalledOnce(),
    );
    expect(api.postOrganizationsLocations.mock.calls[0]?.[0]).toMatchObject({
      name: "Sede Norte",
      parentId: "church-1",
      phoneNumber: "",
    });
  });

  it.each([
    ["leaves a limit of the plan to its dialog", true, 0],
    ["fails as always on a 402 with the flag of plans off", false, 1],
  ])("%s", async (_, plansOn, unhandled) => {
    api.postOrganizationsLocations.mockRejectedValue(planError("Sin cupo"));
    await renderPage(plansOn);

    const reasons = await unhandledRejectionsOf(saveLocation);

    expect(reasons).toHaveLength(unhandled);
    expect(showMessage).not.toHaveBeenCalled();
    expect(push).not.toHaveBeenCalled();
  });
});
