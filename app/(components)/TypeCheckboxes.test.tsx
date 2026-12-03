import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { FormContainer } from "react-hook-form-mui";
import { TypeCheckboxes } from "./TypeCheckboxes";

afterEach(cleanup);

const options = [
  { id: "GROUP", label: "Grupo" },
  { id: "MINISTRY", label: "Ministerio" },
] as const;

const setup = (disabled = false, onSuccess = vi.fn()) => {
  render(
    <FormContainer defaultValues={{ type: "GROUP" }} onSuccess={onSuccess}>
      <TypeCheckboxes
        name="type"
        label="Tipo"
        options={options}
        disabled={disabled}
      />
      <button type="submit">Guardar</button>
    </FormContainer>,
  );
  return { onSuccess, user: userEvent.setup() };
};

describe("TypeCheckboxes", () => {
  it("lists the options as checkboxes under its title, the chosen one checked", () => {
    setup();

    const group = screen.getByRole("group", { name: "Tipo" });
    expect(group).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Grupo" })).toBeChecked();
    expect(
      screen.getByRole("checkbox", { name: "Ministerio" }),
    ).not.toBeChecked();
  });

  it("moves the check to the option clicked", async () => {
    const { user } = setup();

    await user.click(screen.getByRole("checkbox", { name: "Ministerio" }));

    expect(screen.getByRole("checkbox", { name: "Ministerio" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Grupo" })).not.toBeChecked();
  });

  it("keeps the option when the checked one is clicked again", async () => {
    const { user } = setup();

    await user.click(screen.getByRole("checkbox", { name: "Grupo" }));

    expect(screen.getByRole("checkbox", { name: "Grupo" })).toBeChecked();
    expect(
      screen.getByRole("checkbox", { name: "Ministerio" }),
    ).not.toBeChecked();
  });

  it("puts the id of the chosen option in the form", async () => {
    const { user, onSuccess } = setup();

    await user.click(screen.getByRole("checkbox", { name: "Ministerio" }));
    await user.click(screen.getByRole("button", { name: "Guardar" }));

    expect(onSuccess).toHaveBeenCalledOnce();
    expect(onSuccess.mock.calls[0]?.[0]).toEqual({ type: "MINISTRY" });
  });

  it("can be chosen with the keyboard", async () => {
    const { user } = setup();

    await user.tab();
    await user.tab();
    await user.keyboard(" ");

    expect(screen.getByRole("checkbox", { name: "Ministerio" })).toBeChecked();
  });

  it("cannot be changed when it is disabled", () => {
    setup(true);

    expect(screen.getByRole("checkbox", { name: "Grupo" })).toBeDisabled();
    expect(screen.getByRole("checkbox", { name: "Ministerio" })).toBeDisabled();
  });
});
