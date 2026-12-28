"use client";

import { Grid } from "@mui/material";
import { useContext } from "react";
import { DatePickerElement } from "react-hook-form-mui/date-pickers";
import { pickerAsDialog } from "@/app/(components)/pickerAsDialog";
import { RequiredFieldsNote } from "@/app/(components)/RequiredFieldsNote";
import { useGetEventsById } from "@/app/(api)/generated";
import { EndDateField } from "@/app/portal/[nodeId]/event/EndDateField";
import { RecurrenceFields } from "@/app/portal/[nodeId]/event/RecurrenceFields";
import { SnackbarContext } from "@/app/(components)/SnackbarContext";
import { lastsSeveralDays } from "@/app/(components)/eventRange";
import {
  filledPickerField,
  filledPickerSx,
} from "@/app/(components)/filledField";
import { EventCard, type EventCardPlace } from "./EventCard";
import { STOP_REPEATING_MESSAGE } from "./eventChange";

// The dates of an event from its date in the header, without opening the whole
// form: the day it starts, the day it ends and how it repeats. An event that
// repeats lasts one day, so its end is shown but follows the start. The hours,
// the place and the rest are changed from their own chips.
export const EventDatePopover = (place: EventCardPlace) => {
  const alert = useContext(SnackbarContext);
  const repeats = Boolean(place.event.recurrence);
  // A sub-event stays inside the dates of the event it is part of.
  const parentId = place.event.parentEventId;
  const { data: parent } = useGetEventsById(parentId ?? "", {
    swr: { enabled: Boolean(parentId) },
  });

  return (
    <EventCard
      {...place}
      label="Cambiar la fecha"
      seriesNote="Una serie dura un día. Al guardar eliges a cuáles eventos aplica."
      isForThisCard={(change) => change.scheduleMoved || change.ruleChanged}
      canSave={(values, _form, change) => {
        // Stopping a series is deleting its events, not editing it.
        if (
          repeats &&
          change.ruleChanged &&
          values.recurrence.frequency === "NONE"
        ) {
          alert.showMessage(STOP_REPEATING_MESSAGE);
          return false;
        }
        return true;
      }}
    >
      {(form) => (
        <>
          <RequiredFieldsNote />
          <Grid container spacing={1}>
            <Grid size={6}>
              <DatePickerElement
                {...pickerAsDialog}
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
          {!parentId &&
            !lastsSeveralDays({
              date: form.watch("date"),
              endDate: form.watch("endDate"),
            }) && <RecurrenceFields compact />}
        </>
      )}
    </EventCard>
  );
};
