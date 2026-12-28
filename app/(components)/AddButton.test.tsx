import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { palette } from "@/app/src/palette";
import { AddButton } from "./AddButton";
import { renderWithTheme } from "./renderWithTheme.test-utils";

afterEach(cleanup);

describe("AddButton", () => {
  it("with an href it is a link to that page", () => {
    render(
      <AddButton href="/portal/1/person/create">Agregar persona</AddButton>,
    );

    expect(
      screen.getByRole("link", { name: "Agregar persona" }),
    ).toHaveAttribute("href", "/portal/1/person/create");
  });

  it("with onClick it is a button that calls it", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<AddButton onClick={onClick}>Agregar evento</AddButton>);

    await user.click(screen.getByRole("button", { name: "Agregar evento" }));

    expect(onClick).toHaveBeenCalledOnce();
  });

  it("is ink with a paper label and icon, in both forms", () => {
    renderWithTheme(
      <>
        <AddButton href="/x">Agregar</AddButton>
        <AddButton onClick={vi.fn()}>Agregar evento</AddButton>
      </>,
    );

    for (const button of [
      screen.getByRole("link", { name: "Agregar" }),
      screen.getByRole("button", { name: "Agregar evento" }),
    ]) {
      // The icon takes the label's colour.
      expect(button).toHaveStyle({
        backgroundColor: palette.ink,
        color: palette.paper,
      });
    }
  });

  it("is a pill", () => {
    render(<AddButton href="/x">Agregar</AddButton>);

    expect(screen.getByRole("link", { name: "Agregar" })).toHaveStyle({
      borderRadius: "999px",
    });
  });
});
