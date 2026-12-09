import {
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { LocalizationProvider } from "@mui/x-date-pickers";
import { AdapterDateFns } from "@mui/x-date-pickers/AdapterDateFns";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { EventResponse } from "@/app/(api)/generated/aPIOvejafiel.schemas";
import { SnackbarContext } from "@/app/(components)/SnackbarContext";
import { EventDatePopover } from "./EventDatePopover";

const api = vi.hoisted(() => ({
  putEventsById: vi.fn(),
  parent: undefined as object | undefined,
}));

vi.mock("@/app/(api)/generated", () => ({
  putEventsById: (...args: unknown[]) => api.putEventsById(...args),
  useGetEventsById: () => ({ data: api.parent }),
}));
const NODE = "11111111-1111-1111-1111-111111111111";
const EVENT = "33333333-3333-3333-3333-333333333333";

beforeEach(() => {
  api.parent = undefined;
  api.putEventsById
    .mockReset()
    .mockResolvedValue({ id: EVENT, keptEvents: 0, notifiedPeople: 0 });
});
afterEach(cleanup);

const oneOff: EventResponse = {
  id: EVENT,
  title: "Retiro",
  start: new Date(2026, 1, 2, 15, 0),
  end: new Date(2026, 1, 2, 17, 0),
  isACourse: false,
};

const series: EventResponse = {
  ...oneOff,
  recurrence: {
    seriesId: "44444444-4444-4444-4444-444444444444",
    frequency: "WEEKLY",
    interval: 1,
    daysOfWeek: [1],
    endType: "NEVER",
    timeZone: "America/Lima",
  },
};

const open = (event: EventResponse) => {
  const showMessage = vi.fn();
  const saved = vi.fn();
  const close = vi.fn();
  const anchor = document.body.appendChild(document.createElement("button"));
  render(
    <LocalizationProvider dateAdapter={AdapterDateFns}>
      <SnackbarContext.Provider value={{ message: "", showMessage }}>
        <EventDatePopover
          nodeId={NODE}
          eventId={EVENT}
          event={event}
          anchor={anchor}
          close={close}
          saved={saved}
        />
      </SnackbarContext.Provider>
    </LocalizationProvider>,
  );
  return { showMessage, saved, close, user: userEvent.setup() };
};

// What a person does to move the start to another day of the month.
const typeStartDay = async (
  user: ReturnType<typeof userEvent.setup>,
  day: string,
) => {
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
    expect(screen.getByRole("button", { name: "Guardar" })).toBeInTheDocument();
    expect(screen.queryByLabelText("Hora de inicio")).toBeNull();
  });

  it("moves the day of the event and keeps its hours", async () => {
    const { user, saved, showMessage } = open(oneOff);

    await typeStartDay(user, "10");
    await user.click(screen.getByRole("button", { name: "Guardar" }));

    await waitFor(() => expect(saved).toHaveBeenCalledOnce());
    expect(api.putEventsById).toHaveBeenCalledWith(
      EVENT,
      expect.objectContaining({
        name: "Retiro",
        organizationId: NODE,
        option: "THIS_EVENT",
      }),
    );
    const body = api.putEventsById.mock.calls[0]?.[1];
    expect(body.startTime).toMatch(/^2026-02-10T15:00:00/);
    expect(body.endTime).toMatch(/^2026-02-10T17:00:00/);
    expect(showMessage).toHaveBeenCalledWith("Evento actualizado.");
  });

  it("closes without saving when the day did not change", async () => {
    const { user, close, saved } = open(oneOff);

    await user.click(screen.getByRole("button", { name: "Guardar" }));

    await waitFor(() => expect(close).toHaveBeenCalledOnce());
    expect(api.putEventsById).not.toHaveBeenCalled();
    expect(saved).not.toHaveBeenCalled();
  });

  it("shows the end of an event that repeats but does not let it change, and asks which events the day reaches", async () => {
    const { user, saved } = open(series);

    const end = screen.getByRole("group", { name: "Hasta" });
    for (const part of within(end).getAllByRole("spinbutton")) {
      expect(part).toHaveAttribute("aria-readonly", "true");
    }
    expect(
      screen.getByText(
        "Una serie dura un día. Al guardar eliges a cuáles eventos aplica.",
      ),
    ).toBeInTheDocument();

    await typeStartDay(user, "10");
    await user.click(screen.getByRole("button", { name: "Guardar" }));
    expect(api.putEventsById).not.toHaveBeenCalled();
    await user.click(screen.getByRole("radio", { name: "Todos los eventos" }));
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));

    await waitFor(() => expect(saved).toHaveBeenCalledOnce());
    const body = api.putEventsById.mock.calls[0]?.[1];
    expect(body.option).toBe("ALL_EVENTS");
    expect(body.startTime).toMatch(/^2026-02-10T15:00:00/);
    expect(body.endTime).toMatch(/^2026-02-10T17:00:00/);
  });

  it("makes an event repeat from here", async () => {
    const { user, saved } = open(oneOff);

    await user.click(screen.getByRole("combobox", { name: "Se repite" }));
    await user.click(screen.getByRole("option", { name: "Todos los días" }));
    await user.click(screen.getByRole("button", { name: "Guardar" }));

    await waitFor(() => expect(saved).toHaveBeenCalledOnce());
    expect(api.putEventsById.mock.calls[0]?.[1]).toMatchObject({
      option: "THIS_EVENT",
      recurrence: { frequency: "DAILY" },
    });
  });

  it("changes how a series repeats and asks which events it reaches", async () => {
    const { user, saved } = open(series);

    await user.click(screen.getByRole("combobox", { name: "Se repite" }));
    await user.click(screen.getByRole("option", { name: "Todos los días" }));
    await user.click(screen.getByRole("button", { name: "Guardar" }));
    expect(api.putEventsById).not.toHaveBeenCalled();
    await user.click(screen.getByRole("radio", { name: "Todos los eventos" }));
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));

    await waitFor(() => expect(saved).toHaveBeenCalledOnce());
    expect(api.putEventsById.mock.calls[0]?.[1]).toMatchObject({
      option: "ALL_EVENTS",
      recurrence: { frequency: "DAILY" },
    });
  });

  it("explains how to stop a series instead of saving no repetition", async () => {
    const { user, showMessage } = open(series);

    await user.click(screen.getByRole("combobox", { name: "Se repite" }));
    await user.click(screen.getByRole("option", { name: "No se repite" }));
    await user.click(screen.getByRole("button", { name: "Guardar" }));

    expect(showMessage).toHaveBeenCalledWith(
      expect.stringContaining("elimina"),
    );
    expect(api.putEventsById).not.toHaveBeenCalled();
    expect(screen.queryByRole("radio")).toBeNull();
  });

  it("does not offer to repeat a sub-event", () => {
    open({ ...oneOff, parentEventId: "55555555-5555-5555-5555-555555555555" });

    expect(screen.queryByRole("combobox", { name: "Se repite" })).toBeNull();
  });

  it("does not save a series when the person cancels which events it reaches", async () => {
    const { user, saved } = open(series);

    await typeStartDay(user, "10");
    await user.click(screen.getByRole("button", { name: "Guardar" }));
    await user.click(screen.getByRole("button", { name: "Cancelar" }));

    expect(api.putEventsById).not.toHaveBeenCalled();
    expect(saved).not.toHaveBeenCalled();
    expect(
      screen.getByRole("dialog", { name: "Cambiar la fecha" }),
    ).toBeInTheDocument();
  });

  it("explains why it could not save and stays open to try again", async () => {
    api.putEventsById.mockRejectedValue(new Error("boom"));
    const { user, showMessage, saved, close } = open(oneOff);

    await typeStartDay(user, "10");
    await user.click(screen.getByRole("button", { name: "Guardar" }));

    await waitFor(() =>
      expect(showMessage).toHaveBeenCalledWith(
        "No se pudo guardar el evento. Intenta de nuevo.",
      ),
    );
    expect(saved).not.toHaveBeenCalled();
    expect(close).not.toHaveBeenCalled();
  });
});
