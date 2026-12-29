import { screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { eventRange } from "@/app/(components)/eventRange";
import { EventDatePopover } from "./EventDatePopover";
import {
  chip,
  oneOff,
  putEventsById,
  renderInForm,
  resetEditorTests,
  series,
  type Person,
} from "./eventEditor.test-utils";
import type { EventResponse } from "@/app/(api)/generated/aPIOvejafiel.schemas";

vi.mock("@/app/(api)/generated", () => ({
  putEventsById: (...args: unknown[]) => putEventsById(...args),
  useGetEventsById: () => ({ data: undefined }),
}));

resetEditorTests();

const open = (event: EventResponse) => {
  const close = vi.fn();
  const form = renderInForm(
    <EventDatePopover event={event} anchor={chip()} close={close} />,
    event,
  );
  return { ...form, close };
};

// What a person does to move the start to another day of the month.
const typeStartDay = async (user: Person, day: string) => {
  const start = screen.getByRole("group", { name: "Fecha" });
  await user.click(within(start).getByRole("spinbutton", { name: "Day" }));
  await user.keyboard(day);
};

describe("EventDatePopover", () => {
  it("asks for the day the event starts, the day it ends and how it repeats", () => {
    open(oneOff);

    expect(
      screen.getByRole("dialog", { name: "Cambiar la fecha" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Fecha" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Hasta" })).toBeInTheDocument();
    expect(
      screen.getByRole("combobox", { name: "Se repite" }),
    ).toBeInTheDocument();
    expect(screen.queryByLabelText("Hora de inicio")).toBeNull();
  });

  it("moves the day in the form and keeps its hours, without saving", async () => {
    const { user, values } = open(oneOff);

    await typeStartDay(user, "10");

    const { start, end } = eventRange(values());
    expect(start).toEqual(new Date(2026, 1, 10, 15, 0));
    expect(end).toEqual(new Date(2026, 1, 10, 17, 0));
    expect(putEventsById).not.toHaveBeenCalled();
  });

  it("closes with «Aceptar», which keeps what was changed", async () => {
    const { user, values, close } = open(oneOff);

    await typeStartDay(user, "10");
    await user.click(screen.getByRole("button", { name: "Aceptar" }));

    expect(close).toHaveBeenCalledOnce();
    expect(values().date).toEqual(new Date(2026, 1, 10, 15, 0));
  });

  it("shows the end of an event that repeats but does not let it change", () => {
    open(series);

    const end = screen.getByRole("group", { name: "Hasta" });
    for (const part of within(end).getAllByRole("spinbutton")) {
      expect(part).toHaveAttribute("aria-readonly", "true");
    }
    expect(
      screen.getByText(
        "Una serie dura un día. Al guardar eliges a cuáles eventos aplica.",
      ),
    ).toBeInTheDocument();
  });

  it("makes an event repeat from here", async () => {
    const { user, values } = open(oneOff);

    await user.click(screen.getByRole("combobox", { name: "Se repite" }));
    await user.click(screen.getByRole("option", { name: "Todos los días" }));

    expect(values().recurrence.frequency).toBe("DAILY");
  });

  it("does not offer to repeat a sub-event", () => {
    open({
      ...oneOff,
      parentEventId: "55555555-5555-5555-5555-555555555555",
    });

    expect(screen.queryByRole("combobox", { name: "Se repite" })).toBeNull();
  });

  it("marks both days, not how it repeats, and says what the asterisk means", () => {
    open(oneOff);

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
