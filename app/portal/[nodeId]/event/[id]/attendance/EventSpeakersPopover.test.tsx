import { screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { EventSpeakersPopover } from "./EventSpeakersPopover";
import {
  itBehavesLikeAnEventCard,
  oneOff,
  openCard,
  putEventsById,
  resetCardTests,
  series,
  type Person,
} from "./eventCard.test-utils";

vi.mock("@/app/(api)/generated", () => ({
  putEventsById: (...args: unknown[]) => putEventsById(...args),
  useGetPeople: () => ({
    data: {
      content: [
        { id: "p1", firstName: "Ana", lastName: "Mena" },
        { id: "p2", firstName: "Luis", lastName: "Paz" },
      ],
    },
  }),
}));

resetCardTests();

const nijay = { id: "s1", fullName: "Nijay Gupta" };
const withNijay = { ...oneOff, speakers: [nijay] };

const speakers = () => screen.getByRole("combobox", { name: "Ponentes" });

const addAna = async (user: Person) => {
  await user.click(speakers());
  await user.click(await screen.findByRole("option", { name: "Ana Mena" }));
};

describe("EventSpeakersPopover", () => {
  itBehavesLikeAnEventCard({
    Card: EventSpeakersPopover,
    name: "Cambiar los ponentes",
    change: addAna,
  });

  it("starts with the speakers the event has", () => {
    openCard(EventSpeakersPopover, withNijay);

    const box = screen.getByRole("dialog", { name: "Cambiar los ponentes" });
    expect(within(box).getByText("Nijay Gupta")).toBeInTheDocument();
    expect(screen.queryByRole("group", { name: "Fecha" })).toBeNull();
  });

  it("adds a person among the people of the node", async () => {
    const { user, saved } = openCard(EventSpeakersPopover, withNijay);

    await addAna(user);
    await user.click(screen.getByRole("button", { name: "Guardar" }));

    await waitFor(() => expect(saved).toHaveBeenCalledOnce());
    expect(putEventsById.mock.calls[0]?.[1].speakerIds).toEqual(["s1", "p1"]);
  });

  it("takes a speaker off", async () => {
    const { user, saved } = openCard(EventSpeakersPopover, withNijay);

    await user.click(speakers());
    await user.keyboard("{Backspace}");
    await user.click(screen.getByRole("button", { name: "Guardar" }));

    await waitFor(() => expect(saved).toHaveBeenCalledOnce());
    expect(putEventsById.mock.calls[0]?.[1].speakerIds).toEqual([]);
  });

  it("tells a series that the speakers reach the events it picks", () => {
    openCard(EventSpeakersPopover, { ...series, speakers: [nijay] });

    expect(
      screen.getByText("Se repite: al guardar eliges a cuáles eventos aplica."),
    ).toBeInTheDocument();
  });
});

describe("EventSpeakersPopover required fields", () => {
  it("has none: the event may have no speakers", () => {
    openCard(EventSpeakersPopover, oneOff);

    expect(
      screen.getByRole("combobox", { name: "Ponentes" }),
    ).not.toBeRequired();
    expect(screen.queryByText(/son obligatorios/)).not.toBeInTheDocument();
  });
});
