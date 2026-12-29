"use client";

import { Grid, Typography } from "@mui/material";
import { TimePicker } from "@mui/x-date-pickers";
import { renderTimeViewClock } from "@mui/x-date-pickers/timeViewRenderers";
import { pickerAsDialog } from "@/app/(components)/pickerAsDialog";
import { RequiredFieldsNote } from "@/app/(components)/RequiredFieldsNote";
import { lastsSeveralDays } from "@/app/(components)/eventRange";
import {
  filledPickerField,
  filledPickerSx,
} from "@/app/(components)/filledField";
import { useFormContext } from "react-hook-form-mui";
import type { EventDetailFormData } from "@/app/portal/[nodeId]/event/EventForm";
import { DraftPopover, type DraftPopoverPlace } from "./DraftPopover";

const clockViews = {
  hours: renderTimeViewClock,
  minutes: renderTimeViewClock,
  seconds: renderTimeViewClock,
};

// The hour the form of an event starts and the hour it ends, from its hours in
// the header. The days are changed from the date.
export const EventHoursPopover = (place: DraftPopoverPlace) => {
  const form = useFormContext<EventDetailFormData>();
  const startTime = form.watch("startTime");
  const severalDays = lastsSeveralDays({
    date: form.watch("date"),
    endDate: form.watch("endDate"),
  });
  const endError = form.formState.errors.endTime;
  return (
    <DraftPopover
      {...place}
      label="Cambiar la hora"
      // It does not close with an end that comes before the start.
      onAccept={async () => {
        if (await form.trigger("endTime")) place.close();
      }}
    >
      <RequiredFieldsNote />
      <Grid container spacing={1}>
        <Grid size={6}>
          <TimePicker
            {...pickerAsDialog}
            ampm
            label="Hora de inicio"
            sx={filledPickerSx}
            value={startTime}
            onChange={(value) => {
              if (value !== null) {
                form.setValue("startTime", value, { shouldDirty: true });
                form.clearErrors("endTime");
              }
            }}
            slotProps={{
              textField: { ...filledPickerField, required: true },
            }}
            viewRenderers={clockViews}
          />
        </Grid>
        <Grid size={6}>
          <TimePicker
            {...pickerAsDialog}
            ampm
            label="Hora de fin"
            minTime={severalDays ? undefined : startTime}
            sx={filledPickerSx}
            value={form.watch("endTime")}
            onChange={(value) => {
              if (value !== null) {
                form.setValue("endTime", value, { shouldDirty: true });
                form.clearErrors("endTime");
              }
            }}
            slotProps={{
              textField: {
                ...filledPickerField,
                required: true,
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
    </DraftPopover>
  );
};
