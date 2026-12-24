import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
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

  it("opens the card to change them from a chip, when it may", async () => {
    const onEdit = vi.fn();
    render(
      <SpeakersCard
        speakers={[{ id: "s1", fullName: "Nijay Gupta" }]}
        onEdit={onEdit}
      />,
    );

    await userEvent.click(screen.getByRole("button", { name: /Nijay Gupta/ }));

    expect(onEdit).toHaveBeenCalledOnce();
    expect(onEdit.mock.calls[0]?.[0]).toBe(
      screen.getByText("Nijay Gupta").closest(".MuiChip-root"),
    );
  });

  it("marks each chip with a pencil when it may change them", () => {
    render(
      <SpeakersCard
        speakers={[{ id: "s1", fullName: "Nijay Gupta" }]}
        onEdit={vi.fn()}
      />,
    );

    expect(
      within(screen.getByRole("button", { name: /Nijay Gupta/ })).getByTestId(
        "EditOutlinedIcon",
      ),
    ).toBeInTheDocument();
  });

  it("only shows them when it may not change them", () => {
    render(<SpeakersCard speakers={[{ id: "s1", fullName: "Nijay Gupta" }]} />);

    expect(screen.queryByRole("button", { name: /Nijay Gupta/ })).toBeNull();
    expect(screen.queryByTestId("EditOutlinedIcon")).toBeNull();
  });
});
