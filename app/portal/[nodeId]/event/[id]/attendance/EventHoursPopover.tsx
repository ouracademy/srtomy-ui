"use client";

import { Grid, Popover, Stack, Typography } from "@mui/material";
import { TimePicker } from "@mui/x-date-pickers";
import { renderTimeViewClock } from "@mui/x-date-pickers/timeViewRenderers";
import { useMemo, useState } from "react";
import { FormContainer, useForm } from "react-hook-form-mui";
import type { EventResponse } from "@/app/(api)/generated/aPIOvejafiel.schemas";
import type { EventDetailFormData } from "@/app/(components)/EventForm";
import { SaveButton } from "@/app/(components)/SaveButton";
import { eventRange, lastsSeveralDays } from "@/app/(components)/eventRange";
import {
  filledPickerField,
  filledPickerSx,
} from "@/app/(components)/filledField";
import { EditEventDialog } from "./EditEventDialog";
import { describeChange, type EditOption } from "./eventChange";
import { eventFormValues } from "./eventFormValues";
import { useSaveEvent } from "./useSaveEvent";

type EventHoursPopoverProps = Readonly<{
  nodeId: string;
  eventId: string;
  event: EventResponse;
  // The chip with the hours, which the card hangs from.
  anchor: HTMLElement;
  close: () => void;
  // The event was saved: read it again.
  saved: () => void;
}>;

const clockViews = {
  hours: renderTimeViewClock,
  minutes: renderTimeViewClock,
  seconds: renderTimeViewClock,
};

// The hour an event starts and the hour it ends, from its hours in the header,
// without opening the whole form. The days are changed from the date.
export const EventHoursPopover = ({
  nodeId,
  eventId,
  event,
  anchor,
  close,
  saved,
}: EventHoursPopoverProps) => {
  const initial = useMemo(() => eventFormValues(event), [event]);
  const formContext = useForm({ defaultValues: initial });
  const repeats = Boolean(event.recurrence);
  // A series asks which of its events the new hours reach.
  const [pending, setPending] = useState<EventDetailFormData | null>(null);
  const startTime = formContext.watch("startTime");
  const endTime = formContext.watch("endTime");
  const severalDays = lastsSeveralDays({
    date: formContext.watch("date"),
    endDate: formContext.watch("endDate"),
  });
  const endError = formContext.formState.errors.endTime;

  const saveEvent = useSaveEvent({ nodeId, eventId, initial, repeats, saved });
  const save = async (values: EventDetailFormData, option: EditOption) => {
    await saveEvent(values, option);
    setPending(null);
  };

  const submit = async (values: EventDetailFormData) => {
    const { start, end } = eventRange(values);
    if (end <= start) {
      formContext.setError("endTime", {
        message: "El evento debe terminar después de empezar",
      });
      return;
    }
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
            "aria-label": "Cambiar la hora",
            sx: { width: 340, maxWidth: "calc(100% - 32px)", borderRadius: 4 },
          },
        }}
        sx={{ mt: 1 }}
      >
        <FormContainer formContext={formContext} onSuccess={submit}>
          <Stack spacing={1.5} sx={{ p: 2 }}>
            <Grid container spacing={1}>
              <Grid size={6}>
                <TimePicker
                  ampm
                  label="Hora de inicio"
                  sx={filledPickerSx}
                  value={startTime}
                  onChange={(value) => {
                    if (value !== null) {
                      formContext.setValue("startTime", value);
                      formContext.clearErrors("endTime");
                    }
                  }}
                  slotProps={{ textField: filledPickerField }}
                  viewRenderers={clockViews}
                />
              </Grid>
              <Grid size={6}>
                <TimePicker
                  ampm
                  label="Hora de fin"
                  minTime={severalDays ? undefined : startTime}
                  sx={filledPickerSx}
                  value={endTime}
                  onChange={(value) => {
                    if (value !== null) {
                      formContext.setValue("endTime", value);
                      formContext.clearErrors("endTime");
                    }
                  }}
                  slotProps={{
                    textField: {
                      ...filledPickerField,
                      error: Boolean(endError),
                    },
                  }}
                  viewRenderers={clockViews}
                />
              </Grid>
            </Grid>
            {endError?.message && (
              <Typography variant="caption" sx={{ color: "error.main" }}>
                {endError.message}
              </Typography>
            )}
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
