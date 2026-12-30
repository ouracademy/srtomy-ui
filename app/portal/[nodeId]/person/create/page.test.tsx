import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { LocalizationProvider } from "@mui/x-date-pickers";
import { AdapterDateFns } from "@mui/x-date-pickers/AdapterDateFns";
import { Suspense } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { FlagsProvider } from "@/app/portal/flags/FlagsProvider";
import { planError } from "@/app/portal/planError.test-utils";
import { unhandledRejectionsOf } from "@/app/portal/unhandledRejections.test-utils";
import CreatePerson from "./page";

const api = vi.hoisted(() => ({
  postPeople: vi.fn(),
  postPosition: vi.fn(),
}));
vi.mock("@/app/(api)/generated", () => ({
  useGetOrganizationsByIdPositions: () => ({ data: [], isLoading: false }),
  useGetOrganizationsById: () => ({ data: { name: "Sede", type: "LOCATION" } }),
  useGetPeopleMatches: () => ({ data: undefined }),
  postPeople: api.postPeople,
  postOrganizationsByIdPositions: api.postPosition,
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

afterEach(() => {
  cleanup();
  api.postPeople.mockReset();
  api.postPosition.mockReset();
});

// The page reads its params with `React.use`, so it renders once the promise resolves.
const renderPage = (plansOn = false) =>
  act(async () => {
    render(
      <FlagsProvider values={{ release_plans_and_payments: plansOn }}>
        <LocalizationProvider dateAdapter={AdapterDateFns}>
          <Suspense>
            <CreatePerson params={Promise.resolve({ nodeId: "n1" })} />
          </Suspense>
        </LocalizationProvider>
      </FlagsProvider>,
    );
  });

describe("registering a person", () => {
  it("goes back to the list with Cancelar", async () => {
    await renderPage();

    expect(
      await screen.findByRole("link", { name: "Cancelar" }),
    ).toHaveAttribute("href", "/portal/n1/person");
  });

  it("sends no phone when the phone field was left with only its country code", async () => {
    api.postPeople.mockResolvedValue("p1");
    await renderPage();
    const user = userEvent.setup();

    await user.type(await screen.findByLabelText(/^Nombre/), "Rosa");
    await user.type(screen.getByLabelText(/^Apellido/), "Díaz");
    await user.click(screen.getByRole("button", { name: "Guardar" }));

    await waitFor(() => expect(api.postPeople).toHaveBeenCalledOnce());
    expect(api.postPeople.mock.calls[0]?.[0]).toMatchObject({
      firstName: "Rosa",
      phoneNumber: "",
    });
  });

  it.each([
    ["a 402", planError("Sin cupo"), true],
    ["a 402 with the flag of plans off", planError("Sin cupo"), false],
    ["any other failure", new Error("boom"), true],
  ])(
    "reuses the position it created when saving again after %s",
    async (_, failure, plansOn) => {
      api.postPosition.mockResolvedValue({ id: "pos-1", name: "Ujier" });
      api.postPeople.mockRejectedValueOnce(failure).mockResolvedValueOnce("p1");
      await renderPage(plansOn);
      const user = userEvent.setup();
      await user.type(await screen.findByLabelText(/^Nombre/), "Rosa");
      await user.type(screen.getByLabelText(/^Apellido/), "Díaz");
      await user.type(
        screen.getByRole("combobox", { name: /cargos/ }),
        "Ujier",
      );
      await user.keyboard("{Enter}");
      const save = screen.getByRole("button", { name: "Guardar" });

      await unhandledRejectionsOf(async () => {
        await user.click(save);
        await waitFor(() => expect(api.postPeople).toHaveBeenCalledOnce());
      });
      await waitFor(() => expect(save).toBeEnabled());
      await user.click(save);

      await waitFor(() => expect(api.postPeople).toHaveBeenCalledTimes(2));
      expect(api.postPosition).toHaveBeenCalledOnce();
      expect(api.postPeople.mock.calls[1]?.[0]).toMatchObject({
        positionIds: ["pos-1"],
      });
    },
  );
});
