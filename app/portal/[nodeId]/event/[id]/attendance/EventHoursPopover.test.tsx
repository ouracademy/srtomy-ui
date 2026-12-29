import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { eventRange } from "@/app/(components)/eventRange";
import type { EventResponse } from "@/app/(api)/generated/aPIOvejafiel.schemas";
import { EventHoursPopover } from "./EventHoursPopover";
import {
  chip,
  oneOff,
  putEventsById,
  renderInForm,
  resetEditorTests,
  type Person,
} from "./eventEditor.test-utils";

vi.mock("@/app/(api)/generated", () => ({
  putEventsById: (...args: unknown[]) => putEventsById(...args),
}));

resetEditorTests();

const open = (event: EventResponse) => {
  const close = vi.fn();
  const form = renderInForm(
    <EventHoursPopover anchor={chip()} close={close} />,
    event,
  );
  return { ...form, close };
};

// The hours of the two pickers: [0] is the start and [1] the end.
const press = async (user: Person, picker: 0 | 1, key: string, times = 1) => {
  const hours = screen.getAllByRole("spinbutton", { name: "Hours" })[picker];
  if (!hours) throw new Error("the hour picker is not rendered");
  await user.click(hours);
  await user.keyboard(key.repeat(times));
};

describe("EventHoursPopover", () => {
  it("asks only for the hour the event starts and the hour it ends", () => {
    open(oneOff);

    expect(
      screen.getByRole("dialog", { name: "Cambiar la hora" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("group", { name: "Hora de inicio" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("group", { name: "Hora de fin" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("group", { name: "Fecha" })).toBeNull();
    expect(screen.queryByRole("combobox", { name: "Se repite" })).toBeNull();
  });

  it("moves the end hour in the form, keeps the day and does not save", async () => {
    const { user, values } = open(oneOff);

    await press(user, 1, "{ArrowUp}");

    const { start, end } = eventRange(values());
    expect(start).toEqual(new Date(2026, 1, 2, 15, 0));
    expect(end).toEqual(new Date(2026, 1, 2, 18, 0));
    expect(putEventsById).not.toHaveBeenCalled();
  });

  it("changes the hours of an event of several days without touching its days", async () => {
    const { user, values } = open({
      ...oneOff,
      end: new Date(2026, 1, 4, 17, 0),
    });

    await press(user, 0, "{ArrowDown}");

    const { start, end } = eventRange(values());
    expect(start).toEqual(new Date(2026, 1, 2, 14, 0));
    expect(end).toEqual(new Date(2026, 1, 4, 17, 0));
  });

  it("closes with «Aceptar», which keeps what was changed", async () => {
    const { user, values, close } = open(oneOff);

    await press(user, 1, "{ArrowUp}");
    await user.click(screen.getByRole("button", { name: "Aceptar" }));

    await vi.waitFor(() => expect(close).toHaveBeenCalledOnce());
    expect(eventRange(values()).end).toEqual(new Date(2026, 1, 2, 18, 0));
  });

  it("does not close with an end before the start, and says so", async () => {
    const { user, close } = open(oneOff);

    await press(user, 1, "{ArrowDown}", 3);
    await user.click(screen.getByRole("button", { name: "Aceptar" }));

    expect(
      await screen.findByText("El evento debe terminar después de empezar"),
    ).toBeInTheDocument();
    expect(close).not.toHaveBeenCalled();
  });

  it("marks both hours and says what the asterisk means", () => {
    open(oneOff);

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
