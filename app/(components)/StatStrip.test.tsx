import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { StatStrip } from "./StatStrip";

afterEach(cleanup);

describe("StatStrip", () => {
  it("pairs each figure with what it counts", () => {
    render(
      <StatStrip
        label="Tu gente"
        stats={[
          { label: "Visitantes", value: 31 },
          { label: "Miembros", value: "153", note: "5 % más" },
        ]}
      />,
    );

    const terms = screen.getAllByRole("term");
    const figures = screen.getAllByRole("definition");
    expect(terms.map((term) => term.textContent)).toEqual([
      "Visitantes",
      "Miembros",
    ]);
    expect(figures.map((figure) => figure.textContent)).toEqual([
      "31",
      "153",
      "5 % más",
    ]);
    expect(screen.getByLabelText("Tu gente")).toBeInTheDocument();
  });
});
