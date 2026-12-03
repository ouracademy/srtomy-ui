import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AddButton } from "./AddButton";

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

  it("is blue with a white label and icon, in both forms", () => {
    render(
      <>
        <AddButton href="/x">Agregar</AddButton>
        <AddButton onClick={vi.fn()}>Agregar evento</AddButton>
      </>,
    );

    for (const button of [
      screen.getByRole("link", { name: "Agregar" }),
      screen.getByRole("button", { name: "Agregar evento" }),
    ]) {
      // #1976D2 on #FFFFFF; the icon takes the label's colour.
      expect(button).toHaveStyle({
        backgroundColor: "rgb(25, 118, 210)",
        color: "rgb(255, 255, 255)",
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
