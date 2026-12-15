import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { SpeakersCard } from "./SpeakersCard";

afterEach(cleanup);

describe("SpeakersCard", () => {
  it("shows each speaker as a chip with their initials", () => {
    render(
      <SpeakersCard
        speakers={[
          { id: "s1", fullName: "Nijay Gupta" },
          { id: "s2", fullName: "Ana Mena" },
        ]}
      />,
    );

    const card = screen.getByRole("region", { name: "Ponentes" });
    expect(
      within(card).getByRole("heading", { name: "Ponentes" }),
    ).toBeInTheDocument();
    expect(card).toHaveTextContent("Nijay Gupta");
    expect(card).toHaveTextContent("NG");
    expect(card).toHaveTextContent("Ana Mena");
    expect(card).toHaveTextContent("AM");
  });

  it("falls back to the name of the speaker", () => {
    render(<SpeakersCard speakers={[{ id: "s1", name: "Luis Paz" }]} />);

    expect(screen.getByRole("region", { name: "Ponentes" })).toHaveTextContent(
      "Luis Paz",
    );
  });

  it("is not shown without speakers", () => {
    render(<SpeakersCard speakers={[]} />);

    expect(screen.queryByRole("region", { name: "Ponentes" })).toBeNull();
  });
});
