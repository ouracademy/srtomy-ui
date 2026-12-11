"use client";

import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutlined";
import CloseIcon from "@mui/icons-material/Close";
import {
  Box,
  Button,
  IconButton,
  Paper,
  Stack,
  Typography,
} from "@mui/material";
import { useState } from "react";
import type { EventResponse } from "@/app/(api)/generated/aPIOvejafiel.schemas";
import { QuickEventDialog } from "./QuickEventDialog";

type CompleteEventCardProps = Readonly<{
  nodeId: string;
  eventId: string;
  event: EventResponse;
  // Whoever may change the event may add its place and its speakers.
  canEdit: boolean;
  // The event changed: read it again.
  onChanged: () => void;
}>;

type Task = Readonly<{
  key: "place" | "speakers";
  label: string;
  // What it is now: the value once done, what is missing before.
  status: string;
  done: boolean;
  action: string;
}>;

const closedKey = (eventId: string) => `event-checklist-closed:${eventId}`;

// Closing the list is a convenience of this browser, so it is only remembered
// here; without storage (a private window) it shows again.
const wasClosed = (eventId: string) => {
  try {
    return localStorage.getItem(closedKey(eventId)) === "1";
  } catch {
    return false;
  }
};
const remember = (eventId: string) => {
  try {
    localStorage.setItem(closedKey(eventId), "1");
  } catch {
    // Not remembered: it shows again next time.
  }
};

// The place and the speakers are in the event itself. The registration is not
// here: it has its own panel on the screen.
const tasksOf = (event: EventResponse, canEdit: boolean): Task[] => {
  if (!canEdit) return [];
  const address = event.address?.trim();
  const speakers = event.speakers ?? [];
  return [
    {
      key: "place",
      label: "Lugar",
      status: address || "Sin lugar",
      done: Boolean(address),
      action: "Agregar",
    },
    {
      key: "speakers",
      label: "Ponentes",
      status: speakers.length > 0 ? `${speakers.length}` : "Ninguno",
      done: speakers.length > 0,
      action: "Agregar",
    },
  ];
};

// What is left to complete in an event that was created with only its basics:
// the place and the speakers. Each one opens its own small box, and the card
// goes away when nothing is left (or when it is closed).
export const CompleteEventCard = ({
  nodeId,
  eventId,
  event,
  canEdit,
  onChanged,
}: CompleteEventCardProps) => {
  const [closed, setClosed] = useState(() => wasClosed(eventId));
  const [open, setOpen] = useState<Task["key"] | null>(null);
  const tasks = tasksOf(event, canEdit);
  const done = tasks.filter((task) => task.done).length;

  if (closed || tasks.length === 0 || done === tasks.length) return null;

  return (
    <Paper
      component="section"
      variant="outlined"
      aria-label="Completa tu evento"
      sx={{ p: 2.5, borderRadius: 4 }}
    >
      <Stack spacing={1}>
        <Stack
          direction="row"
          sx={{ alignItems: "center", justifyContent: "space-between" }}
        >
          <Typography variant="h6" component="h2" sx={{ fontWeight: 700 }}>
            Completa tu evento
            <Typography
              component="span"
              sx={{ color: "text.secondary", ml: 1 }}
            >
              · {done} de {tasks.length}
            </Typography>
          </Typography>
          <IconButton
            aria-label="Cerrar la lista"
            size="small"
            onClick={() => {
              remember(eventId);
              setClosed(true);
            }}
          >
            <CloseIcon fontSize="small" />
          </IconButton>
        </Stack>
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
                onClick={() => setOpen(task.key)}
              >
                {task.action}
              </Button>
            )}
          </Box>
        ))}
      </Stack>
      {open && (
        <QuickEventDialog
          nodeId={nodeId}
          eventId={eventId}
          event={event}
          field={open}
          close={() => setOpen(null)}
          saved={() => {
            setOpen(null);
            onChanged();
          }}
        />
      )}
    </Paper>
  );
};
