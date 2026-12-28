import { screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { EventHoursPopover } from "./EventHoursPopover";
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

// The hours of the two pickers: [0] is the start and [1] the end.
const press = async (user: Person, picker: 0 | 1, key: string, times = 1) => {
  const hours = screen.getAllByRole("spinbutton", { name: "Hours" })[picker];
  if (!hours) throw new Error("the hour picker is not rendered");
  await user.click(hours);
  await user.keyboard(key.repeat(times));
};

const moveEnd = (user: Person) => press(user, 1, "{ArrowUp}");

describe("EventHoursPopover", () => {
  itBehavesLikeAnEventCard({
    Card: EventHoursPopover,
    name: "Cambiar la hora",
    change: moveEnd,
  });

  it("asks only for the hour the event starts and the hour it ends", () => {
    openCard(EventHoursPopover, oneOff);

    expect(
      screen.getByRole("group", { name: "Hora de inicio" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("group", { name: "Hora de fin" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("group", { name: "Fecha" })).toBeNull();
    expect(screen.queryByRole("combobox", { name: "Se repite" })).toBeNull();
  });

  it("moves the end hour and keeps the day, and the hours of the series it reaches", async () => {
    const { user, saved } = openCard(EventHoursPopover, series);

    await moveEnd(user);
    await saveForAllEvents(user);

    await waitFor(() => expect(saved).toHaveBeenCalledOnce());
    const body = putEventsById.mock.calls[0]?.[1];
    expect(body.startTime).toMatch(/^2026-02-02T15:00:00/);
    expect(body.endTime).toMatch(/^2026-02-02T18:00:00/);
  });

  it("changes the hours of an event of several days without touching its days", async () => {
    const { user, saved } = openCard(EventHoursPopover, {
      ...oneOff,
      end: new Date(2026, 1, 4, 17, 0),
    });

    await press(user, 0, "{ArrowDown}");
    await user.click(screen.getByRole("button", { name: "Guardar" }));

    await waitFor(() => expect(saved).toHaveBeenCalledOnce());
    const body = putEventsById.mock.calls[0]?.[1];
    expect(body.startTime).toMatch(/^2026-02-02T14:00:00/);
    expect(body.endTime).toMatch(/^2026-02-04T17:00:00/);
  });

  it("does not save an end before the start, and says so", async () => {
    const { user, saved } = openCard(EventHoursPopover, oneOff);

    await press(user, 1, "{ArrowDown}", 3);
    await user.click(screen.getByRole("button", { name: "Guardar" }));

    expect(
      await screen.findByText("El evento debe terminar después de empezar"),
    ).toBeInTheDocument();
    expect(putEventsById).not.toHaveBeenCalled();
    expect(saved).not.toHaveBeenCalled();
  });

  it("tells a series that the hours reach its other events", () => {
    openCard(EventHoursPopover, series);

    expect(
      screen.getByText("Se repite: al guardar eliges a cuáles eventos aplica."),
    ).toBeInTheDocument();
  });
});

describe("EventHoursPopover required fields", () => {
  it("marks both hours and says what the asterisk means", () => {
    openCard(EventHoursPopover, oneOff);

    for (const name of ["Hora de inicio", "Hora de fin"]) {
      expect(
        screen
          .getByRole("group", { name })
          .parentElement?.querySelector("input"),
      ).toBeRequired();
    }
    expect(
      screen.getByText("Los campos con * son obligatorios."),
    ).toBeInTheDocument();
  });
});
