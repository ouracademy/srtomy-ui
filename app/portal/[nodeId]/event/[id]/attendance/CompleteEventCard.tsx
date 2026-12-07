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
import { useGetEventsByIdRegistration } from "@/app/(api)/generated";
import type { EventResponse } from "@/app/(api)/generated/aPIOvejafiel.schemas";
import { QuickEventDialog } from "./QuickEventDialog";
import { RegistrationSetupDialog } from "./RegistrationSetupDialog";
import { useRegistration } from "./useRegistration";

type CompleteEventCardProps = Readonly<{
  nodeId: string;
  eventId: string;
  event: EventResponse;
  // Whoever may change the event may add its place and its speakers.
  canEdit: boolean;
  // The event takes its own sign-ups and the user may set them up.
  canSetUpRegistration: boolean;
  // The event changed: read it again.
  onChanged: () => void;
}>;

type Task = Readonly<{
  key: "place" | "speakers" | "registration";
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

// Only the registration needs another read; the place and the speakers are in
// the event.
const useTasks = (
  event: EventResponse,
  canEdit: boolean,
  canSetUpRegistration: boolean,
  eventId: string,
): Task[] => {
  const { data: setup } = useGetEventsByIdRegistration(eventId, {
    swr: { enabled: canSetUpRegistration, shouldRetryOnError: false },
  });
  const address = event.address?.trim();
  const speakers = event.speakers ?? [];
  const tasks: Task[] = [];
  if (canEdit) {
    tasks.push(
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
    );
  }
  // Not listed until it is known whether it is on.
  if (canSetUpRegistration && setup) {
    tasks.push({
      key: "registration",
      label: "Inscripción",
      status: setup.enabled ? "Activa" : "Apagada",
      done: Boolean(setup.enabled),
      action: "Configurar",
    });
  }
  return tasks;
};

// The registration is set up with the same dialog as in its panel.
const RegistrationTask = ({
  eventId,
  event,
  close,
}: Readonly<{ eventId: string; event: EventResponse; close: () => void }>) => {
  const registration = useRegistration(eventId);
  if (!registration.setup) return null;
  return (
    <RegistrationSetupDialog
      open
      close={close}
      title={event.title ?? ""}
      setup={registration.setup}
      subEvents={(event.children ?? []).map((child) => ({
        id: child.id ?? "",
        title: child.title ?? "",
      }))}
      onSave={registration.save}
    />
  );
};

// What is left to complete in an event that was created with only its basics:
// the place, the speakers and the registration. Each one opens its own small
// box, and the card goes away when nothing is left (or when it is closed).
export const CompleteEventCard = ({
  nodeId,
  eventId,
  event,
  canEdit,
  canSetUpRegistration,
  onChanged,
}: CompleteEventCardProps) => {
  const [closed, setClosed] = useState(() => wasClosed(eventId));
  const [open, setOpen] = useState<Task["key"] | null>(null);
  const tasks = useTasks(event, canEdit, canSetUpRegistration, eventId);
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
      {(open === "place" || open === "speakers") && (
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
      {open === "registration" && (
        <RegistrationTask
          eventId={eventId}
          event={event}
          close={() => setOpen(null)}
        />
      )}
    </Paper>
  );
};
