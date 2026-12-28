import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import React from "react";
import { afterEach, describe, expect, it } from "vitest";
import { SearchField } from "./SearchField";

afterEach(cleanup);

const Controlled = () => {
  const [value, setValue] = React.useState("");
  return (
    <>
      <SearchField label="Buscar persona" value={value} onChange={setValue} />
      <p>Buscando: {value}</p>
    </>
  );
};

describe("SearchField", () => {
  it("is a text field named by its label that reports what is typed", async () => {
    const user = userEvent.setup();
    render(<Controlled />);

    await user.type(
      screen.getByRole("textbox", { name: "Buscar persona" }),
      "ana",
    );

    expect(screen.getByText("Buscando: ana")).toBeInTheDocument();
    expect(
      screen.getByRole("textbox", { name: "Buscar persona" }),
    ).toHaveAttribute("placeholder", "Buscar persona");
  });
});
