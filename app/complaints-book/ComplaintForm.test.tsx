import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import ComplaintForm from "./ComplaintForm";

vi.mock("@/app/(api)/generated", () => ({ postComplaints: vi.fn() }));

afterEach(cleanup);

describe("ComplaintForm", () => {
  it("marks its required fields, not the email or the comment, and says what the asterisk means", () => {
    render(
      <ComplaintForm
        initialValues={{
          firstName: "",
          lastName: "",
          dni: "",
          address: "",
          email: "",
          comment: "",
        }}
      />,
    );

    for (const name of ["Nombre", "Apellido", "DNI", "Dirección"]) {
      expect(screen.getByRole("textbox", { name })).toBeRequired();
    }
    for (const name of ["Email", "Deja tu comentario"]) {
      expect(screen.getByRole("textbox", { name })).not.toBeRequired();
    }
    expect(
      screen.getByText("Los campos con * son obligatorios."),
    ).toBeInTheDocument();
  });
});
