"use client";

import { Box, Card, CardContent, Typography } from "@mui/material";
import useSWR from "swr";
import { getOrganizationsByIdGrowthRange } from "@/app/(api)/generated";
import type { OrganizationResponse } from "@/app/(api)/generated/aPIOvejafiel.schemas";

type ChildrenRankingProps = Readonly<{
  childNodes: readonly OrganizationResponse[];
  startDate: string;
  endDate: string;
}>;

// One growth-range call per direct child (not the whole subtree), run in
// parallel, to rank them by how many people they have right now.
export const ChildrenRanking = ({
  childNodes,
  startDate,
  endDate,
}: ChildrenRankingProps) => {
  const childIds = childNodes
    .map((child) => child.id)
    .filter((id): id is string => Boolean(id));

  const { data } = useSWR(
    childIds.length > 0
      ? (["children-growth-range", childIds, startDate, endDate] as const)
      : null,
    ([, ids, start, end]) =>
      Promise.all(
        ids.map((id) =>
          getOrganizationsByIdGrowthRange(id, {
            startDate: start,
            endDate: end,
          }),
        ),
      ),
  );

  if (childIds.length === 0 || !data) return null;

  const rows = childNodes
    .filter((child) => child.id)
    .map((child, index) => ({
      id: child.id,
      name: child.name ?? "",
      total: data[index]?.current?.total ?? 0,
    }))
    .sort((a, b) => b.total - a.total);

  const largest = Math.max(1, ...rows.map((row) => row.total));

  return (
    <Card component="section">
      <CardContent sx={{ p: 3 }}>
        <Typography variant="h6" component="h3" sx={{ mb: 2 }}>
          Por grupo
        </Typography>
        <Box
          component="ul"
          aria-label="Personas por grupo"
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "1fr 1fr" },
            columnGap: 5,
            rowGap: 1.5,
            listStyle: "none",
            m: 0,
            p: 0,
          }}
        >
          {rows.map((row) => (
            <Box component="li" key={row.id} sx={{ minWidth: 0 }}>
              <Box
                sx={{
                  display: "flex",
                  justifyContent: "space-between",
                  gap: 2,
                  mb: 0.75,
                }}
              >
                <Typography variant="body2" sx={{ fontWeight: 500 }}>
                  {row.name}
                </Typography>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                  {row.total}
                </Typography>
              </Box>
              <Box
                aria-hidden="true"
                sx={{ height: 10, borderRadius: 99, bgcolor: "mist" }}
              >
                <Box
                  sx={{
                    height: "100%",
                    borderRadius: 99,
                    bgcolor: "category.0",
                    width: `${(row.total / largest) * 100}%`,
                  }}
                />
              </Box>
            </Box>
          ))}
        </Box>
      </CardContent>
    </Card>
  );
};
