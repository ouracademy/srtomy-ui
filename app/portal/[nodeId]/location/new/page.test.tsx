import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Suspense } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import NewLocationPage from "./page";

const api = vi.hoisted(() => ({ postOrganizationsLocations: vi.fn() }));
vi.mock("@/app/(api)/generated", () => ({
  useGetMeOrganizations: () => ({ data: [] }),
  getGetMeOrganizationsKey: () => ["/v1/me/organizations"],
  postOrganizationsLocations: api.postOrganizationsLocations,
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

afterEach(() => {
  cleanup();
  api.postOrganizationsLocations.mockReset();
});

// The page reads its params with `React.use`, so it renders once the promise resolves.
const renderPage = () =>
  act(async () => {
    render(
      <Suspense>
        <NewLocationPage params={Promise.resolve({ nodeId: "church-1" })} />
      </Suspense>,
    );
  });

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
});
