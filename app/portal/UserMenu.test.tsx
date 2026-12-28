import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithTheme } from "@/app/(components)/renderWithTheme.test-utils";
import { palette } from "@/app/src/palette";
import { FlagsProvider } from "@/app/portal/flags/FlagsProvider";
import { UserMenu } from "./UserMenu";

const auth = vi.hoisted(() => ({
  user: { name: "Ana Díaz" } as
    { name?: string; given_name?: string; family_name?: string } | undefined,
  logout: vi.fn(),
}));

const push = vi.hoisted(() => vi.fn());

vi.mock("@auth0/auth0-react", () => ({ useAuth0: () => auth }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

beforeEach(() => {
  auth.user = { name: "Ana Díaz" };
  auth.logout.mockClear();
  push.mockClear();
});

afterEach(cleanup);

describe("UserMenu", () => {
  it("names the button after the full user name", () => {
    render(<UserMenu />);

    expect(screen.getByRole("button", { name: "Ana Díaz" })).toBeTruthy();
  });

  it("renders the first letter of the name, and the full name in the menu", async () => {
    const user = userEvent.setup();
    render(<UserMenu />);

    const initial = screen.getByText("A");
    expect(initial.getAttribute("aria-hidden")).toBe("true");

    await user.click(screen.getByRole("button", { name: "Ana Díaz" }));

    expect(screen.getByText("Ana Díaz")).toBeTruthy();
  });

  it("leads to Mi espacio", async () => {
    const user = userEvent.setup();
    render(<UserMenu nodeId="42" />);

    await user.click(screen.getByRole("button", { name: "Ana Díaz" }));
    await user.click(screen.getByRole("menuitem", { name: "Mi espacio" }));

    expect(push).toHaveBeenCalledWith("/portal/me");
  });

  it("paints the avatar in ink, the primary color of the portal theme", () => {
    renderWithTheme(<UserMenu />);

    expect(screen.getByText("A")).toHaveStyle({
      backgroundColor: palette.ink,
    });
  });

  it("uppercases the initial", () => {
    auth.user = { name: "  ana" };
    render(<UserMenu />);

    expect(screen.getByText("A")).toBeTruthy();
  });

  it("renders the initials of the given and family name", () => {
    auth.user = { name: "Ana Díaz", given_name: "Ana", family_name: "Díaz" };
    render(<UserMenu />);

    expect(screen.getByText("AD").getAttribute("aria-hidden")).toBe("true");
  });

  it("renders no initial when there is no name", () => {
    auth.user = undefined;
    render(<UserMenu />);

    expect(screen.queryByText("A")).toBeNull();
  });

  it("opens the menu with the profile and logout options", async () => {
    const user = userEvent.setup();
    render(<UserMenu />);

    await user.click(screen.getByRole("button", { name: "Ana Díaz" }));

    expect(screen.getByRole("menuitem", { name: "Perfil" })).toBeTruthy();
    expect(
      screen.getByRole("menuitem", { name: "Cerrar sesión" }),
    ).toBeTruthy();
  });

  it("navigates to the profile page when Perfil is clicked", async () => {
    const user = userEvent.setup();
    render(<UserMenu nodeId="42" />);

    await user.click(screen.getByRole("button", { name: "Ana Díaz" }));
    await user.click(screen.getByRole("menuitem", { name: "Perfil" }));

    expect(push).toHaveBeenCalledWith("/portal/42/profile");
  });

  it("closes the menu when Perfil is clicked", async () => {
    const user = userEvent.setup();
    render(<UserMenu nodeId="42" />);

    await user.click(screen.getByRole("button", { name: "Ana Díaz" }));
    await user.click(screen.getByRole("menuitem", { name: "Perfil" }));

    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
  });

  it("logs out when Cerrar sesión is clicked", async () => {
    const user = userEvent.setup();
    render(<UserMenu />);

    await user.click(screen.getByRole("button", { name: "Ana Díaz" }));
    await user.click(screen.getByRole("menuitem", { name: "Cerrar sesión" }));

    expect(auth.logout).toHaveBeenCalledWith({
      logoutParams: { returnTo: window.location.origin },
    });
  });
});

describe("UserMenu entry «Plan y pagos»", () => {
  const open = async (
    props: { nodeId?: string; billingChurchId?: string },
    plansOn: boolean,
  ) => {
    const user = userEvent.setup();
    render(
      <FlagsProvider values={{ release_plans_and_payments: plansOn }}>
        <UserMenu {...props} />
      </FlagsProvider>,
    );
    await user.click(screen.getByRole("button", { name: "Ana Díaz" }));
    return user;
  };

  it("is a menu item below Perfil in a church while the flag is on", async () => {
    await open({ nodeId: "42", billingChurchId: "42" }, true);

    const names = screen
      .getAllByRole("menuitem")
      .map((item) => item.textContent);
    expect(names).toEqual([
      "Mi espacio",
      "Perfil",
      "Plan y pagos",
      "Cerrar sesión",
    ]);
  });

  it("leads to the plan of that church", async () => {
    const user = await open({ nodeId: "42", billingChurchId: "42" }, true);

    await user.click(screen.getByRole("menuitem", { name: "Plan y pagos" }));

    expect(push).toHaveBeenCalledWith("/portal/42/billing");
  });

  it("is not offered outside a church (location, group, ministry)", async () => {
    await open({ nodeId: "42" }, true);

    expect(
      screen.queryByRole("menuitem", { name: "Plan y pagos" }),
    ).not.toBeInTheDocument();
  });

  it("is not offered where there is no node (Mi espacio, profile)", async () => {
    await open({}, true);

    expect(
      screen.queryByRole("menuitem", { name: "Plan y pagos" }),
    ).not.toBeInTheDocument();
  });

  it("is not offered in a church while the flag is off, and the other options stay", async () => {
    await open({ nodeId: "42", billingChurchId: "42" }, false);

    expect(
      screen.queryByRole("menuitem", { name: "Plan y pagos" }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: "Perfil" })).toBeTruthy();
    expect(
      screen.getByRole("menuitem", { name: "Cerrar sesión" }),
    ).toBeTruthy();
  });
});
