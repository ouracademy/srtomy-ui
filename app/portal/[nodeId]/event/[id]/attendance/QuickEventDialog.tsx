"use client";

import {
  Dialog,
  DialogContent,
  DialogTitle,
  Stack,
  Typography,
} from "@mui/material";
import { useContext } from "react";
import { FormContainer, useForm } from "react-hook-form-mui";
import { putEventsById } from "@/app/(api)/generated";
import type { EventResponse } from "@/app/(api)/generated/aPIOvejafiel.schemas";
import { DialogCloseButton } from "@/app/(components)/DialogCloseButton";
import type { EventDetailFormData } from "@/app/portal/[nodeId]/event/EventForm";
import {
  EventPlaceField,
  EventSpeakersField,
} from "@/app/(components)/EventPlaceAndSpeakers";
import { SaveButton } from "@/app/(components)/SaveButton";
import { SnackbarContext } from "@/app/(components)/SnackbarContext";
import { apiErrorMessage } from "@/app/(components)/apiErrorMessage";
import { savedMessage } from "./EditableEventForm";
import { toEditRequest } from "./eventChange";
import { eventFormValues } from "./eventFormValues";

export type QuickField = "place" | "speakers";

type QuickEventDialogProps = Readonly<{
  nodeId: string;
  eventId: string;
  event: EventResponse;
  // What is added: the place or the speakers, apart from the rest of the form.
  field: QuickField;
  close: () => void;
  // The event was saved: read it again.
  saved: () => void;
}>;

const titles: Record<QuickField, string> = {
  place: "Agregar lugar",
  speakers: "Agregar ponentes",
};

// A small box to add one thing to an event, from the list of what is left to
// complete. It sends the whole event as it is with that one thing changed.
export const QuickEventDialog = ({
  nodeId,
  eventId,
  event,
  field,
  close,
  saved,
}: QuickEventDialogProps) => {
  const alert = useContext(SnackbarContext);
  const initial = eventFormValues(event);
  const formContext = useForm({ defaultValues: initial });
  const repeats = Boolean(event.recurrence);

  const submit = async (values: EventDetailFormData) => {
    try {
      const result = await putEventsById(
        eventId,
        toEditRequest({
          // The API refuses to move an event, and it may hang from another node.
          nodeId: event.organization?.id ?? nodeId,
          initial,
          values,
          option: repeats ? "ALL_EVENTS" : "THIS_EVENT",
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

  return (
    <Dialog open onClose={close} fullWidth maxWidth="sm">
      <DialogCloseButton
        onClick={close}
        disabled={formContext.formState.isSubmitting}
      />
      <DialogTitle sx={{ pr: 6 }}>{titles[field]}</DialogTitle>
      <DialogContent>
        <FormContainer formContext={formContext} onSuccess={submit}>
          <Stack spacing={1.5} sx={{ pt: 1 }}>
            {field === "place" ? (
              <EventPlaceField nodeId={nodeId} />
            ) : (
              <EventSpeakersField nodeId={nodeId} />
            )}
            {repeats && (
              <Typography variant="body2" sx={{ color: "text.secondary" }}>
                Se agrega a todos los eventos de la serie.
              </Typography>
            )}
            <div>
              <SaveButton
                name="Guardar"
                loading={formContext.formState.isSubmitting}
              />
            </div>
          </Stack>
        </FormContainer>
      </DialogContent>
    </Dialog>
  );
};
