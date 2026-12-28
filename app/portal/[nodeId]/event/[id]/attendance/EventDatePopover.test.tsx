import { screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { EventDatePopover } from "./EventDatePopover";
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
  useGetEventsById: () => ({ data: undefined }),
}));

resetCardTests();

// What a person does to move the start to another day of the month.
const typeStartDay = async (user: Person, day: string) => {
  const start = screen.getByRole("group", { name: "Fecha" });
  await user.click(within(start).getByRole("spinbutton", { name: "Day" }));
  await user.keyboard(day);
};

const moveDay = (user: Person) => typeStartDay(user, "10");

describe("EventDatePopover", () => {
  itBehavesLikeAnEventCard({
    Card: EventDatePopover,
    name: "Cambiar la fecha",
    change: moveDay,
  });

  it("asks for the day the event starts, the day it ends and how it repeats", () => {
    openCard(EventDatePopover, oneOff);

    expect(screen.getByRole("group", { name: "Fecha" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Hasta" })).toBeInTheDocument();
    expect(
      screen.getByRole("combobox", { name: "Se repite" }),
    ).toBeInTheDocument();
    expect(screen.queryByLabelText("Hora de inicio")).toBeNull();
  });

  it("moves the day of the event and keeps its hours", async () => {
    const { user, saved } = openCard(EventDatePopover, oneOff);

    await moveDay(user);
    await user.click(screen.getByRole("button", { name: "Guardar" }));

    await waitFor(() => expect(saved).toHaveBeenCalledOnce());
    const body = putEventsById.mock.calls[0]?.[1];
    expect(body.startTime).toMatch(/^2026-02-10T15:00:00/);
    expect(body.endTime).toMatch(/^2026-02-10T17:00:00/);
  });

  it("shows the end of an event that repeats but does not let it change", async () => {
    const { user, saved } = openCard(EventDatePopover, series);

    const end = screen.getByRole("group", { name: "Hasta" });
    for (const part of within(end).getAllByRole("spinbutton")) {
      expect(part).toHaveAttribute("aria-readonly", "true");
    }
    expect(
      screen.getByText(
        "Una serie dura un día. Al guardar eliges a cuáles eventos aplica.",
      ),
    ).toBeInTheDocument();

    await moveDay(user);
    await saveForAllEvents(user);

    await waitFor(() => expect(saved).toHaveBeenCalledOnce());
    const body = putEventsById.mock.calls[0]?.[1];
    expect(body.startTime).toMatch(/^2026-02-10T15:00:00/);
    expect(body.endTime).toMatch(/^2026-02-10T17:00:00/);
  });

  it("makes an event repeat from here", async () => {
    const { user, saved } = openCard(EventDatePopover, oneOff);

    await user.click(screen.getByRole("combobox", { name: "Se repite" }));
    await user.click(screen.getByRole("option", { name: "Todos los días" }));
    await user.click(screen.getByRole("button", { name: "Guardar" }));

    await waitFor(() => expect(saved).toHaveBeenCalledOnce());
    expect(putEventsById.mock.calls[0]?.[1]).toMatchObject({
      option: "THIS_EVENT",
      recurrence: { frequency: "DAILY" },
    });
  });

  it("changes how a series repeats and asks which events it reaches", async () => {
    const { user, saved } = openCard(EventDatePopover, series);

    await user.click(screen.getByRole("combobox", { name: "Se repite" }));
    await user.click(screen.getByRole("option", { name: "Todos los días" }));
    await saveForAllEvents(user);

    await waitFor(() => expect(saved).toHaveBeenCalledOnce());
    expect(putEventsById.mock.calls[0]?.[1]).toMatchObject({
      option: "ALL_EVENTS",
      recurrence: { frequency: "DAILY" },
    });
  });

  it("explains how to stop a series instead of saving no repetition", async () => {
    const { user, showMessage } = openCard(EventDatePopover, series);

    await user.click(screen.getByRole("combobox", { name: "Se repite" }));
    await user.click(screen.getByRole("option", { name: "No se repite" }));
    await user.click(screen.getByRole("button", { name: "Guardar" }));

    expect(showMessage).toHaveBeenCalledWith(
      expect.stringContaining("elimina"),
    );
    expect(putEventsById).not.toHaveBeenCalled();
    expect(screen.queryByRole("radio")).toBeNull();
  });

  it("does not offer to repeat a sub-event", () => {
    openCard(EventDatePopover, {
      ...oneOff,
      parentEventId: "55555555-5555-5555-5555-555555555555",
    });

    expect(screen.queryByRole("combobox", { name: "Se repite" })).toBeNull();
  });
});

describe("EventDatePopover required fields", () => {
  it("marks both days, not how it repeats, and says what the asterisk means", () => {
    openCard(EventDatePopover, oneOff);

    for (const name of ["Fecha", "Hasta"]) {
      expect(
        screen
          .getByRole("group", { name })
          .parentElement?.querySelector("input"),
      ).toBeRequired();
    }
    expect(
      screen.getByRole("combobox", { name: "Se repite" }),
    ).not.toBeRequired();
    expect(
      screen.getByText("Los campos con * son obligatorios."),
    ).toBeInTheDocument();
  });
});
