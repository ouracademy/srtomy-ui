"use client";

import { postEvents } from "@/app/(api)/generated";
import { EventForm } from "@/app/portal/[nodeId]/event/EventForm";
import { eventRange } from "@/app/(components)/eventRange";
import {
  noRecurrence,
  toRecurrenceRequest,
} from "@/app/(components)/recurrence";
import { SnackbarContext } from "@/app/(components)/SnackbarContext";
import { usePermissions } from "@/app/(hooks)/usePermissions";
import { useSoleLocation } from "@/app/portal/useSoleLocation";
import { noRegistration } from "@/app/(components)/registration";
import { DialogCloseButton } from "@/app/(components)/DialogCloseButton";
import { Dialog, Stack, Typography } from "@mui/material";
import React, { useContext, useState } from "react";
import dynamic from "next/dynamic";
import Loading from "@/app/(components)/Loading";
import type { DatesSelection } from "./Calendar";
import { format } from "date-fns";
import { useRouter } from "next/navigation";
import { initialRange } from "./selectionDefaults";
import { ProgramPrompt } from "./ProgramPrompt";
import { SubEventDialog } from "./[id]/attendance/SubEventDialog";
import type { EventResponse } from "@/app/(api)/generated/aPIOvejafiel.schemas";
import type { RouteProps } from "@/app/(components)/routeParams";

// FullCalendar and its plugins are heavy and only this page uses them.
const Calendar = dynamic(() => import("./Calendar"), {
  ssr: false,
  loading: () => <Loading />,
});

export default function EventListPage(props: Readonly<RouteProps<"nodeId">>) {
  const params = React.use(props.params);
  const { nodeId } = params;
  const alert = useContext(SnackbarContext);
  const { can } = usePermissions(nodeId);
  const router = useRouter();

  const [spanSelected, setSpanSelected] = useState<DatesSelection>();
  // The session is added to the program of this event instead of on its own.
  const [programOf, setProgramOf] = useState<{
    event: EventResponse;
    start: Date;
    end: Date;
  }>();
  // Changes after creating an event, so the calendar shows it.
  const [eventsVersion, setEventsVersion] = useState(0);

  // A program may be of the church's event: its own node says what is offered.
  const programNode = useSoleLocation().atSole(nodeId)
    ? programOf?.event.organization?.id
    : undefined;
  const { can: canInProgram } = usePermissions(programNode);

  const close = () => setSpanSelected(undefined);
  // Stable, so the calendar does not render again when the dialog opens.
  const selectDates = React.useCallback(
    (selection: DatesSelection) => setSpanSelected(selection),
    [],
  );

  return (
    <Stack direction="column" spacing={2}>
      <Stack
        direction="row"
        spacing={2}
        sx={{
          alignItems: "center",
        }}
      >
        <Typography variant="h4">Eventos y cursos</Typography>
      </Stack>
      <Calendar
        organizationId={nodeId}
        onSelect={selectDates}
        refreshKey={eventsVersion}
      />
      <Dialog
        open={Boolean(spanSelected)}
        onClose={close}
        sx={{
          ".MuiDialog-paper": { borderRadius: "30px", scrollbarWidth: "none" },
        }}
      >
        <DialogCloseButton onClick={close} />
        {spanSelected && !spanSelected.allDay && (
          <ProgramPrompt
            nodeId={nodeId}
            picked={spanSelected}
            onChoose={(event) => {
              setProgramOf({
                event,
                start: spanSelected.start,
                end: spanSelected.end,
              });
              close();
            }}
          />
        )}
        {spanSelected && (
          <EventForm
            nodeId={nodeId}
            initialValues={{
              name: "",
              ...initialRange(spanSelected),
              address: "",
              description: "",
              recurrence: noRecurrence(),
              type: 0,
              speakers: [],
              registration: noRegistration(),
            }}
            basic
            submit={async (values) => {
              const { start, end } = eventRange(values);
              const data = {
                name: values.name,
                address: values.address,
                organizationId: nodeId,
                startTime: format(start, "yyyy-MM-dd'T'HH:mm:ssXXX"),
                endTime: format(end, "yyyy-MM-dd'T'HH:mm:ssXXX"),
                recurrence: toRecurrenceRequest(values.recurrence, values.date),
                // The series keeps its local hour across summer time.
                timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
                speakerIds: values.speakers.map((x) => x.id),
                description: values.description,
                isACourse: values.type === 1,
              };

              const eventId = await postEvents(data);
              close();
              setEventsVersion((version) => version + 1);
              alert.showMessage("Guardado exitosamente");
              // The new event opens on its own screen, where its place,
              // speakers, registration and program can be added if wanted.
              router.push(`/portal/${nodeId}/event/${eventId}/attendance`);
            }}
            editable={true}
          />
        )}
      </Dialog>
      {programOf && (
        <SubEventDialog
          nodeId={nodeId}
          parent={programOf.event}
          open
          close={() => setProgramOf(undefined)}
          created={() => {
            setProgramOf(undefined);
            setEventsVersion((version) => version + 1);
            alert.showMessage("Se agregó al programa");
          }}
          showRegistration={(programNode ? canInProgram : can)(
            "registrations.configure",
          )}
          initialRange={{ start: programOf.start, end: programOf.end }}
        />
      )}
    </Stack>
  );
}
