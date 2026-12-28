"use client";

import { useAuth0 } from "@auth0/auth0-react";
import { Box } from "@mui/material";
import { endOfDay, format, startOfDay } from "date-fns";
import { es } from "date-fns/locale";
import { useGetEvents } from "@/app/(api)/generated";
import type { EventResponse } from "@/app/(api)/generated/aPIOvejafiel.schemas";
import { PageHeader } from "@/app/(components)/PageHeader";
import { suggestedNames } from "@/app/(components)/userNames";
import { usePermissions } from "@/app/(hooks)/usePermissions";
import { InvitationAlerts } from "./InvitationAlerts";
import { TodayEvents } from "./TodayEvents";

const todayNotice = (events: readonly EventResponse[]) => {
  const [first] = events;
  if (!first) return "";
  if (events.length > 1) return ` Hoy hay ${events.length} actividades.`;
  return first.isACourse ? " Hoy hay curso." : " Hoy hay evento.";
};

const longDate = (date: Date) => {
  const text = format(date, "EEEE d 'de' MMMM", { locale: es });
  return text.charAt(0).toUpperCase() + text.slice(1);
};

// The top of the node's home: the greeting, what happens today and what is
// waiting for someone to act.
export const HomeToday = ({ nodeId }: Readonly<{ nodeId: string }>) => {
  const { user } = useAuth0();
  const { can } = usePermissions(nodeId);
  const canReadEvents = can("events.read");
  const now = new Date();
  const events = useGetEvents(
    { organizationId: nodeId, start: startOfDay(now), end: endOfDay(now) },
    { swr: { enabled: canReadEvents } },
  );

  const { firstName } = suggestedNames(user);
  const greeting = firstName ? `Hola, ${firstName}.` : "Hola.";
  // The API's dates arrive as text, whatever the generated type says.
  const today = [...(events.data ?? [])].sort(
    (a, b) => Number(new Date(a.start ?? 0)) - Number(new Date(b.start ?? 0)),
  );

  return (
    <>
      <PageHeader
        title={greeting + todayNotice(today)}
        subtitle={longDate(now)}
      />
      <Box
        sx={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "flex-start",
          gap: 2.5,
          mb: 4,
          "&:empty": { display: "none" },
        }}
      >
        {canReadEvents && (
          <TodayEvents
            nodeId={nodeId}
            events={today}
            isLoading={events.isLoading}
            failed={!events.data}
            onRetry={() => void events.mutate()}
            canTakeAttendance={can("attendance.write")}
          />
        )}
        {can("invitations.send") && <InvitationAlerts nodeId={nodeId} />}
      </Box>
    </>
  );
};
