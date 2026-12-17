import type { EventResponse } from "@/app/(api)/generated/aPIOvejafiel.schemas";
import type { EventDetailFormData } from "@/app/portal/[nodeId]/event/EventForm";
import { fromRecurrenceResponse } from "@/app/(components)/recurrence";
import { noRegistration } from "@/app/(components)/registration";

// What the form of an event starts with: the event as the API has it.
export const eventFormValues = (event: EventResponse): EventDetailFormData => {
  const parentId = event.parentEventId;
  return {
    name: event.title ?? "",
    date: event.start ?? new Date(),
    endDate: event.end ?? event.start ?? new Date(),
    startTime: event.start ?? new Date(),
    endTime: event.end ?? new Date(),
    recurrence: fromRecurrenceResponse(event.recurrence),
    type: event.isACourse ? 1 : 0,
    address: event.address,
    speakers: (event.speakers ?? []).map((speaker) => ({
      id: speaker.id ?? "",
      label:
        speaker.fullName ??
        `${speaker.firstName ?? ""} ${speaker.lastName ?? ""}`.trim(),
    })),
    description: event.description,
    // How a sub-event is entered; an event on its own has no such thing.
    requiresContainerRegistration: parentId
      ? Boolean(event.requiresContainerRegistration)
      : undefined,
    registrationMode: parentId
      ? (event.registrationMode ?? "INHERIT")
      : undefined,
    // Shown and changed in its own panel, not in this form.
    registration: noRegistration(),
  };
};
