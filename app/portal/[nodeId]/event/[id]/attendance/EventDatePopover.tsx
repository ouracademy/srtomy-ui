"use client";

import { Grid, Typography } from "@mui/material";
import { useFormContext } from "react-hook-form-mui";
import { DatePickerElement } from "react-hook-form-mui/date-pickers";
import { pickerAsDialog } from "@/app/(components)/pickerAsDialog";
import { RequiredFieldsNote } from "@/app/(components)/RequiredFieldsNote";
import { useGetEventsById } from "@/app/(api)/generated";
import type { EventResponse } from "@/app/(api)/generated/aPIOvejafiel.schemas";
import { EndDateField } from "@/app/portal/[nodeId]/event/EndDateField";
import type { EventDetailFormData } from "@/app/portal/[nodeId]/event/EventForm";
import { RecurrenceFields } from "@/app/portal/[nodeId]/event/RecurrenceFields";
import { lastsSeveralDays } from "@/app/(components)/eventRange";
import {
  filledPickerField,
  filledPickerSx,
} from "@/app/(components)/filledField";
import { DraftPopover, type DraftPopoverPlace } from "./DraftPopover";

// The dates of the form of an event, from its date in the header: the day it
// starts, the day it ends and how it repeats. An event that repeats lasts one
// day, so its end is shown but follows the start. The hours are changed from
// their own chip.
export const EventDatePopover = ({
  event,
  ...place
}: DraftPopoverPlace & Readonly<{ event: EventResponse }>) => {
  const form = useFormContext<EventDetailFormData>();
  const repeats = Boolean(event.recurrence);
  // A sub-event stays inside the dates of the event it is part of.
  const parentId = event.parentEventId;
  const { data: parent } = useGetEventsById(parentId ?? "", {
    swr: { enabled: Boolean(parentId) },
  });

  return (
    <DraftPopover {...place} label="Cambiar la fecha">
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
      {repeats && (
        <Typography variant="caption" sx={{ color: "text.secondary" }}>
          Una serie dura un día. Al guardar eliges a cuáles eventos aplica.
        </Typography>
      )}
    </DraftPopover>
  );
};
