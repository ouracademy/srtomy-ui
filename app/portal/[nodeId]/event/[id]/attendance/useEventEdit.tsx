"use client";

import { useMemo, useState } from "react";
import { useForm, type UseFormReturn } from "react-hook-form-mui";
import type { EventResponse } from "@/app/(api)/generated/aPIOvejafiel.schemas";
import type { EventDetailFormData } from "@/app/portal/[nodeId]/event/EventForm";
import { EditEventDialog } from "./EditEventDialog";
import {
  describeChange,
  type EditOption,
  type EventChange,
} from "./eventChange";
import { eventFormValues } from "./eventFormValues";
import { useSaveEvent } from "./useSaveEvent";

export type EventEditTarget = Readonly<{
  nodeId: string;
  eventId: string;
  event: EventResponse;
  // Nothing needed saving: the part of the screen that edits can go away.
  close: () => void;
  // The event was saved: read it again.
  saved: () => void;
}>;

type EventEditRules = Readonly<{
  // Whether the change is one the part that edits is for. Anything else only
  // closes it.
  isForThisPart: (
    change: EventChange,
    values: EventDetailFormData,
    initial: EventDetailFormData,
  ) => boolean;
  // Refuses to save, saying why, when the values cannot be saved yet.
  canSave?: (
    values: EventDetailFormData,
    form: UseFormReturn<EventDetailFormData>,
    change: EventChange,
  ) => boolean;
}>;

// What a part of the event screen that changes only some of the event shares:
// the form that starts with the event, and saving it. A single event is saved
// at once; one of a series first asks which of its events the change reaches.
export const useEventEdit = ({
  nodeId,
  eventId,
  event,
  close,
  saved,
  isForThisPart,
  canSave,
}: EventEditTarget & EventEditRules) => {
  const initial = useMemo(() => eventFormValues(event), [event]);
  const form = useForm({ defaultValues: initial });
  const repeats = Boolean(event.recurrence);
  const [pending, setPending] = useState<EventDetailFormData | null>(null);

  const saveEvent = useSaveEvent({
    // The API refuses to move an event, and it may hang from another node.
    nodeId: event.organization?.id ?? nodeId,
    eventId,
    initial,
    repeats,
    saved,
  });
  const save = async (values: EventDetailFormData, option: EditOption) => {
    await saveEvent(values, option);
    setPending(null);
  };

  const submit = async (values: EventDetailFormData) => {
    const change = describeChange(initial, values);
    if (!isForThisPart(change, values, initial)) {
      close();
      return;
    }
    if (canSave && !canSave(values, form, change)) return;
    if (repeats) {
      setPending(values);
      return;
    }
    await save(values, "THIS_EVENT");
  };

  // The question of which events of a series, while there is a change to save.
  const confirmation = pending && (
    <EditEventDialog
      open
      repeats={repeats}
      change={describeChange(initial, pending)}
      close={() => setPending(null)}
      onConfirm={(option) => save(pending, option)}
    />
  );

  return { form, repeats, submit, confirmation };
};
