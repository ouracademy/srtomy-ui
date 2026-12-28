"use client";

import AddIcon from "@mui/icons-material/Add";
import ArrowDownwardIcon from "@mui/icons-material/ArrowDownward";
import ArrowUpwardIcon from "@mui/icons-material/ArrowUpward";
import { Box, Button, Stack, Typography } from "@mui/material";
import NextLink from "next/link";
import React from "react";
import {
  useGetOrganizationsByIdAttendanceStats,
  useGetOrganizationsByIdChilds,
  useGetOrganizationsByIdGrowthRange,
} from "@/app/(api)/generated";
import { EmptyState } from "@/app/(components)/EmptyState";
import Loading from "@/app/(components)/Loading";
import { ResourceError } from "@/app/(components)/ResourceError";
import { StatStrip } from "@/app/(components)/StatStrip";
import { usePermissions } from "@/app/(hooks)/usePermissions";
import { ChildrenRanking } from "./ChildrenRanking";
import { DateRangeSelector } from "./DateRangeSelector";
import {
  selectionForPreset,
  toApiDate,
  type DateRangeSelection,
} from "@/app/(components)/dateRange";
import { percentDelta, sumBuckets } from "./growth";
import { GrowthCharts } from "./GrowthCharts";
import { GrowthTable } from "./GrowthTable";

type PeriodFigure = Readonly<{
  label: string;
  value: number;
  delta: number | null;
}>;

const DeltaNote = ({ delta }: Readonly<{ delta: number | null }>) => {
  if (delta === null) {
    return (
      <Box component="span" sx={{ color: "text.secondary" }}>
        Nuevo en este período
      </Box>
    );
  }
  const Arrow = delta > 0 ? ArrowUpwardIcon : ArrowDownwardIcon;
  return (
    <Box
      component="span"
      sx={{
        display: "flex",
        alignItems: "center",
        gap: 0.5,
        fontWeight: 500,
        color: delta > 0 ? "success.main" : "error.main",
      }}
    >
      <Arrow fontSize="inherit" />
      <span>{Math.abs(Math.round(delta))}% vs. período anterior</span>
    </Box>
  );
};

