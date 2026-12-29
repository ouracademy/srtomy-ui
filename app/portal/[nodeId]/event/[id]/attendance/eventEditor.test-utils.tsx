import { zodResolver } from "@hookform/resolvers/zod";
import { LocalizationProvider } from "@mui/x-date-pickers";
import { AdapterDateFns } from "@mui/x-date-pickers/AdapterDateFns";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useEffect, type ReactNode } from "react";
import { FormProvider, useForm, type UseFormReturn } from "react-hook-form-mui";
import { afterEach, beforeEach, expect, vi } from "vitest";
import type { EventResponse } from "@/app/(api)/generated/aPIOvejafiel.schemas";
import { SnackbarContext } from "@/app/(components)/SnackbarContext";
import type { EventDetailFormData } from "@/app/portal/[nodeId]/event/EventForm";
import { eventFormSchema } from "@/app/portal/[nodeId]/event/eventFormSchema";
import { EventEditor, type EventEditorState } from "./EventEditor";
import { eventFormValues } from "./eventFormValues";

// What the tests of the edit mode of the event screen share.

export const NODE = "11111111-1111-1111-1111-111111111111";
export const EVENT = "33333333-3333-3333-3333-333333333333";

// The API double: each test file points `putEventsById` of its mock here.
export const putEventsById = vi.fn();

// Every test starts with the API answering that the event was saved.
export const resetEditorTests = () => {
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

// The screen of an event inside its edit mode: what each test draws with the
// state of the editor.
export const renderEditor = (
  event: EventResponse,
  screenOf: (editor: EventEditorState) => ReactNode,
  // What the screen does once the event was saved (it reads it again).
  onSaved: () => void | Promise<void> = vi.fn(),
) => {
  const showMessage = vi.fn();
  render(
    <LocalizationProvider dateAdapter={AdapterDateFns}>
      <SnackbarContext.Provider value={{ message: "", showMessage }}>
        <EventEditor
          nodeId={NODE}
          eventId={EVENT}
          event={event}
          onSaved={onSaved}
        >
          {screenOf}
        </EventEditor>
      </SnackbarContext.Provider>
    </LocalizationProvider>,
  );
  return { showMessage, onSaved, user: userEvent.setup() };
};

// A part of the screen on its own, inside a form that starts with the event, as
// the edit mode gives it. `values` reads what the form holds.
export const renderInForm = (ui: ReactNode, event: EventResponse) => {
  const holder: { form?: UseFormReturn<EventDetailFormData> } = {};
  const Harness = () => {
    const form = useForm({
      defaultValues: eventFormValues(event),
      resolver: zodResolver(eventFormSchema),
    });
    useEffect(() => {
      holder.form = form;
    }, [form]);
    return <FormProvider {...form}>{ui}</FormProvider>;
  };
  render(
    <LocalizationProvider dateAdapter={AdapterDateFns}>
      <Harness />
    </LocalizationProvider>,
  );
  return {
    values: () => holder.form?.getValues() as EventDetailFormData,
    user: userEvent.setup(),
  };
};

// The chip of the header that a card hangs from.
export const chip = () =>
  document.body.appendChild(document.createElement("button"));

// Saves a series and applies the change to all of its events. Nothing is sent
// until the person says which events it reaches.
export const saveForAllEvents = async (user: Person) => {
  await user.click(screen.getByRole("button", { name: "Guardar" }));
  expect(putEventsById).not.toHaveBeenCalled();
  await user.click(screen.getByRole("radio", { name: "Todos los eventos" }));
  await user.click(screen.getByRole("button", { name: "Guardar cambios" }));
};
