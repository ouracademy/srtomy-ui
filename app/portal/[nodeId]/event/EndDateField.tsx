"use client";

import { isBefore, isSameDay, startOfDay } from "date-fns";
import { useEffect, useRef } from "react";
import { useFormContext } from "react-hook-form-mui";
import { DatePickerElement } from "react-hook-form-mui/date-pickers";
import { pickerAsDialog } from "@/app/(components)/pickerAsDialog";
import type { EventDetailFormData } from "./eventFormSchema";
import { lastsSeveralDays } from "@/app/(components)/eventRange";
import {
  filledPickerField,
  filledPickerSx,
} from "@/app/(components)/filledField";
import { noRecurrence } from "@/app/(components)/recurrence";

// The day the event ends, next to the day it starts: an event of several days
// (a conference, a retreat) is one whose end day is another one. Must be
// rendered inside the EventForm's FormContainer.
type EndDateFieldProps = Readonly<{
  // The last day allowed (the end of the event this one is part of).
  maxDate?: Date;
  // Keeps the end following the start without showing the day.
  hidden?: boolean;
  // Shown but not editable: the day follows the start. Not `disabled`, which
  // would take the value out of the form.
  readOnly?: boolean;
}>;

export const EndDateField = ({
  maxDate,
  hidden = false,
  readOnly = false,
}: EndDateFieldProps) => {
  const form = useFormContext<EventDetailFormData>();
  const date = form.watch("date");
  const endDate = form.watch("endDate");
  const repeats = form.watch("recurrence").frequency !== "NONE";
  const severalDays = lastsSeveralDays({ date, endDate });
  const previousDate = useRef(date);

  // The end follows the start while the event is of one day, and is never
  // before it. An event that lasts days does not also repeat, but one that
  // only moved its start is not one that lasts days: its end follows first.
  useEffect(() => {
    const previous = previousDate.current;
    previousDate.current = date;
    const moved = previous.getTime() !== date.getTime();
    if (
      moved &&
      (isSameDay(previous, endDate) ||
        isBefore(startOfDay(endDate), startOfDay(date)))
    ) {
      form.setValue("endDate", date, { shouldDirty: true });
      return;
    }
    if (severalDays && repeats) {
      form.setValue("recurrence", noRecurrence(), { shouldDirty: true });
    }
  }, [date, endDate, severalDays, repeats, form]);

  if (hidden) return null;

  return (
    <DatePickerElement
      {...pickerAsDialog}
      sx={readOnly ? { ...filledPickerSx, opacity: 0.6 } : filledPickerSx}
      inputProps={filledPickerField}
      label="Hasta"
      name="endDate"
      minDate={date}
      maxDate={maxDate}
      readOnly={readOnly}
      required
    />
  );
};
