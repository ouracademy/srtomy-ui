import { useContext } from "react";
import { putEventsById } from "@/app/(api)/generated";
import type { EditEventResponse } from "@/app/(api)/generated/aPIOvejafiel.schemas";
import type { EventDetailFormData } from "@/app/portal/[nodeId]/event/EventForm";
import { SnackbarContext } from "@/app/(components)/SnackbarContext";
import { apiErrorMessage } from "@/app/(components)/apiErrorMessage";
import { toEditRequest, type EditOption } from "./eventChange";

type SaveEventContext = Readonly<{
  nodeId: string;
  eventId: string;
  // The values the form started with, to send only what changed.
  initial: EventDetailFormData;
  // The event belongs to a series.
  repeats: boolean;
  // The event was saved: read it again. The save is done when this is.
  saved: () => void | Promise<void>;
}>;

// What the API answers, in a sentence for the snackbar.
export const savedMessage = (result: EditEventResponse): string => {
  const parts = ["Evento actualizado."];
  if (result.notifiedPeople) {
    parts.push(
      `Se avisó por correo a ${result.notifiedPeople} ${result.notifiedPeople === 1 ? "persona" : "personas"}.`,
    );
  }
  if (result.keptEvents) {
    parts.push(
      `${result.keptEvents} ${result.keptEvents === 1 ? "evento" : "eventos"} con inscritos, asistencia o ya pasados no cambiaron.`,
    );
  }
  return parts.join(" ");
};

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
    let result: EditEventResponse;
    try {
      result = await putEventsById(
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
    } catch (error) {
      alert.showMessage(
        apiErrorMessage(
          error,
          "No se pudo guardar el evento. Intenta de nuevo.",
        ),
      );
      return;
    }
    alert.showMessage(savedMessage(result));
    await saved();
  };
};