export const GrowthDashboard = ({ nodeId }: { nodeId: string }) => {
  const [selection, setSelection] = React.useState<DateRangeSelection>(() =>
    selectionForPreset("last-week", new Date()),
  );

  const { can } = usePermissions(nodeId);

  const range = {
    startDate: toApiDate(selection.start),
    endDate: toApiDate(selection.end),
  };
  const previousRange = {
    startDate: toApiDate(selection.previousStart),
    endDate: toApiDate(selection.previousEnd),
  };

  const { data, error, isLoading } = useGetOrganizationsByIdGrowthRange(
    nodeId,
    range,
  );
  const { data: previousData } = useGetOrganizationsByIdGrowthRange(
    nodeId,
    previousRange,
  );

  const canReadEvents = can("events.read");
  const { data: attendance } = useGetOrganizationsByIdAttendanceStats(
    nodeId,
    range,
    { swr: { enabled: canReadEvents } },
  );
  const { data: previousAttendance } = useGetOrganizationsByIdAttendanceStats(
    nodeId,
    previousRange,
    { swr: { enabled: canReadEvents } },
  );

  const { data: childNodes } = useGetOrganizationsByIdChilds(nodeId);

  if (isLoading) return <Loading />;
  if (!data) return <ResourceError error={error} />;

  const current = data.current ?? {};
  const buckets = data.buckets ?? [];
  const previousBuckets = previousData?.buckets ?? [];
  const attendanceBuckets = attendance?.buckets ?? [];
  const previousAttendanceBuckets = previousAttendance?.buckets ?? [];

  const joined = sumBuckets(buckets, (bucket) => bucket.joined);
  const previousJoined = sumBuckets(previousBuckets, (bucket) => bucket.joined);
  const eventsCount = sumBuckets(
    attendanceBuckets,
    (bucket) => bucket.eventsCount,
  );
  const previousEventsCount = sumBuckets(
    previousAttendanceBuckets,
    (bucket) => bucket.eventsCount,
  );
  const attendanceMarks = sumBuckets(
    attendanceBuckets,
    (bucket) => bucket.attendanceMarks,
  );
  const previousAttendanceMarks = sumBuckets(
    previousAttendanceBuckets,
    (bucket) => bucket.attendanceMarks,
  );
  const averagePerEvent = eventsCount > 0 ? attendanceMarks / eventsCount : 0;
  const previousAveragePerEvent =
    previousEventsCount > 0 ? previousAttendanceMarks / previousEventsCount : 0;

  const snapshot = [
    { label: "Total de personas", value: current.total ?? 0 },
    { label: "Visitantes", value: current.visitors ?? 0 },
    { label: "Asistentes", value: current.attendees ?? 0 },
    { label: "Miembros", value: current.members ?? 0 },
  ];

  const periodFigures: PeriodFigure[] = [
    {
      label: "Nuevas personas",
      value: joined,
      delta: percentDelta(joined, previousJoined),
    },
    ...(canReadEvents
      ? [
          {
            label: "Eventos realizados",
            value: eventsCount,
            delta: percentDelta(eventsCount, previousEventsCount),
          },
          {
            label: "Asistencia total",
            value: attendanceMarks,
            delta: percentDelta(attendanceMarks, previousAttendanceMarks),
          },
          {
            label: "Asistencia promedio por evento",
            value: Math.round(averagePerEvent * 10) / 10,
            delta: percentDelta(averagePerEvent, previousAveragePerEvent),
          },
        ]
      : []),
  ];

  const directChildren = childNodes ?? [];

  const isEmpty = !current.total && buckets.every((bucket) => !bucket.joined);

  const periodHeading = (
    <Box
      sx={{
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 2,
      }}
    >
      <Typography variant="h6" component="h2" sx={{ fontSize: 22 }}>
        Cómo va creciendo
      </Typography>
      <DateRangeSelector value={selection} onChange={setSelection} />
    </Box>
  );

  if (isEmpty) {
    return (
      <Stack spacing={2}>
        {periodHeading}
        <EmptyState
          title="Todavía no hay personas."
          description="Cuando agregues a la primera, aquí verás cómo crece."
          action={
            <Button
              variant="contained"
              component={NextLink}
              href={`/portal/${nodeId}/person/create`}
              startIcon={<AddIcon />}
            >
              Agregar persona
            </Button>
          }
        />
      </Stack>
    );
  }

  return (
    <Stack spacing={4}>
      <Stack component="section" spacing={1.5}>
        <Box>
          <Typography variant="h6" component="h2" sx={{ fontSize: 22 }}>
            Tu gente ahora
          </Typography>
          <Typography variant="body2" sx={{ color: "text.secondary" }}>
            Cada persona cuenta una sola vez, con el estado más alto que tenga
            en este lugar o en cualquier grupo que dependa de él.
          </Typography>
        </Box>
        <StatStrip label="Personas ahora" stats={snapshot} />
      </Stack>

      <Stack component="section" spacing={2.5}>
        {periodHeading}
        <StatStrip
          label="Cifras del período"
          stats={periodFigures.map(({ label, value, delta }) => ({
            label,
            value,
            note: delta === 0 ? undefined : <DeltaNote delta={delta} />,
          }))}
        />
        <GrowthCharts
          current={current}
          buckets={buckets}
          attendanceBuckets={canReadEvents ? attendanceBuckets : null}
        />
        {directChildren.length > 0 && (
          <ChildrenRanking
            childNodes={directChildren}
            startDate={range.startDate}
            endDate={range.endDate}
          />
        )}
        <GrowthTable buckets={buckets} />
      </Stack>
    </Stack>
  );
};
