import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { EmptyState } from "./EmptyState";

afterEach(cleanup);

describe("EmptyState", () => {
  it("says there is nothing, why, and what to do about it", () => {
    render(
      <EmptyState
        title="Todavía no hay grupos"
        description="Agrega el primero."
        action={<button type="button">Agregar</button>}
      />,
    );

    expect(screen.getByText("Todavía no hay grupos")).toBeInTheDocument();
    expect(screen.getByText("Agrega el primero.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Agregar" })).toBeInTheDocument();
  });
});
