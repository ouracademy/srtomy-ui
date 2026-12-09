"use client";

import { Grid, Popover, Stack, Typography } from "@mui/material";
import { useContext, useMemo, useState } from "react";
import { FormContainer, useForm } from "react-hook-form-mui";
import { DatePickerElement } from "react-hook-form-mui/date-pickers";
import { putEventsById, useGetEventsById } from "@/app/(api)/generated";
import type { EventResponse } from "@/app/(api)/generated/aPIOvejafiel.schemas";
import { EndDateField } from "@/app/(components)/EndDateField";
import type { EventDetailFormData } from "@/app/(components)/EventForm";
import { RecurrenceFields } from "@/app/(components)/RecurrenceFields";
import { SaveButton } from "@/app/(components)/SaveButton";
import { SnackbarContext } from "@/app/(components)/SnackbarContext";
import { apiErrorMessage } from "@/app/(components)/apiErrorMessage";
import { lastsSeveralDays } from "@/app/(components)/eventRange";
import {
  filledPickerField,
  filledPickerSx,
} from "@/app/(components)/filledField";
import { EditEventDialog } from "./EditEventDialog";
import { savedMessage } from "./EditableEventForm";
import {
  describeChange,
  STOP_REPEATING_MESSAGE,
  toEditRequest,
  type EditOption,
} from "./eventChange";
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

// The dates of an event from its date in the header, without opening the whole
// form: the day it starts, the day it ends and how it repeats. An event that
// repeats lasts one day, so its end is shown but follows the start. The hours,
// the place and the rest are changed from their own chips.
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
  const severalDays = lastsSeveralDays({
    date: formContext.watch("date"),
    endDate: formContext.watch("endDate"),
  });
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
    const change = describeChange(initial, values);
    if (!change.scheduleMoved && !change.ruleChanged) {
      close();
      return;
    }
    if (
      repeats &&
      change.ruleChanged &&
      values.recurrence.frequency === "NONE"
    ) {
      alert.showMessage(STOP_REPEATING_MESSAGE);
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
            sx: { width: 340, maxWidth: "calc(100% - 32px)", borderRadius: 4 },
          },
        }}
        sx={{ mt: 1 }}
      >
        <FormContainer formContext={formContext} onSuccess={submit}>
          <Stack spacing={1.5} sx={{ p: 2 }}>
            <Grid container spacing={1}>
              <Grid size={6}>
                <DatePickerElement
                  sx={filledPickerSx}
                  label="Fecha"
                  name="date"
                  minDate={parent?.start}
                  maxDate={parent?.end}
                  required
                  inputProps={filledPickerField}
                />
              </Grid>
              <Grid size={6}>
                <EndDateField maxDate={parent?.end} readOnly={repeats} />
              </Grid>
            </Grid>
            {/* A sub-event does not repeat, nor does one of several days. */}
            {!parentId && !severalDays && (
              <Stack sx={{ alignItems: "flex-start" }}>
                <RecurrenceFields compact />
              </Stack>
            )}
            {repeats && (
              <Typography variant="caption" sx={{ color: "text.secondary" }}>
                Una serie dura un día. Al guardar eliges a cuáles eventos
                aplica.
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
