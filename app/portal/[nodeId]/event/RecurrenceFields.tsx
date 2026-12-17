"use client";

import RepeatIcon from "@mui/icons-material/Repeat";
import {
  Box,
  InputAdornment,
  MenuItem,
  TextField,
  Typography,
} from "@mui/material";
import { useState } from "react";
import { useFormContext } from "react-hook-form-mui";
import { CustomRecurrenceDialog } from "@/app/(components)/CustomRecurrenceDialog";
import type { EventDetailFormData } from "./eventFormSchema";
import { filledTextFieldSx } from "@/app/(components)/filledField";
import {
  describeRecurrence,
  describeRecurrenceParts,
  noRecurrence,
  recurrencePreset,
  type RecurrenceFormData,
  type RecurrencePreset,
} from "@/app/(components)/recurrence";

// Read by a screen reader and by tests, not seen.
const visuallyHidden = {
  position: "absolute",
  width: 1,
  height: 1,
  overflow: "hidden",
  clipPath: "inset(50%)",
} as const;

// "CUSTOM" is the current custom rule (shown as its description); "PERSONALIZE"
// is the action that opens the dialog to edit it.
type Choice = RecurrencePreset | "PERSONALIZE";

type RecurrenceFieldsProps = Readonly<{
  // Shows how the event repeats as text, without controls.
  readOnly?: boolean;
  // A small pill that takes the room of its text, to share a row.
  compact?: boolean;
}>;

// How the event repeats, like Google Calendar: not at all, every day, every
// week, or a custom rule edited in a dialog. Must be rendered inside the
// EventForm's FormContainer.
export const RecurrenceFields = ({
  readOnly = false,
  compact = false,
}: RecurrenceFieldsProps) => {
  const form = useFormContext<EventDetailFormData>();
  const recurrence = form.watch("recurrence");
  const date = form.watch("date");
  const [customOpen, setCustomOpen] = useState(false);

  const set = (value: RecurrenceFormData) =>
    form.setValue("recurrence", value, {
      shouldDirty: true,
      shouldValidate: form.formState.isSubmitted,
    });

  if (readOnly) {
    return (
      <Typography aria-label="Repetición">
        {describeRecurrence(recurrence, date)}
      </Typography>
    );
  }

  const preset = recurrencePreset(recurrence, date);

  const choose = (choice: Choice) => {
    switch (choice) {
      case "NONE":
        set(noRecurrence());
        break;
      case "DAILY":
        set({ ...noRecurrence(), frequency: "DAILY" });
        break;
      case "WEEKLY":
        set({
          ...noRecurrence(),
          frequency: "WEEKLY",
          daysOfWeek: [date.getDay()],
        });
        break;
      case "PERSONALIZE":
        setCustomOpen(true);
        break;
      case "CUSTOM":
        break;
    }
  };

  // A custom rule is long: in the small pill it takes two lines, the rule and
  // when it stops. The comma between them is there for those who read it aloud.
  const { rule, end } = describeRecurrenceParts(recurrence, date);
  const choiceLabels: Record<string, string> = {
    NONE: "No se repite",
    DAILY: "Todos los días",
    WEEKLY: "Todas las semanas",
  };
  const renderChoice = (value: unknown) =>
    value === "CUSTOM" && end ? (
      <>
        <Box component="span" sx={{ display: "block" }}>
          {rule}
          <Box component="span" sx={visuallyHidden}>
            ,{" "}
          </Box>
        </Box>
        <Box
          component="span"
          sx={{ display: "block", fontSize: 12, color: "text.secondary" }}
        >
          {end}
        </Box>
      </>
    ) : value === "CUSTOM" ? (
      rule
    ) : (
      (choiceLabels[String(value)] ?? "")
    );

  return (
    <>
      <TextField
        select
        fullWidth={!compact}
        variant={compact ? "outlined" : "filled"}
        size={compact ? "small" : "medium"}
        label="Se repite"
        sx={
          compact
            ? {
                minWidth: 220,
                maxWidth: "100%",
                "& .MuiOutlinedInput-root": { borderRadius: "20px" },
                "& .MuiSelect-select": {
                  whiteSpace: "normal",
                  lineHeight: 1.35,
                },
              }
            : filledTextFieldSx
        }
        slotProps={{
          input: {
            startAdornment: (
              <InputAdornment position="start">
                <RepeatIcon />
              </InputAdornment>
            ),
          },
          select: compact ? { renderValue: renderChoice } : undefined,
        }}
        value={preset}
        onChange={(event) => choose(event.target.value as Choice)}
      >
        <MenuItem value="NONE">No se repite</MenuItem>
        <MenuItem value="DAILY">Todos los días</MenuItem>
        <MenuItem value="WEEKLY">Todas las semanas</MenuItem>
        {preset === "CUSTOM" && (
          <MenuItem value="CUSTOM">
            {describeRecurrence(recurrence, date)}
          </MenuItem>
        )}
        <MenuItem value="PERSONALIZE">Personalizar…</MenuItem>
      </TextField>
      {customOpen && (
        <CustomRecurrenceDialog
          value={recurrence}
          date={date}
          onCancel={() => setCustomOpen(false)}
          onSave={(value) => {
            set(value);
            setCustomOpen(false);
          }}
        />
      )}
    </>
  );
};
