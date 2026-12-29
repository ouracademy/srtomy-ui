"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useContext, useMemo, useState } from "react";
import { useForm, type FieldErrors } from "react-hook-form-mui";
import type { EventResponse } from "@/app/(api)/generated/aPIOvejafiel.schemas";
import { SnackbarContext } from "@/app/(components)/SnackbarContext";
import type { EventDetailFormData } from "@/app/portal/[nodeId]/event/EventForm";
import { eventFormSchema } from "@/app/portal/[nodeId]/event/eventFormSchema";
import { EditEventDialog } from "./EditEventDialog";
import {
  describeChange,
  hasChanges,
  STOP_REPEATING_MESSAGE,
  type EditOption,
} from "./eventChange";
import { eventFormValues } from "./eventFormValues";
import { useSaveEvent } from "./useSaveEvent";

type EventEditorOptions = Readonly<{
  nodeId: string;
  eventId: string;
  event: EventResponse;
  // Nothing needed saving: the screen can leave the edit mode.
  close: () => void;
  // The event was saved: read it again and leave the edit mode.
  saved: () => void | Promise<void>;
}>;

// The first message of the form, for the snackbar when it cannot be saved.
const firstMessage = (errors: FieldErrors<EventDetailFormData>) =>
  Object.values(errors).find(
    (error): error is { message: string } =>
      typeof error?.message === "string" && error.message !== "",
  )?.message ?? "Revisa los datos del evento.";

// The one form of the event screen while it is edited: it starts with the event
// and every part of the screen (name, date, hours, place, speakers, description,
// how a sub-event is entered) changes its fields, without saving. Saving sends
// everything at once, so whoever signed up gets one email. An event of a series
// first asks which of its events the change reaches.
export const useEventEditor = ({
  nodeId,
  eventId,
  event,
  close,
  saved,
}: EventEditorOptions) => {
  const alert = useContext(SnackbarContext);
  const initial = useMemo(() => eventFormValues(event), [event]);
  const form = useForm({
    defaultValues: initial,
    resolver: zodResolver(eventFormSchema),
  });
  const repeats = Boolean(event.recurrence);
  const [pending, setPending] = useState<EventDetailFormData | null>(null);
  // Anything that would be lost by leaving. Asked when leaving, not watched, so
  // typing does not render the whole screen again.
  const hasUnsavedChanges = () => hasChanges(initial, form.getValues());

  const saveEvent = useSaveEvent({ nodeId, eventId, initial, repeats, saved });
  const save = async (values: EventDetailFormData, option: EditOption) => {
    await saveEvent(values, option);
    setPending(null);
  };

  const submit = async (values: EventDetailFormData) => {
    if (!hasChanges(initial, values)) {
      close();
      return;
    }
    const change = describeChange(initial, values);
    // Stopping a series is deleting its events, not editing it.
    if (
      repeats &&
      change.ruleChanged &&
      values.recurrence.frequency === "NONE"
    ) {
      alert.showMessage(STOP_REPEATING_MESSAGE);
      return;
    }
    // A series asks which occurrences it reaches, and ending the sign-ups of a
    // sub-event cancels them, so both ask first.
    if (repeats || change.ownSignUpsEnd) {
      setPending(values);
      return;
    }
    await save(values, "THIS_EVENT");
  };

  const submitForm = form.handleSubmit(submit, (errors) =>
    alert.showMessage(firstMessage(errors)),
  );

  const confirmation = pending && (
    <EditEventDialog
      open
      repeats={repeats}
      change={describeChange(initial, pending)}
      close={() => setPending(null)}
      onConfirm={(option) => save(pending, option)}
    />
  );

  return {
    form,
    initial,
    hasUnsavedChanges,
    submitting: form.formState.isSubmitting,
    submit: () => void submitForm(),
    confirmation,
  };
};
