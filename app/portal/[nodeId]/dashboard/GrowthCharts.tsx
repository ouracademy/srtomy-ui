"use client";

import { Box, Card, CardContent, Typography } from "@mui/material";
import { useTheme } from "@mui/material/styles";
import { BarChart } from "@mui/x-charts/BarChart";
import { LineChart } from "@mui/x-charts/LineChart";
import type { ReactNode } from "react";
import type {
  AttendanceBucketResponse,
  BucketResponse,
  Counts,
} from "@/app/(api)/generated/aPIOvejafiel.schemas";
import { bucketLongLabel, compositionSegments } from "./growth";

const ChartCard = ({
  title,
  children,
}: Readonly<{ title: string; children: ReactNode }>) => (
  <Card sx={{ minWidth: 0 }}>
    <CardContent sx={{ p: { xs: 2, md: 3 } }}>
      <Typography variant="h6" component="h3" gutterBottom>
        {title}
      </Typography>
      {children}
    </CardContent>
  </Card>
);

const noDataText = { noData: "Sin datos" };

// Where the two lines start and end, said in words.
const growthSummary = (buckets: readonly BucketResponse[]) => {
  const first = buckets[0];
  const last = buckets.at(-1);
  if (!first || !last || first === last) return null;
  return `De ${first.peopleAtEnd ?? 0} a ${last.peopleAtEnd ?? 0} personas, y de ${first.membersAtEnd ?? 0} a ${last.membersAtEnd ?? 0} miembros.`;
};

const Composition = ({ current }: Readonly<{ current: Counts }>) => {
  const { category } = useTheme().palette;
  const { visitorsOnly, inProgress, members } = compositionSegments(current);
  const segments = [
    { label: "Visitantes", value: visitorsOnly, color: category[5] },
    { label: "En proceso", value: inProgress, color: category[1] },
    { label: "Miembros", value: members, color: category[0] },
  ];
  const total = visitorsOnly + inProgress + members;
  const share = (value: number) =>
    total ? (value / total).toLocaleString("es", percent) : "";

  return (
    <>
      <Box
        aria-hidden="true"
        sx={{
          display: "flex",
          gap: "2px",
          height: 36,
          borderRadius: "10px",
          overflow: "hidden",
          bgcolor: "mist",
          my: 2,
        }}
      >
        {segments.map(
          (segment) =>
            segment.value > 0 && (
              <Box
                key={segment.label}
                sx={{ flexGrow: segment.value, bgcolor: segment.color }}
              />
            ),
        )}
      </Box>
      <Box
        component="ul"
        aria-label="Composición actual"
        sx={{ listStyle: "none", m: 0, p: 0 }}
      >
        {segments.map((segment) => (
          <Box
            component="li"
            key={segment.label}
            sx={{ display: "flex", alignItems: "center", gap: 1.5, py: 0.5 }}
          >
            <Box
              aria-hidden="true"
              sx={{
                width: 10,
                height: 10,
                borderRadius: "3px",
                bgcolor: segment.color,
              }}
            />
            <Typography sx={{ flex: 1 }}>{segment.label}</Typography>
            <Typography sx={{ fontWeight: 600 }}>{segment.value}</Typography>
            <Typography
              variant="body2"
              sx={{ width: 64, textAlign: "right", color: "text.secondary" }}
            >
              {share(segment.value)}
            </Typography>
          </Box>
        ))}
      </Box>
    </>
  );
};

const percent = { style: "percent", maximumFractionDigits: 1 } as const;

type GrowthChartsProps = Readonly<{
  current: Counts;
  buckets: readonly BucketResponse[];
  // Null when the user cannot read events: the chart is not shown.
  attendanceBuckets: readonly AttendanceBucketResponse[] | null;
}>;

export const GrowthCharts = ({
  current,
  buckets,
  attendanceBuckets,
}: GrowthChartsProps) => {
  const { category } = useTheme().palette;
  const labels = buckets.map((bucket) => bucketLongLabel(bucket.label));
  const summary = growthSummary(buckets);
  const xAxis = [{ data: labels, scaleType: "band" as const }];
  const bar = { barLabel: "value", barLabelPlacement: "outside" } as const;

  return (
    <Box
      sx={{
        display: "grid",
        gap: 2.5,
        gridTemplateColumns: {
          xs: "minmax(0, 1fr)",
          md: "repeat(2, minmax(0, 1fr))",
        },
      }}
    >
      <ChartCard title="Crecimiento">
        <LineChart
          localeText={noDataText}
          height={240}
          xAxis={xAxis}
          series={[
            {
              data: buckets.map((b) => b.peopleAtEnd ?? 0),
              label: "Personas",
              color: category[0],
            },
            {
              data: buckets.map((b) => b.membersAtEnd ?? 0),
              label: "Miembros",
              color: category[1],
            },
          ]}
        />
        {summary && <Typography variant="body2">{summary}</Typography>}
      </ChartCard>
      <ChartCard title="Altas y bajas">
        <BarChart
          localeText={noDataText}
          height={240}
          borderRadius={5}
          xAxis={xAxis}
          series={[
            {
              ...bar,
              data: buckets.map((b) => b.joined ?? 0),
              label: "Nuevos",
              color: category[0],
            },
            {
              ...bar,
              data: buckets.map((b) => b.left ?? 0),
              label: "Salieron",
              color: category[3],
            },
          ]}
        />
      </ChartCard>
      <ChartCard title="Composición actual">
        <Composition current={current} />
      </ChartCard>
      {attendanceBuckets && (
        <ChartCard title="Eventos y asistencia">
          <Typography variant="body2" sx={{ color: "text.secondary" }}>
            Un megaevento y cada uno de sus sub-eventos cuentan como un evento,
            con su propia asistencia. Quien entra con ticket se cuenta una sola
            vez.
          </Typography>
          <BarChart
            localeText={noDataText}
            height={240}
            borderRadius={5}
            xAxis={xAxis}
            series={[
              {
                ...bar,
                data: attendanceBuckets.map((b) => b.eventsCount ?? 0),
                label: "Eventos",
                color: category[4],
              },
              {
                ...bar,
                data: attendanceBuckets.map((b) => b.attendanceMarks ?? 0),
                label: "Asistencia",
                color: category[2],
              },
            ]}
          />
        </ChartCard>
      )}
    </Box>
  );
};
