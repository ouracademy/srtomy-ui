"use client";

import AccessTimeIcon from "@mui/icons-material/AccessTime";
import CheckIcon from "@mui/icons-material/Check";
import EventIcon from "@mui/icons-material/Event";
import { Box, Button, Stack, Typography } from "@mui/material";
import { format, isSameDay } from "date-fns";
import { es } from "date-fns/locale";
import NextLink from "next/link";
import { useGetEventsByIdAttendanceSummary } from "@/app/(api)/generated";
import type { EventResponse } from "@/app/(api)/generated/aPIOvejafiel.schemas";
import { EmptyState } from "@/app/(components)/EmptyState";
import { IconTile, ListCard, ListRow } from "@/app/(components)/ListCard";
import Loading from "@/app/(components)/Loading";
import { BlockError } from "./BlockError";
import { usePermissions } from "@/app/(hooks)/usePermissions";
import { useSoleLocation } from "@/app/portal/useSoleLocation";

const hours = ({ start, end }: EventResponse) => {
  if (!start || !end) return "Hoy";
  if (isSameDay(start, end)) {
    return `Hoy, ${format(start, "HH:mm")} a ${format(end, "HH:mm")}`;
  }
  const moment = (date: Date) => format(date, "d MMM HH:mm", { locale: es });
  return `Del ${moment(start)} al ${moment(end)}`;
};

const place = (event: EventResponse) => {
  const speakers = (event.speakers ?? [])
    .map((speaker) => speaker.fullName ?? speaker.name)
    .filter(Boolean)
    .join(", ");
  return [event.address, speakers && `Con ${speakers}`]
    .filter(Boolean)
    .join(" · ");
};

const AttendanceCount = ({ eventId }: Readonly<{ eventId: string }>) => {
  const { data, isLoading, mutate } =
    useGetEventsByIdAttendanceSummary(eventId);

  if (isLoading) {
    return <Typography variant="body2">Contando asistencia…</Typography>;
  }
  if (!data) {
    return (
      <Stack
        direction="row"
        useFlexGap
        sx={{ alignItems: "center", flexWrap: "wrap", columnGap: 1 }}
      >
        <Typography variant="body2">No se pudo cargar la asistencia</Typography>
        <Button color="inherit" onClick={() => void mutate()}>
          Reintentar
        </Button>
      </Stack>
    );
  }
  const total = data.total ?? 0;
  return (
    <Typography variant="body2">
      {total === 0 && "Aún sin asistencia"}
      {total === 1 && "1 asistió"}
      {total > 1 && `${total} asistieron`}
    </Typography>
  );
};

type TodayEventsProps = Readonly<{
  nodeId: string;
  // Today's events, the earliest first.
  events: readonly EventResponse[];
  isLoading: boolean;
  failed: boolean;
  onRetry: () => void;
  canTakeAttendance: boolean;
}>;

export const TodayEvents = ({
  nodeId,
  events,
  isLoading,
  failed,
  onRetry,
  canTakeAttendance,
}: TodayEventsProps) => {
  // The one going on or next; once all are over, the last.
  const main =
    events.find((event) => event.end && event.end >= new Date()) ??
    events.at(-1);
  const others = events.filter((event) => event !== main);
  // The only location of a church also lists the church's events, whose
  // attendance takes the permission held where the event is.
  const owner = useSoleLocation().atSole(nodeId)
    ? main?.organization?.id
    : undefined;
  const { can } = usePermissions(owner);
  const takes = owner ? can("attendance.write") : canTakeAttendance;
  const href = (event: EventResponse) =>
    `/portal/${nodeId}/event/${event.id}/attendance`;

  return (
    <Box
      component="section"
      aria-label="Hoy"
      sx={{ flex: "1.35 1 420px", minWidth: 0 }}
    >
      {isLoading && <Loading />}
      {!isLoading && failed && (
        <BlockError
          message="No se pudieron cargar los eventos de hoy."
          onRetry={onRetry}
        />
      )}
      {!isLoading && !failed && !main && (
        <EmptyState title="Hoy no hay eventos ni cursos." />
      )}
      {!isLoading && !failed && main && (
        <Stack spacing={2}>
          <Box
            sx={{
              bgcolor: "night.main",
              color: "common.white",
              borderRadius: "20px",
              p: { xs: 3, md: 3.5 },
            }}
          >
            <Stack
              direction="row"
              spacing={1}
              sx={{ alignItems: "center", color: "night.soft" }}
            >
              <AccessTimeIcon fontSize="small" />
              <Typography sx={{ fontWeight: 500 }}>{hours(main)}</Typography>
            </Stack>
            <Typography
              component="h2"
              sx={{
                mt: 1.5,
                fontSize: { xs: 30, md: 36 },
                lineHeight: 1.1,
                fontWeight: 600,
                letterSpacing: "-0.03em",
                overflowWrap: "anywhere",
              }}
            >
              {main.title}
            </Typography>
            {place(main) && (
              <Typography sx={{ color: "night.soft", mt: 1 }}>
                {place(main)}
              </Typography>
            )}
            <Box sx={{ color: "night.soft", mt: 1 }}>
              <AttendanceCount eventId={main.id ?? ""} />
            </Box>
            <Box
              sx={{
                display: "flex",
                flexDirection: { xs: "column", sm: "row" },
                gap: 1.5,
                mt: 3,
              }}
            >
              {takes && (
                <Button
                  component={NextLink}
                  href={href(main)}
                  variant="contained"
                  color="secondary"
                  startIcon={<CheckIcon />}
                >
                  Tomar asistencia
                </Button>
              )}
              <Button
                component={NextLink}
                href={href(main)}
                variant="contained"
                sx={{
                  bgcolor: "night.raised",
                  "&:hover": { bgcolor: "night.line" },
                }}
              >
                Ver evento
              </Button>
            </Box>
          </Box>
          {others.length > 0 && (
            <ListCard label="También hoy">
              {others.map((event) => (
                <ListRow
                  key={event.id}
                  leading={
                    <IconTile>
                      <EventIcon />
                    </IconTile>
                  }
                  primary={event.title}
                  secondary={hours(event)}
                  trailing={
                    <Box sx={{ maxWidth: { xs: 150, sm: "none" } }}>
                      <AttendanceCount eventId={event.id ?? ""} />
                    </Box>
                  }
                  href={href(event)}
                />
              ))}
            </ListCard>
          )}
        </Stack>
      )}
    </Box>
  );
};
