import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { EventResponse } from "@/app/(api)/generated/aPIOvejafiel.schemas";
import { SnackbarContext } from "@/app/(components)/SnackbarContext";
import { QuickEventDialog, type QuickField } from "./QuickEventDialog";

const api = vi.hoisted(() => ({ putEventsById: vi.fn() }));

vi.mock("@/app/(api)/generated", () => ({
  putEventsById: (...args: unknown[]) => api.putEventsById(...args),
  useGetOrganizationsById: () => ({ data: undefined }),
  useGetPeople: () => ({ data: undefined }),
}));
const NODE = "11111111-1111-1111-1111-111111111111";
const EVENT = "33333333-3333-3333-3333-333333333333";

beforeEach(() => {
  api.putEventsById.mockReset().mockResolvedValue({ id: EVENT });
});
afterEach(cleanup);

const event: EventResponse = {
  id: EVENT,
  title: "Culto",
  start: new Date(2026, 1, 2, 15, 0),
  end: new Date(2026, 1, 2, 17, 0),
  description: "Domingo",
  isACourse: false,
};

const series: EventResponse = {
  ...event,
  recurrence: {
    seriesId: "44444444-4444-4444-4444-444444444444",
    frequency: "WEEKLY",
    interval: 1,
    daysOfWeek: [1],
    endType: "NEVER",
    timeZone: "America/Lima",
  },
};

const open = (field: QuickField, of: EventResponse = event) => {
  const showMessage = vi.fn();
  const saved = vi.fn();
  const close = vi.fn();
  render(
    <SnackbarContext.Provider value={{ message: "", showMessage }}>
      <QuickEventDialog
        nodeId={NODE}
        eventId={EVENT}
        event={of}
        field={field}
        close={close}
        saved={saved}
      />
    </SnackbarContext.Provider>,
  );
  return { showMessage, saved, close, user: userEvent.setup() };
};

describe("QuickEventDialog", () => {
  it("asks only for the place when it adds the place", () => {
    open("place");

    expect(
      screen.getByRole("dialog", { name: "Agregar lugar" }),
    ).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/Agregar lugar/)).toBeInTheDocument();
    expect(screen.queryByPlaceholderText(/Agregar ponente/)).toBeNull();
  });

  it("saves a place of an event of another node without moving it", async () => {
    const { user, saved } = open("place", {
      ...event,
      organization: { id: "church", name: "Iglesia" },
    });

    await user.type(screen.getByPlaceholderText(/Agregar lugar/), "Sede norte");
    await user.click(screen.getByRole("button", { name: "Guardar" }));

    await waitFor(() => expect(saved).toHaveBeenCalledOnce());
    expect(api.putEventsById.mock.calls[0]?.[1]).toMatchObject({
      organizationId: "church",
    });
  });

  it("asks only for the speakers when it adds speakers", () => {
    open("speakers");

    expect(
      screen.getByRole("dialog", { name: "Agregar ponentes" }),
    ).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/Agregar ponente/)).toBeInTheDocument();
    expect(screen.queryByPlaceholderText(/Agregar lugar/)).toBeNull();
  });

  it("saves the event as it is with the place added, and tells it", async () => {
    const { user, showMessage, saved } = open("place");

    await user.type(screen.getByPlaceholderText(/Agregar lugar/), "Sede norte");
    await user.click(screen.getByRole("button", { name: "Guardar" }));

    await waitFor(() => expect(saved).toHaveBeenCalledOnce());
    expect(api.putEventsById).toHaveBeenCalledWith(
      EVENT,
      expect.objectContaining({
        name: "Culto",
        description: "Domingo",
        address: "Sede norte",
        organizationId: NODE,
        option: "THIS_EVENT",
      }),
    );
    expect(showMessage).toHaveBeenCalledWith("Evento actualizado.");
  });

  it("applies to every date of a series, and says so", async () => {
    const { user, saved } = open("place", series);
    expect(
      screen.getByText("Se agrega a todos los eventos de la serie."),
    ).toBeInTheDocument();

    await user.type(screen.getByPlaceholderText(/Agregar lugar/), "Sede norte");
    await user.click(screen.getByRole("button", { name: "Guardar" }));

    await waitFor(() => expect(saved).toHaveBeenCalledOnce());
    expect(api.putEventsById.mock.calls[0]?.[1]).toMatchObject({
      option: "ALL_EVENTS",
    });
  });

  it("does not say it applies to a series when it is a single event", () => {
    open("place");

    expect(screen.queryByText(/todos los eventos de la serie/)).toBeNull();
  });

  it("explains why it could not save and stays open to try again", async () => {
    api.putEventsById.mockRejectedValue(new Error("boom"));
    const { user, showMessage, saved, close } = open("place");

    await user.type(screen.getByPlaceholderText(/Agregar lugar/), "Sede norte");
    await user.click(screen.getByRole("button", { name: "Guardar" }));

    await waitFor(() =>
      expect(showMessage).toHaveBeenCalledWith(
        "No se pudo guardar el evento. Intenta de nuevo.",
      ),
    );
    expect(saved).not.toHaveBeenCalled();
    expect(close).not.toHaveBeenCalled();
    expect(
      screen.getByRole("dialog", { name: "Agregar lugar" }),
    ).toBeInTheDocument();
  });

  it("closes without saving", async () => {
    const { user, close } = open("place");

    await user.click(screen.getByRole("button", { name: "Cerrar" }));

    expect(close).toHaveBeenCalledOnce();
    expect(api.putEventsById).not.toHaveBeenCalled();
  });
});

describe("QuickEventDialog required fields", () => {
  it("has none: what it adds is optional", () => {
    open("place");

    expect(screen.getByRole("combobox", { name: "Lugar" })).not.toBeRequired();
    expect(screen.queryByText(/son obligatorios/)).not.toBeInTheDocument();
  });
});
