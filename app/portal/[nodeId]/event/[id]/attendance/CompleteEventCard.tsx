"use client";

import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutlined";
import { Box, Button, Paper, Stack, Typography } from "@mui/material";
import type { EventResponse } from "@/app/(api)/generated/aPIOvejafiel.schemas";
import type { EditorField } from "./EventEditor";

type CompleteEventCardProps = Readonly<{
  event: EventResponse;
  // Whoever may change the event may add its place and its speakers.
  canEdit: boolean;
  // The screen is already being edited, so there is nothing to offer.
  editing: boolean;
  // Asks the screen to start editing with the focus on that field.
  onEdit: (field: EditorField) => void;
}>;

type Task = Readonly<{
  key: "place" | "speakers";
  // The field of the form that the task is about.
  field: EditorField;
  label: string;
  // What it is now: the value once done, what is missing before.
  status: string;
  done: boolean;
  action: string;
}>;

// The place and the speakers are in the event itself. The registration is not
// here: it has its own panel on the screen.
const tasksOf = (event: EventResponse, canEdit: boolean): Task[] => {
  if (!canEdit) return [];
  const address = event.address?.trim();
  const speakers = event.speakers ?? [];
  return [
    {
      key: "place",
      field: "address",
      label: "Lugar",
      status: address || "Sin lugar",
      done: Boolean(address),
      action: "Agregar",
    },
    {
      key: "speakers",
      field: "speakers",
      label: "Ponentes",
      status: speakers.length > 0 ? `${speakers.length}` : "Ninguno",
      done: speakers.length > 0,
      action: "Agregar",
    },
  ];
};

// What is left to complete in an event that was created with only its basics:
// the place and the speakers. Each one starts editing the screen with the focus
// on that field, so the same «Guardar» saves it. The card goes away once
// everything is done, and while the screen is edited.
export const CompleteEventCard = ({
  event,
  canEdit,
  editing,
  onEdit,
}: CompleteEventCardProps) => {
  const tasks = tasksOf(event, canEdit);
  const done = tasks.filter((task) => task.done).length;

  if (editing || done === tasks.length) return null;

  return (
    <Paper
      component="section"
      variant="outlined"
      aria-label="Completa tu evento"
      sx={{ p: 2.5, borderRadius: 4 }}
    >
      <Stack spacing={1}>
        <Typography variant="h6" component="h2" sx={{ fontWeight: 700 }}>
          Completa tu evento
          <Typography component="span" sx={{ color: "text.secondary", ml: 1 }}>
            · {done} de {tasks.length}
          </Typography>
        </Typography>
        {tasks.map((task) => (
          <Box
            key={task.key}
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 2,
              minHeight: 44,
              borderTop: 1,
              borderColor: "divider",
            }}
          >
            <Typography sx={{ minWidth: 0 }}>
              {task.label}
              <Typography
                component="span"
                variant="body2"
                sx={{ color: "text.secondary" }}
              >
                {" · "}
                {task.status}
              </Typography>
            </Typography>
            {task.done ? (
              <CheckCircleOutlineIcon
                titleAccess="Listo"
                color="success"
                fontSize="small"
              />
            ) : (
              <Button
                size="small"
                variant="contained"
                aria-label={`${task.action} ${task.label.toLowerCase()}`}
                onClick={() => onEdit(task.field)}
              >
                {task.action}
              </Button>
            )}
          </Box>
        ))}
      </Stack>
    </Paper>
  );
};
