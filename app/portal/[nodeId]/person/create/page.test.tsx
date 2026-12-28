import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { LocalizationProvider } from "@mui/x-date-pickers";
import { AdapterDateFns } from "@mui/x-date-pickers/AdapterDateFns";
import { Suspense } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import CreatePerson from "./page";

const api = vi.hoisted(() => ({ postPeople: vi.fn() }));
vi.mock("@/app/(api)/generated", () => ({
  useGetOrganizationsByIdPositions: () => ({ data: [], isLoading: false }),
  useGetOrganizationsById: () => ({ data: { name: "Sede", type: "LOCATION" } }),
  useGetPeopleMatches: () => ({ data: undefined }),
  postPeople: api.postPeople,
  postOrganizationsByIdPositions: vi.fn(),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

afterEach(() => {
  cleanup();
  api.postPeople.mockReset();
});

// The page reads its params with `React.use`, so it renders once the promise resolves.
const renderPage = () =>
  act(async () => {
    render(
      <LocalizationProvider dateAdapter={AdapterDateFns}>
        <Suspense>
          <CreatePerson params={Promise.resolve({ nodeId: "n1" })} />
        </Suspense>
      </LocalizationProvider>,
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
});
