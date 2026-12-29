"use client";

import AddIcon from "@mui/icons-material/Add";
import { Button, Paper, Stack, Typography } from "@mui/material";
import { TextFieldElement } from "react-hook-form-mui";
import type { EventResponse } from "@/app/(api)/generated/aPIOvejafiel.schemas";
import { filledTextFieldSx } from "@/app/(components)/filledField";
import type { EditorField } from "./EventEditor";

type EventDescriptionCardProps = Readonly<{
  event: EventResponse;
  // Whoever may change the event may add its description.
  canEdit: boolean;
  // The screen is being edited: the text is a field of its form.
  editing: boolean;
  // Asks the screen to start editing with the focus on the description.
  onEdit: (field: EditorField) => void;
}>;

const sectionSx = { p: 2.5, borderRadius: 4 } as const;

const Heading = () => (
  <Typography variant="h6" component="h2" sx={{ fontWeight: 700 }}>
    Descripción
  </Typography>
);

// What the event is about, under its own title. While the screen is edited the
// text is a field of its form; otherwise it is only read, and without one it
// offers to add one, which starts the edit.
export const EventDescriptionCard = ({
  event,
  canEdit,
  editing,
  onEdit,
}: EventDescriptionCardProps) => {
  const description = event.description?.trim();

  if (editing) {
    return (
      <Paper
        component="section"
        variant="outlined"
        aria-label="Descripción"
        sx={sectionSx}
      >
        <Stack spacing={1.5}>
          <Heading />
          <TextFieldElement
            fullWidth
            name="description"
            multiline
            minRows={3}
            placeholder="Agregar descripción"
            variant="filled"
            hiddenLabel
            sx={filledTextFieldSx}
            slotProps={{ htmlInput: { "aria-label": "Descripción" } }}
          />
        </Stack>
      </Paper>
    );
  }
  if (!description) {
    return canEdit ? (
      <Button
        variant="outlined"
        startIcon={<AddIcon />}
        onClick={() => onEdit("description")}
        sx={{
          justifyContent: "flex-start",
          borderStyle: "dashed",
          borderRadius: 4,
          p: 2,
        }}
      >
        Agregar descripción
      </Button>
    ) : null;
  }
  return (
    <Paper
      component="section"
      variant="outlined"
      aria-label="Descripción"
      sx={sectionSx}
    >
      <Stack spacing={1}>
        <Heading />
        <Typography sx={{ whiteSpace: "pre-line" }}>{description}</Typography>
      </Stack>
    </Paper>
  );
};
