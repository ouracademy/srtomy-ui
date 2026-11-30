import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AxiosError, type AxiosResponse } from "axios";
import { afterEach, describe, expect, it, vi } from "vitest";
import SharedEventRoute from "./page";

const auth = vi.hoisted(() => ({
  isAuthenticated: false,
  loginWithRedirect: vi.fn(),
}));

vi.mock("@auth0/auth0-react", () => ({
  useAuth0: () => ({ ...auth, isLoading: false, user: undefined }),
}));
vi.mock("@/app/(api)/generated", () => ({
  useGetPublicEventsBySlug: () => ({
    data: undefined,
    isLoading: false,
    error: new AxiosError("failed", "ERR_BAD_RESPONSE", undefined, undefined, {
      status: 404,
    } as AxiosResponse),
  }),
  postPublicEventsBySlugRegistrations: vi.fn(),
  deletePublicRegistrationsByCancelCode: vi.fn(),
}));

afterEach(() => {
  cleanup();
  auth.isAuthenticated = false;
  vi.clearAllMocks();
});

const renderPage = async () => {
  const params = Promise.resolve({ slug: "cerrado" });
  await act(async () => {
    render(<SharedEventRoute params={params} />);
  });
};

describe("the page of a link that does not open", () => {
  it("offers to sign in and come back to the same link", async () => {
    await renderPage();

    expect(
      screen.getByRole("heading", { name: "No encontrado" }),
    ).toBeInTheDocument();
    await userEvent
      .setup()
      .click(screen.getByRole("button", { name: "Iniciar sesión" }));

    expect(auth.loginWithRedirect).toHaveBeenCalledWith({
      appState: { returnTo: "/e/cerrado" },
    });
  });

  it("does not offer to sign in to who already did", async () => {
    auth.isAuthenticated = true;

    await renderPage();

    expect(
      screen.getByRole("heading", { name: "No encontrado" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Iniciar sesión" }),
    ).not.toBeInTheDocument();
  });
});
