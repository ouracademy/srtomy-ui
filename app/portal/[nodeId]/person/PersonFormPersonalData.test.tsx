import { LocalizationProvider } from "@mui/x-date-pickers";
import { AdapterDateFns } from "@mui/x-date-pickers/AdapterDateFns";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { addYears, subYears } from "date-fns";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PersonForm, type PersonDetailFormData } from "./PersonForm";

vi.mock("@/app/(api)/generated", () => ({
  useGetOrganizationsById: () => ({ data: { name: "Sede", type: "LOCATION" } }),
  useGetOrganizationsByIdPositions: () => ({ data: [], isLoading: false }),
}));

afterEach(cleanup);

const initial: PersonDetailFormData = {
  firstName: "Rosa",
  lastName: "Díaz",
  phoneNumber: "+51999999999",
  email: "",
  memberState: "VISITOR",
  hasBeenBaptized: "NO",
  positions: [],
};

const setup = (
  values: Partial<PersonDetailFormData> = {},
  canSave?: boolean,
) => {
  const submit = vi.fn().mockResolvedValue(undefined);
  render(
    <LocalizationProvider dateAdapter={AdapterDateFns}>
      <PersonForm
        initialValues={{ ...initial, ...values }}
        submit={submit}
        nodeId="n1"
        canSave={canSave}
        actions={<button type="button">Eliminar</button>}
      />
    </LocalizationProvider>,
  );
  return { submit, user: userEvent.setup() };
};

describe("PersonForm personal data", () => {
  it("shows birth date and baptism, and says the age comes by itself", () => {
    setup();

    expect(
      screen.getByRole("group", { name: "Fecha de nacimiento" }),
    ).toBeInTheDocument();
    expect(screen.getByText("La edad se calcula sola.")).toBeInTheDocument();
    expect(
      screen.getByRole("checkbox", { name: "Ya se bautizó" }),
    ).not.toBeChecked();
  });

  it("shows the data without «Guardar cambios» to who cannot edit it", () => {
    setup({}, false);

    expect(
      screen.queryByRole("button", { name: "Guardar cambios" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Eliminar" }),
    ).toBeInTheDocument();
  });

  it("says the age of the person", () => {
    setup({ age: 30 });

    expect(screen.getByText("Tiene 30 años.")).toBeInTheDocument();
  });

  it("works the age out of the birth date, not of what was recorded", () => {
    setup({ birthdate: subYears(new Date(), 36), age: 30 });

    expect(screen.getByText("Tiene 36 años.")).toBeInTheDocument();
  });

  it("says no age for a birth date in the future", () => {
    setup({ birthdate: addYears(new Date(), 2) });

    expect(screen.getByText("La edad se calcula sola.")).toBeInTheDocument();
  });

  it("saves the baptism ticked", async () => {
    const { submit, user } = setup();

    await user.click(screen.getByRole("checkbox", { name: "Ya se bautizó" }));
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));

    await waitFor(() => expect(submit).toHaveBeenCalledOnce());
    expect(submit.mock.calls[0]?.[0]).toMatchObject({
      hasBeenBaptized: "YES",
    });
  });

  it("marks as required only what the form demands", () => {
    setup();

    expect(
      screen.getByText("Los campos con * son obligatorios."),
    ).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Nombre" })).toBeRequired();
    expect(screen.getByRole("textbox", { name: "Apellido" })).toBeRequired();
    expect(
      screen.getByRole("combobox", { name: "Estado en Sede" }),
    ).toHaveAttribute("aria-required", "true");
    expect(
      screen.getByRole("textbox", { name: "Teléfono" }),
    ).not.toBeRequired();
    expect(
      screen.getByRole("textbox", { name: "Correo electrónico" }),
    ).not.toBeRequired();
    expect(
      screen.getByRole("checkbox", { name: "Ya se bautizó" }),
    ).not.toBeRequired();
    expect(screen.getByRole("combobox", { name: /cargos/ })).not.toBeRequired();
  });

  it("does not save an email that is not one and says why", async () => {
    const { submit, user } = setup();

    await user.type(
      screen.getByRole("textbox", { name: "Correo electrónico" }),
      "rosa@",
    );
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));

    expect(
      await screen.findByText("Ingrese un correo válido"),
    ).toBeInTheDocument();
    expect(submit).not.toHaveBeenCalled();
  });

  it("keeps the person's name, state and actions in the header", () => {
    setup();

    expect(screen.getByRole("heading", { name: "Rosa Díaz" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Eliminar" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "En Sede" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Personas" })).toHaveAttribute(
      "href",
      "/portal/n1/person",
    );
  });
});
