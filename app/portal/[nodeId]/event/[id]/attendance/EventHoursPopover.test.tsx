import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { LocalizationProvider } from "@mui/x-date-pickers";
import { AdapterDateFns } from "@mui/x-date-pickers/AdapterDateFns";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { EventResponse } from "@/app/(api)/generated/aPIOvejafiel.schemas";
import { SnackbarContext } from "@/app/(components)/SnackbarContext";
import { EventHoursPopover } from "./EventHoursPopover";

const api = vi.hoisted(() => ({ putEventsById: vi.fn() }));

vi.mock("@/app/(api)/generated", () => ({
  putEventsById: (...args: unknown[]) => api.putEventsById(...args),
}));
const NODE = "11111111-1111-1111-1111-111111111111";
const EVENT = "33333333-3333-3333-3333-333333333333";

beforeEach(() => {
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
        <EventHoursPopover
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

// The hours of the two pickers: [0] is the start and [1] the end.
const press = async (
  user: ReturnType<typeof userEvent.setup>,
  picker: 0 | 1,
  key: string,
  times = 1,
) => {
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
    expect(screen.getByRole("button", { name: "Guardar" })).toBeInTheDocument();
    expect(screen.queryByRole("group", { name: "Fecha" })).toBeNull();
    expect(screen.queryByRole("combobox", { name: "Se repite" })).toBeNull();
  });

  it("moves the end hour and keeps the day", async () => {
    const { user, saved, showMessage } = open(oneOff);

    await press(user, 1, "{ArrowUp}");
    await user.click(screen.getByRole("button", { name: "Guardar" }));

    await waitFor(() => expect(saved).toHaveBeenCalledOnce());
    const body = api.putEventsById.mock.calls[0]?.[1];
    expect(body).toMatchObject({ name: "Retiro", option: "THIS_EVENT" });
    expect(body.startTime).toMatch(/^2026-02-02T15:00:00/);
    expect(body.endTime).toMatch(/^2026-02-02T18:00:00/);
    expect(showMessage).toHaveBeenCalledWith("Evento actualizado.");
  });

  it("changes the hours of an event of several days without touching its days", async () => {
    const { user, saved } = open({
      ...oneOff,
      end: new Date(2026, 1, 4, 17, 0),
    });

    await press(user, 0, "{ArrowDown}");
    await user.click(screen.getByRole("button", { name: "Guardar" }));

    await waitFor(() => expect(saved).toHaveBeenCalledOnce());
    const body = api.putEventsById.mock.calls[0]?.[1];
    expect(body.startTime).toMatch(/^2026-02-02T14:00:00/);
    expect(body.endTime).toMatch(/^2026-02-04T17:00:00/);
  });

  it("does not save an end before the start, and says so", async () => {
    const { user, saved } = open(oneOff);

    await press(user, 1, "{ArrowDown}", 3);
    await user.click(screen.getByRole("button", { name: "Guardar" }));

    expect(
      await screen.findByText("El evento debe terminar después de empezar"),
    ).toBeInTheDocument();
    expect(api.putEventsById).not.toHaveBeenCalled();
    expect(saved).not.toHaveBeenCalled();
  });

  it("closes without saving when the hours did not change", async () => {
    const { user, close, saved } = open(oneOff);

    await user.click(screen.getByRole("button", { name: "Guardar" }));

    await waitFor(() => expect(close).toHaveBeenCalledOnce());
    expect(api.putEventsById).not.toHaveBeenCalled();
    expect(saved).not.toHaveBeenCalled();
  });

  it("asks which events of a series the new hours reach", async () => {
    const { user, saved } = open(series);

    expect(
      screen.getByText("Se repite: al guardar eliges a cuáles eventos aplica."),
    ).toBeInTheDocument();
    await press(user, 1, "{ArrowUp}");
    await user.click(screen.getByRole("button", { name: "Guardar" }));
    expect(api.putEventsById).not.toHaveBeenCalled();
    await user.click(screen.getByRole("radio", { name: "Todos los eventos" }));
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));

    await waitFor(() => expect(saved).toHaveBeenCalledOnce());
    const body = api.putEventsById.mock.calls[0]?.[1];
    expect(body.option).toBe("ALL_EVENTS");
    expect(body.endTime).toMatch(/^2026-02-02T18:00:00/);
  });

  it("does not save a series when the person cancels which events it reaches", async () => {
    const { user, saved } = open(series);

    await press(user, 1, "{ArrowUp}");
    await user.click(screen.getByRole("button", { name: "Guardar" }));
    await user.click(screen.getByRole("button", { name: "Cancelar" }));

    expect(api.putEventsById).not.toHaveBeenCalled();
    expect(saved).not.toHaveBeenCalled();
    expect(
      screen.getByRole("dialog", { name: "Cambiar la hora" }),
    ).toBeInTheDocument();
  });

  it("explains why it could not save and stays open to try again", async () => {
    api.putEventsById.mockRejectedValue(new Error("boom"));
    const { user, showMessage, saved, close } = open(oneOff);

    await press(user, 1, "{ArrowUp}");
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
