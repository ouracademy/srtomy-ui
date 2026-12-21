import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { LocalizationProvider } from "@mui/x-date-pickers";
import { AdapterDateFns } from "@mui/x-date-pickers/AdapterDateFns";
import type { ComponentType } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { EventResponse } from "@/app/(api)/generated/aPIOvejafiel.schemas";
import { SnackbarContext } from "@/app/(components)/SnackbarContext";
import type { EventCardPlace } from "./EventCard";

// What the tests of the cards that hang from the header chips share.

export const NODE = "11111111-1111-1111-1111-111111111111";
export const EVENT = "33333333-3333-3333-3333-333333333333";

// The API double: each test file points `putEventsById` of its mock here.
export const putEventsById = vi.fn();

// Every test starts with the API answering that the event was saved.
export const resetCardTests = () => {
  beforeEach(() => {
    putEventsById
      .mockReset()
      .mockResolvedValue({ id: EVENT, keptEvents: 0, notifiedPeople: 0 });
  });
  afterEach(cleanup);
};

export const oneOff: EventResponse = {
  id: EVENT,
  title: "Retiro",
  start: new Date(2026, 1, 2, 15, 0),
  end: new Date(2026, 1, 2, 17, 0),
  isACourse: false,
};

export const series: EventResponse = {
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

export type Person = ReturnType<typeof userEvent.setup>;

export const openCard = (
  Card: ComponentType<EventCardPlace>,
  event: EventResponse,
) => {
  const showMessage = vi.fn();
  const saved = vi.fn();
  const close = vi.fn();
  const anchor = document.body.appendChild(document.createElement("button"));
  render(
    <LocalizationProvider dateAdapter={AdapterDateFns}>
      <SnackbarContext.Provider value={{ message: "", showMessage }}>
        <Card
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

// Saves a series and applies the change to all of its events. Nothing is sent
// until the person says which events it reaches.
export const saveForAllEvents = async (user: Person) => {
  await user.click(screen.getByRole("button", { name: "Guardar" }));
  expect(putEventsById).not.toHaveBeenCalled();
  await user.click(screen.getByRole("radio", { name: "Todos los eventos" }));
  await user.click(screen.getByRole("button", { name: "Guardar cambios" }));
};

type Behaviour = Readonly<{
  Card: ComponentType<EventCardPlace>;
  // How the card is named for a screen reader.
  name: string;
  // What a person does in the card to change something it is for.
  change: (user: Person) => Promise<void>;
  // What the save sends besides the option, when `change` is the name itself.
  sends?: Record<string, unknown>;
}>;

// What every card does the same way: save the change for a single event,
// ask which events of a series it reaches, say why it could not save, and
// close when nothing changed.
export const itBehavesLikeAnEventCard = ({
  Card,
  name,
  change,
  sends = { name: "Retiro" },
}: Behaviour) =>
  describe("as a card of the header", () => {
    it("saves for this event only when it does not repeat, and says so", async () => {
      const { user, saved, showMessage } = openCard(Card, oneOff);

      await change(user);
      await user.click(screen.getByRole("button", { name: "Guardar" }));

      await waitFor(() => expect(saved).toHaveBeenCalledOnce());
      expect(putEventsById.mock.calls[0]?.[1]).toMatchObject({
        ...sends,
        organizationId: NODE,
        option: "THIS_EVENT",
      });
      expect(showMessage).toHaveBeenCalledWith("Evento actualizado.");
    });

    it("closes without saving when nothing changed", async () => {
      const { user, close, saved } = openCard(Card, oneOff);

      await user.click(screen.getByRole("button", { name: "Guardar" }));

      await waitFor(() => expect(close).toHaveBeenCalledOnce());
      expect(putEventsById).not.toHaveBeenCalled();
      expect(saved).not.toHaveBeenCalled();
    });

    it("asks which events of a series the change reaches", async () => {
      const { user, saved } = openCard(Card, series);

      await change(user);
      await saveForAllEvents(user);

      await waitFor(() => expect(saved).toHaveBeenCalledOnce());
      expect(putEventsById.mock.calls[0]?.[1].option).toBe("ALL_EVENTS");
    });

    it("does not save a series when the person cancels which events it reaches", async () => {
      const { user, saved } = openCard(Card, series);

      await change(user);
      await user.click(screen.getByRole("button", { name: "Guardar" }));
      await user.click(screen.getByRole("button", { name: "Cancelar" }));

      expect(putEventsById).not.toHaveBeenCalled();
      expect(saved).not.toHaveBeenCalled();
      expect(screen.getByRole("dialog", { name })).toBeInTheDocument();
    });

    it("explains why it could not save and stays open to try again", async () => {
      putEventsById.mockRejectedValue(new Error("boom"));
      const { user, showMessage, saved, close } = openCard(Card, oneOff);

      await change(user);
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
