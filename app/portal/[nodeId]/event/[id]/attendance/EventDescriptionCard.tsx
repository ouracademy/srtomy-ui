"use client";

import AddIcon from "@mui/icons-material/Add";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import { Button, IconButton, Paper, Stack, Typography } from "@mui/material";
import { useState } from "react";
import { FormContainer, TextFieldElement } from "react-hook-form-mui";
import type { EventResponse } from "@/app/(api)/generated/aPIOvejafiel.schemas";
import { SaveButton } from "@/app/(components)/SaveButton";
import { filledTextFieldSx } from "@/app/(components)/filledField";
import { useEventEdit } from "./useEventEdit";

type EventDescriptionCardProps = Readonly<{
  nodeId: string;
  eventId: string;
  event: EventResponse;
  // Whoever may change the event may change its description.
  canEdit: boolean;
  // The event changed: read it again.
  onChanged: () => void;
}>;

const sectionSx = { p: 2.5, borderRadius: 4 } as const;

const Heading = () => (
  <Typography variant="h6" component="h2" sx={{ fontWeight: 700 }}>
    Descripción
  </Typography>
);

const sameText = (a?: string, b?: string) =>
  (a ?? "").trim() === (b ?? "").trim();

// The text of the description, with its box: what a person who edits changes,
// and what one who cannot only reads.
const DescriptionForm = ({
  nodeId,
  eventId,
  event,
  stop,
  onChanged,
}: Readonly<
  Omit<EventDescriptionCardProps, "canEdit"> & { stop: () => void }
>) => {
  const { form, repeats, submit, confirmation } = useEventEdit({
    nodeId,
    eventId,
    event,
    close: stop,
    saved: () => {
      stop();
      onChanged();
    },
    isForThisPart: (_change, values, initial) =>
      !sameText(values.description, initial.description),
  });

  return (
    <Paper
      component="section"
      variant="outlined"
      aria-label="Descripción"
      sx={sectionSx}
    >
      <FormContainer formContext={form} onSuccess={submit}>
        <Stack spacing={1.5}>
          <Heading />
          <TextFieldElement
            fullWidth
            autoFocus
            name="description"
            multiline
            minRows={3}
            placeholder="Agregar descripción"
            variant="filled"
            hiddenLabel
            sx={filledTextFieldSx}
            slotProps={{ htmlInput: { "aria-label": "Descripción" } }}
          />
          {repeats && (
            <Typography variant="caption" sx={{ color: "text.secondary" }}>
              Se repite: al guardar eliges a cuáles eventos aplica.
            </Typography>
          )}
          <Stack
            direction="row"
            spacing={1}
            sx={{ justifyContent: "flex-end" }}
          >
            <Button onClick={stop}>Cancelar</Button>
            <SaveButton name="Guardar" loading={form.formState.isSubmitting} />
          </Stack>
        </Stack>
      </FormContainer>
      {confirmation}
    </Paper>
  );
};

// What the event is about, under its own title. A person who may change the
// event edits it right there, with a pencil; without a description, it offers
// to add one.
export const EventDescriptionCard = ({
  canEdit,
  ...rest
}: EventDescriptionCardProps) => {
  const [editing, setEditing] = useState(false);
  const description = rest.event.description?.trim();

  if (editing) {
    return <DescriptionForm {...rest} stop={() => setEditing(false)} />;
  }
  if (!description) {
    return canEdit ? (
      <Button
        variant="outlined"
        startIcon={<AddIcon />}
        onClick={() => setEditing(true)}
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
        <Stack
          direction="row"
          sx={{ alignItems: "center", justifyContent: "space-between" }}
        >
          <Heading />
          {canEdit && (
            <IconButton
              aria-label="Editar la descripción"
              size="small"
              onClick={() => setEditing(true)}
            >
              <EditOutlinedIcon fontSize="small" />
            </IconButton>
          )}
        </Stack>
        <Typography sx={{ whiteSpace: "pre-line" }}>{description}</Typography>
      </Stack>
    </Paper>
  );
};
