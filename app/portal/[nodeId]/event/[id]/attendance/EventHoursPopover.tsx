"use client";

import { Grid, Typography } from "@mui/material";
import { TimePicker } from "@mui/x-date-pickers";
import { renderTimeViewClock } from "@mui/x-date-pickers/timeViewRenderers";
import { pickerAsDialog } from "@/app/(components)/pickerAsDialog";
import { RequiredFieldsNote } from "@/app/(components)/RequiredFieldsNote";
import { eventRange, lastsSeveralDays } from "@/app/(components)/eventRange";
import {
  filledPickerField,
  filledPickerSx,
} from "@/app/(components)/filledField";
import { EventCard, type EventCardPlace } from "./EventCard";

const clockViews = {
  hours: renderTimeViewClock,
  minutes: renderTimeViewClock,
  seconds: renderTimeViewClock,
};

// The hour an event starts and the hour it ends, from its hours in the header,
// without opening the whole form. The days are changed from the date.
export const EventHoursPopover = (place: EventCardPlace) => (
  <EventCard
    {...place}
    label="Cambiar la hora"
    seriesNote="Se repite: al guardar eliges a cuáles eventos aplica."
    isForThisCard={(change) => change.scheduleMoved}
    canSave={(values, form) => {
      const { start, end } = eventRange(values);
      if (end > start) return true;
      form.setError("endTime", {
        message: "El evento debe terminar después de empezar",
      });
      return false;
    }}
  >
    {(form) => {
      const startTime = form.watch("startTime");
      const severalDays = lastsSeveralDays({
        date: form.watch("date"),
        endDate: form.watch("endDate"),
      });
      const endError = form.formState.errors.endTime;
      return (
        <>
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
                    form.setValue("startTime", value);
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
                    form.setValue("endTime", value);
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
        </>
      );
    }}
  </EventCard>
);
