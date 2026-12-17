import { useContext } from "react";
import { putEventsById } from "@/app/(api)/generated";
import type { EventDetailFormData } from "@/app/portal/[nodeId]/event/EventForm";
import { SnackbarContext } from "@/app/(components)/SnackbarContext";
import { apiErrorMessage } from "@/app/(components)/apiErrorMessage";
import { savedMessage } from "./EditableEventForm";
import { toEditRequest, type EditOption } from "./eventChange";

type SaveEventContext = Readonly<{
  nodeId: string;
  eventId: string;
  // The values the form started with, to send only what changed.
  initial: EventDetailFormData;
  // The event belongs to a series.
  repeats: boolean;
  // The event was saved: read it again.
  saved: () => void;
}>;

// Saves an event with PUT /events/{id} and tells how it went in the snackbar:
// what the API changed, or why it could not. Resolves when it is done.
export const useSaveEvent = ({
  nodeId,
  eventId,
  initial,
  repeats,
  saved,
}: SaveEventContext) => {
  const alert = useContext(SnackbarContext);

  return async (values: EventDetailFormData, option: EditOption) => {
    try {
      const result = await putEventsById(
        eventId,
        toEditRequest({
          nodeId,
          initial,
          values,
          option,
          repeats,
          timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        }),
      );
      alert.showMessage(savedMessage(result));
      saved();
    } catch (error) {
      alert.showMessage(
        apiErrorMessage(
          error,
          "No se pudo guardar el evento. Intenta de nuevo.",
        ),
      );
    }
  };
};
