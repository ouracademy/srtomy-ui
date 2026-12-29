"use client";

import { usePermissions } from "@/app/(hooks)/usePermissions";
import type { EventResponse } from "@/app/(api)/generated/aPIOvejafiel.schemas";
import { Grid, Stack } from "@mui/material";
import { CompleteEventCard } from "./CompleteEventCard";
import { ContainerNotice } from "./ContainerNotice";
import { EventDescriptionCard } from "./EventDescriptionCard";
import { EventEntryCard } from "./EventEntryCard";
import type { EditorField } from "./EventEditor";
import { InheritedRegistrationsPanel } from "./InheritedRegistrationsPanel";
import { NoticesPanel } from "./NoticesPanel";
import { ProgramSection } from "./ProgramSection";
import { RegistrationList } from "./RegistrationList";
import { RegistrationSummary } from "./RegistrationSummary";
import { SpeakersCard } from "./SpeakersCard";

type Can = ReturnType<typeof usePermissions>["can"];

type DetailTabProps = Readonly<{
  nodeId: string;
  eventId: string;
  event: EventResponse;
  can: Can;
  // The event changed (a session was added or moved): read it again.
  onChanged: () => void;
  // The screen is being edited: its parts are fields of one form.
  editing: boolean;
  // Asks the screen to start editing with the focus on a field.
  onEdit: (field: EditorField) => void;
}>;

// What the event is: its program, how people sign up for it and what is said
// about it. The side column has the notices and the speakers.
export const DetailTab = ({
  nodeId,
  eventId,
  event,
  can,
  onChanged,
  editing,
  onEdit,
}: DetailTabProps) => {
  const isRecurrent = Boolean(event.recurrence);
  // A sub-event that inherits its registration or has none does not set one up.
  const hasOwnRegistration =
    !event.parentEventId || event.registrationMode === "OWN";
  // A sub-event entered with the sign-up of its mega event: its organizers see
  // who is expected there.
  const inheritsRegistration =
    Boolean(event.parentEventId) && event.registrationMode === "INHERIT";
  const speakers = event.speakers ?? [];
  const subEvents = (event.children ?? []).map((child) => ({
    id: child.id ?? "",
    title: child.title ?? "",
  }));
  const registrationCan = {
    configure: can("registrations.configure"),
    close: can("registrations.close"),
    remove: can("registrations.remove"),
    checkIn: can("attendance.write"),
  };

  return (
    <Grid
      container
      spacing={3}
      sx={{
        alignItems: "flex-start",
      }}
    >
      <Grid size={{ xs: 12, md: 8 }}>
        <Stack spacing={3}>
          {can("events.write") && (
            <CompleteEventCard
              event={event}
              canEdit
              editing={editing}
              onEdit={onEdit}
            />
          )}
          <EventDescriptionCard
            event={event}
            canEdit={can("events.write")}
            editing={editing}
            onEdit={onEdit}
          />
          {editing && event.parentEventId && (
            <EventEntryCard parentTitle={event.parentTitle} />
          )}
          {event.parentEventId
            ? // While editing, the entry card says how the sub-event is entered.
              !editing && <ContainerNotice nodeId={nodeId} event={event} />
            : !isRecurrent && (
                <ProgramSection
                  nodeId={nodeId}
                  event={event}
                  canAdd={can("events.write")}
                  canConfigureRegistration={can("registrations.configure")}
                  onChanged={onChanged}
                />
              )}
          {can("registrations.read") && hasOwnRegistration && (
            <RegistrationList
              eventId={eventId}
              subEvents={subEvents}
              can={registrationCan}
            />
          )}
          {can("registrations.read") && inheritsRegistration && (
            <InheritedRegistrationsPanel
              eventId={eventId}
              canCheckIn={can("attendance.write")}
            />
          )}
        </Stack>
      </Grid>
      <Grid size={{ xs: 12, md: 4 }}>
        <Stack spacing={3}>
          <SpeakersCard nodeId={nodeId} speakers={speakers} editing={editing} />
          <NoticesPanel eventId={eventId} canPost={can("events.write")} />
          {can("registrations.read") && hasOwnRegistration && (
            <RegistrationSummary
              eventId={eventId}
              title={event.title ?? ""}
              subEvents={subEvents}
              can={registrationCan}
            />
          )}
        </Stack>
      </Grid>
    </Grid>
  );
};
