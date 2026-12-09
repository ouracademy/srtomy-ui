"use client";

import { Popover, Stack, Typography } from "@mui/material";
import { useContext, useMemo, useState } from "react";
import { FormContainer, useForm } from "react-hook-form-mui";
import { DatePickerElement } from "react-hook-form-mui/date-pickers";
import { putEventsById, useGetEventsById } from "@/app/(api)/generated";
import type { EventResponse } from "@/app/(api)/generated/aPIOvejafiel.schemas";
import { EndDateField } from "@/app/(components)/EndDateField";
import type { EventDetailFormData } from "@/app/(components)/EventForm";
import { SaveButton } from "@/app/(components)/SaveButton";
import { SnackbarContext } from "@/app/(components)/SnackbarContext";
import { apiErrorMessage } from "@/app/(components)/apiErrorMessage";
import {
  filledPickerField,
  filledPickerSx,
} from "@/app/(components)/filledField";
import { EditEventDialog } from "./EditEventDialog";
import { savedMessage } from "./EditableEventForm";
import { describeChange, toEditRequest, type EditOption } from "./eventChange";
import { eventFormValues } from "./eventFormValues";

type EventDatePopoverProps = Readonly<{
  nodeId: string;
  eventId: string;
  event: EventResponse;
  // The chip with the date, which the card hangs from.
  anchor: HTMLElement;
  close: () => void;
  // The event was saved: read it again.
  saved: () => void;
}>;

// Moves the day of an event from its date in the header, without opening the
// whole form: the day it starts and, unless it repeats, the day it ends. The
// hours, the repetition and the rest are changed from "Editar".
export const EventDatePopover = ({
  nodeId,
  eventId,
  event,
  anchor,
  close,
  saved,
}: EventDatePopoverProps) => {
  const alert = useContext(SnackbarContext);
  const initial = useMemo(() => eventFormValues(event), [event]);
  const formContext = useForm({ defaultValues: initial });
  const repeats = Boolean(event.recurrence);
  // A series asks which of its events the new day reaches.
  const [pending, setPending] = useState<EventDetailFormData | null>(null);
  // A sub-event stays inside the dates of the event it is part of.
  const parentId = event.parentEventId;
  const { data: parent } = useGetEventsById(parentId ?? "", {
    swr: { enabled: Boolean(parentId) },
  });

  const save = async (values: EventDetailFormData, option: EditOption) => {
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
    } finally {
      setPending(null);
    }
  };

  const submit = async (values: EventDetailFormData) => {
    if (!describeChange(initial, values).scheduleMoved) {
      close();
      return;
    }
    if (repeats) {
      setPending(values);
      return;
    }
    await save(values, "THIS_EVENT");
  };

  return (
    <>
      <Popover
        open
        anchorEl={anchor}
        onClose={close}
        anchorOrigin={{ vertical: "bottom", horizontal: "left" }}
        slotProps={{
          paper: {
            role: "dialog",
            "aria-label": "Cambiar la fecha",
            sx: { width: 290, maxWidth: "calc(100% - 32px)", borderRadius: 4 },
          },
        }}
        sx={{ mt: 1 }}
      >
        <FormContainer formContext={formContext} onSuccess={submit}>
          <Stack spacing={1.5} sx={{ p: 2 }}>
            <DatePickerElement
              sx={filledPickerSx}
              label="Fecha"
              name="date"
              minDate={parent?.start}
              maxDate={parent?.end}
              required
              inputProps={filledPickerField}
            />
            {/* An event that repeats lasts one day: its end follows its start. */}
            <EndDateField hidden={repeats} maxDate={parent?.end} />
            {repeats && (
              <Typography variant="caption" sx={{ color: "text.secondary" }}>
                Se repite: al guardar eliges a cuáles eventos aplica.
              </Typography>
            )}
            <SaveButton
              name="Guardar"
              loading={formContext.formState.isSubmitting}
            />
          </Stack>
        </FormContainer>
      </Popover>
      {pending && (
        <EditEventDialog
          open
          repeats={repeats}
          change={describeChange(initial, pending)}
          close={() => setPending(null)}
          onConfirm={(option) => save(pending, option)}
        />
      )}
    </>
  );
};
