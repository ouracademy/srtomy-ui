import { screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { EventTitlePopover } from "./EventTitlePopover";
import {
  itBehavesLikeAnEventCard,
  oneOff,
  openCard,
  putEventsById,
  resetCardTests,
  saveForAllEvents,
  series,
  type Person,
} from "./eventCard.test-utils";

vi.mock("@/app/(api)/generated", () => ({
  putEventsById: (...args: unknown[]) => putEventsById(...args),
}));

resetCardTests();

const rename = async (user: Person, name = "Retiro de jóvenes") => {
  const field = screen.getByRole("textbox", { name: "Nombre" });
  await user.clear(field);
  await user.type(field, name);
};

describe("EventTitlePopover", () => {
  itBehavesLikeAnEventCard({
    Card: EventTitlePopover,
    name: "Cambiar el nombre",
    change: rename,
    sends: { name: "Retiro de jóvenes" },
  });

  it("asks only for the name, starting with the one the event has", () => {
    openCard(EventTitlePopover, oneOff);

    expect(screen.getByRole("textbox", { name: "Nombre" })).toHaveValue(
      "Retiro",
    );
    expect(screen.queryByRole("group", { name: "Fecha" })).toBeNull();
  });

  it("sends the new name and keeps the rest of the event", async () => {
    const { user, saved } = openCard(EventTitlePopover, series);

    await rename(user);
    await saveForAllEvents(user);

    await waitFor(() => expect(saved).toHaveBeenCalledOnce());
    expect(putEventsById.mock.calls[0]?.[1]).toMatchObject({
      name: "Retiro de jóvenes",
      option: "ALL_EVENTS",
    });
    expect(putEventsById.mock.calls[0]?.[1].startTime).toMatch(
      /^2026-02-02T15:00:00/,
    );
  });

  it("keeps an event of another node on its node, as the API requires", async () => {
    const { user, saved } = openCard(EventTitlePopover, {
      ...oneOff,
      organization: { id: "group", name: "Jóvenes" },
    });

    await rename(user);
    await user.click(screen.getByRole("button", { name: "Guardar" }));

    await waitFor(() => expect(saved).toHaveBeenCalledOnce());
    expect(putEventsById.mock.calls[0]?.[1]).toMatchObject({
      organizationId: "group",
    });
  });

  it("does not save an empty name, and says so", async () => {
    const { user, saved } = openCard(EventTitlePopover, oneOff);

    await user.clear(screen.getByRole("textbox", { name: "Nombre" }));
    await user.click(screen.getByRole("button", { name: "Guardar" }));

    expect(
      await screen.findByText("El nombre es obligatorio"),
    ).toBeInTheDocument();
    expect(putEventsById).not.toHaveBeenCalled();
    expect(saved).not.toHaveBeenCalled();
  });

  it("does not save a name of only spaces", async () => {
    const { user } = openCard(EventTitlePopover, oneOff);

    await rename(user, "   ");
    await user.click(screen.getByRole("button", { name: "Guardar" }));

    expect(
      await screen.findByText("El nombre es obligatorio"),
    ).toBeInTheDocument();
    expect(putEventsById).not.toHaveBeenCalled();
  });

  it("tells a series that the name reaches its other events", () => {
    openCard(EventTitlePopover, series);

    expect(
      screen.getByText("Se repite: al guardar eliges a cuáles eventos aplica."),
    ).toBeInTheDocument();
  });
});

describe("EventTitlePopover required fields", () => {
  it("marks the name, without the note of a longer form", () => {
    openCard(EventTitlePopover, oneOff);

    expect(screen.getByRole("textbox", { name: "Nombre" })).toBeRequired();
    expect(screen.queryByText(/son obligatorios/)).not.toBeInTheDocument();
  });
});
