import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SpeakersCard } from "./SpeakersCard";
import { oneOff, renderInForm } from "./eventEditor.test-utils";

vi.mock("@/app/(api)/generated", () => ({
  useGetPeople: () => ({
    data: { content: [{ id: "s2", firstName: "Ana", lastName: "Mena" }] },
  }),
}));

afterEach(cleanup);

describe("SpeakersCard", () => {
  it("shows each speaker as a chip with their initials", () => {
    render(
      <SpeakersCard
        nodeId="n1"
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
    render(
      <SpeakersCard nodeId="n1" speakers={[{ id: "s1", name: "Luis Paz" }]} />,
    );

    expect(screen.getByRole("region", { name: "Ponentes" })).toHaveTextContent(
      "Luis Paz",
    );
  });

  it("is not shown without speakers", () => {
    render(<SpeakersCard nodeId="n1" speakers={[]} />);

    expect(screen.queryByRole("region", { name: "Ponentes" })).toBeNull();
  });

  it("only shows them: the chips do nothing", () => {
    render(
      <SpeakersCard
        nodeId="n1"
        speakers={[{ id: "s1", fullName: "Nijay Gupta" }]}
      />,
    );

    expect(screen.queryByRole("button", { name: /Nijay Gupta/ })).toBeNull();
    expect(screen.queryByTestId("EditOutlinedIcon")).toBeNull();
  });

  it("is a field of the form while the screen is edited, with the speakers it starts with", () => {
    renderInForm(
      <SpeakersCard
        nodeId="n1"
        speakers={[{ id: "s1", fullName: "Nijay Gupta" }]}
        editing
      />,
      { ...oneOff, speakers: [{ id: "s1", fullName: "Nijay Gupta" }] },
    );

    const card = screen.getByRole("region", { name: "Ponentes" });
    expect(card).toHaveTextContent("Nijay Gupta");
    expect(
      within(card).getByRole("combobox", { name: "Ponentes" }),
    ).toBeInTheDocument();
  });

  it("is shown while the screen is edited even with nobody, to add speakers", async () => {
    const { user, values } = renderInForm(
      <SpeakersCard nodeId="n1" speakers={[]} editing />,
      oneOff,
    );

    await user.click(screen.getByRole("combobox", { name: "Ponentes" }));
    await user.click(await screen.findByRole("option", { name: "Ana Mena" }));

    expect(values().speakers).toEqual([{ id: "s2", label: "Ana Mena" }]);
  });
});
