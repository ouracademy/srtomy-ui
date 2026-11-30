import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import InvitationPage from "./page";

const loginWithRedirect = vi.hoisted(() => vi.fn());

vi.mock("@auth0/auth0-react", () => ({
  useAuth0: () => ({
    isAuthenticated: false,
    isLoading: false,
    loginWithRedirect,
    logout: vi.fn(),
    user: undefined,
  }),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/app/(api)/generated", () => ({
  getGetMeOrganizationsKey: () => ["/v1/me/organizations"],
  postInvitationsByTokenAccept: vi.fn(),
  useGetMe: () => ({ data: undefined }),
  useGetPublicInvitationsByToken: () => ({
    data: {
      email: "luis@x.org",
      organizationName: "Sede Centro",
      status: "PENDING",
    },
    error: undefined,
  }),
}));

afterEach(cleanup);

describe("the page of an invitation", () => {
  it("signs in with the invited email and comes back to the invitation", async () => {
    const params = Promise.resolve({ token: "tok123" });
    await act(async () => {
      render(<InvitationPage params={params} />);
    });

    await userEvent
      .setup()
      .click(
        screen.getByRole("button", { name: "Iniciar sesión o crear cuenta" }),
      );

    expect(loginWithRedirect).toHaveBeenCalledWith({
      appState: { returnTo: "/invitacion/tok123" },
      authorizationParams: { login_hint: "luis@x.org" },
    });
  });
});
