import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { RequireAuth } from "./RequireAuth";

const login = vi.hoisted(() => vi.fn());
vi.mock("@auth0/auth0-react", () => ({
  useAuth0: () => ({
    isLoading: false,
    isAuthenticated: false,
    loginWithRedirect: login,
  }),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  globalThis.history.replaceState(null, "", "/");
});

const visit = (path: string) => {
  globalThis.history.replaceState(null, "", path);
  render(<RequireAuth>dentro</RequireAuth>);
};

describe("RequireAuth", () => {
  it("brings back to the payment result after signing in again", () => {
    visit("/portal/c1/billing?pago=completado");

    expect(login).toHaveBeenCalledWith({
      appState: { returnTo: "/portal/c1/billing?pago=completado" },
    });
  });

  it.each(["/portal/c1/billing", "/portal/c1/person?pago=completado"])(
    "signs in as always from %s",
    (path) => {
      visit(path);

      expect(login).toHaveBeenCalledWith(undefined);
    },
  );
});
