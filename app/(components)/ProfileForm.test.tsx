import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ProfileForm } from "./ProfileForm";

vi.mock("@auth0/auth0-react", () => ({
  useAuth0: () => ({ user: { email: "marta@example.org" } }),
}));

afterEach(cleanup);

describe("ProfileForm", () => {
  it("shows the email of the account, which nothing requires", () => {
    render(<ProfileForm />);

    const email = screen.getByLabelText("Correo electrónico");
    expect(email).toHaveValue("marta@example.org");
    expect(email).not.toBeRequired();
    expect(screen.queryByText(/son obligatorios/)).not.toBeInTheDocument();
  });
});
