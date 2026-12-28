import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { LocalizationProvider } from "@mui/x-date-pickers";
import { AdapterDateFns } from "@mui/x-date-pickers/AdapterDateFns";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CustomRecurrenceDialog } from "./CustomRecurrenceDialog";
import { PhoneField } from "./PhoneField";
import { noRecurrence } from "./recurrence";
import { emptyTicket, noRegistration } from "./registration";
import { RegistrationFields } from "./RegistrationFields";
import { RequiredFieldsNote } from "./RequiredFieldsNote";

afterEach(cleanup);

const NOTE = "Los campos con * son obligatorios.";

describe("RequiredFieldsNote", () => {
  it("says what the asterisk means", () => {
    render(<RequiredFieldsNote />);

    expect(screen.getByText(NOTE)).toBeInTheDocument();
  });
});

describe("required fields of the shared pieces", () => {
  it.each([
    [true, true],
    [false, false],
  ])("a phone field marked %s is exposed so", (required, exposed) => {
    render(
      <PhoneField
        label="Teléfono"
        value=""
        onChange={vi.fn()}
        required={required}
      />,
    );

    const field = screen.getByRole("textbox", { name: "Teléfono" });
    expect(field.hasAttribute("required")).toBe(exposed);
  });

  it("asks for the name of each kind of ticket, not for its price or seats", () => {
    render(
      <RegistrationFields
        value={{
          ...noRegistration(),
          enabled: true,
          tickets: [{ ...emptyTicket(), name: "Adulto" }],
        }}
        onChange={vi.fn()}
      />,
    );

    expect(screen.getByRole("textbox", { name: "Nombre" })).toBeRequired();
    expect(screen.getByRole("textbox", { name: "Cupos" })).not.toBeRequired();
    expect(
      screen.getByRole("textbox", { name: "Precio (S/)" }),
    ).not.toBeRequired();
    expect(screen.getByText(NOTE)).toBeInTheDocument();
  });

  it("leaves the note out when the form around it already has it", () => {
    render(
      <RegistrationFields
        requiredNote={false}
        value={{
          ...noRegistration(),
          enabled: true,
          tickets: [emptyTicket(), emptyTicket()],
        }}
        onChange={vi.fn()}
      />,
    );

    expect(screen.getAllByRole("textbox", { name: "Nombre" })).toHaveLength(2);
    expect(screen.queryByText(NOTE)).not.toBeInTheDocument();
  });

  it("has nothing required, nor the note, with only the general ticket", () => {
    render(
      <RegistrationFields
        value={{ ...noRegistration(), enabled: true }}
        onChange={vi.fn()}
      />,
    );

    expect(screen.queryByText(NOTE)).not.toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Cupos" })).not.toBeRequired();
  });

  it("asks a recurrence for its interval, and for its count only when it ends so", async () => {
    const user = userEvent.setup();
    render(
      <LocalizationProvider dateAdapter={AdapterDateFns}>
        <CustomRecurrenceDialog
          value={noRecurrence()}
          date={new Date(2030, 0, 1)}
          onCancel={vi.fn()}
          onSave={vi.fn()}
        />
      </LocalizationProvider>,
    );

    const count = screen.getByRole("spinbutton", { name: "Repeticiones" });
    expect(
      screen.getByRole("spinbutton", { name: "Repetir cada" }),
    ).toBeRequired();
    expect(count).not.toBeRequired();
    expect(screen.getByText(NOTE)).toBeInTheDocument();

    await user.click(screen.getByRole("radio", { name: "Después de" }));

    expect(count).toBeRequired();
  });
});
