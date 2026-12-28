import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { PageHeader } from "./PageHeader";

afterEach(cleanup);

describe("PageHeader", () => {
  it("titles the page with its only h1, the subtitle and the actions", () => {
    render(
      <PageHeader
        title="Personas"
        subtitle="Quienes visitan y asisten."
        actions={<button type="button">Exportar</button>}
      />,
    );

    expect(
      screen.getByRole("heading", { level: 1, name: "Personas" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Quienes visitan y asisten.")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Exportar" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it("links back to where the page hangs from", () => {
    render(
      <PageHeader
        title="Ana Rojas"
        back={{ href: "/portal/s/person", label: "Personas" }}
      />,
    );

    expect(screen.getByRole("link", { name: "Personas" })).toHaveAttribute(
      "href",
      "/portal/s/person",
    );
  });
});
