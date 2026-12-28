"use client";

import { Box, Typography } from "@mui/material";
import type { MyNodeResponse } from "@/app/(api)/generated/aPIOvejafiel.schemas";
import { EmptyState } from "@/app/(components)/EmptyState";
import { IconTile, ListCard, ListRow } from "@/app/(components)/ListCard";
import { nodeTypeLabels } from "@/app/(components)/organizationTree";
import { PlaceIcon } from "@/app/(components)/placeIcon";
import { StatusTag } from "@/app/(components)/StatusTag";

// The locations, groups and ministries where the user's own person is a member
// or holds a position, with the positions held there.
export const MyNodes = ({ nodes }: Readonly<{ nodes: MyNodeResponse[] }>) => (
  <Box component="section" sx={{ minWidth: 0 }}>
    <Typography variant="h6" component="h2" sx={{ mb: 1.5 }}>
      Mis grupos y ministerios
    </Typography>
    {nodes.length === 0 ? (
      <EmptyState title="Todavía no figuras en ningún grupo ni ministerio." />
    ) : (
      <ListCard label="Mis grupos y ministerios">
        {nodes.map((node) => (
          <ListRow
            key={node.id}
            href={`/portal/${node.id}`}
            leading={
              <IconTile>
                <PlaceIcon name={node.name} type={node.type} />
              </IconTile>
            }
            primary={node.name}
            secondary={[nodeTypeLabels[node.type ?? ""], node.churchName]
              .filter(Boolean)
              .join(" · ")}
            trailing={
              node.positions?.length ? (
                <Box
                  sx={{
                    display: "flex",
                    flexWrap: "wrap",
                    justifyContent: "flex-end",
                    gap: 0.5,
                    maxWidth: { xs: 120, sm: 180 },
                  }}
                >
                  {node.positions.map((position) => (
                    <StatusTag key={position}>{position}</StatusTag>
                  ))}
                </Box>
              ) : undefined
            }
          />
        ))}
      </ListCard>
    )}
  </Box>
);
