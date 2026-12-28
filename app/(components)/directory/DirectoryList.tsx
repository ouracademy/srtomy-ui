"use client";

import ExpandLessIcon from "@mui/icons-material/ExpandLess";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import PersonOutlined from "@mui/icons-material/PersonOutlined";
import ScheduleOutlined from "@mui/icons-material/ScheduleOutlined";
import { Box, Collapse, IconButton, Typography } from "@mui/material";
import React from "react";
import { IconTile, ListCard } from "@/app/(components)/ListCard";
import { PlaceIcon } from "@/app/(components)/placeIcon";
import { StatusTag } from "@/app/(components)/StatusTag";
import { memberVisibilityLabels } from "@/app/(components)/visibility";
import { nodeTypeLabels } from "@/app/(components)/organizationTree";
import type { DirectoryTreeNode } from "./directoryTree";

type DirectoryListProps = Readonly<{
  // The tree in reading order (see flattenTree).
  nodes: DirectoryTreeNode[];
  // The people of an opened node; it may be hidden for the user.
  renderPeople: (node: DirectoryTreeNode) => React.ReactNode;
}>;

// Read by screen readers only.
const visuallyHidden = {
  position: "absolute",
  width: "1px",
  height: "1px",
  overflow: "hidden",
  clipPath: "inset(50%)",
  whiteSpace: "nowrap",
} as const;

// Deeper nodes stop moving right, so a phone keeps room for their text.
const MAX_INDENT = 4;

// The directory of a church: every node with its description, schedule and
// team, indented by depth. Opening one shows its people.
export const DirectoryList = ({ nodes, renderPeople }: DirectoryListProps) => {
  const [open, setOpen] = React.useState<string | null>(null);

  return (
    <ListCard label="Directorio de la iglesia">
      {nodes.map((node) => {
        const expanded = open === node.id;
        const indent = Math.min(node.depth, MAX_INDENT);
        const team = node.team ?? [];
        return (
          <Box
            component="li"
            key={node.id}
            sx={{
              display: "flex",
              alignItems: "flex-start",
              gap: 1.75,
              py: 2,
              pr: { xs: 1, sm: 1.5 },
              pl: { xs: 2 + indent * 2, sm: 2.5 + indent * 3.5 },
            }}
          >
            <IconTile>
              <PlaceIcon name={node.name} type={node.type} />
            </IconTile>
            <Box sx={{ flex: 1, minWidth: 0, overflowWrap: "anywhere" }}>
              <Box
                sx={{
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  columnGap: 1,
                }}
              >
                <Typography component="h2" sx={{ fontWeight: 600 }}>
                  {node.name}
                </Typography>
                <StatusTag>
                  {nodeTypeLabels[node.type ?? ""] ?? node.type}
                </StatusTag>
              </Box>
              {node.description && (
                <Typography variant="body2" sx={{ color: "text.secondary" }}>
                  {node.description}
                </Typography>
              )}
              <Box
                sx={{
                  display: "flex",
                  flexWrap: "wrap",
                  columnGap: 2,
                  mt: 0.5,
                }}
              >
                {node.schedule && (
                  <Detail icon={<ScheduleOutlined />} label="Horario">
                    {node.schedule}
                  </Detail>
                )}
                <Detail
                  icon={<PersonOutlined />}
                  label={team.length > 0 ? "Equipo" : undefined}
                >
                  {team.length > 0 ? team.join(", ") : "Sin equipo todavía"}
                </Detail>
              </Box>
              <Collapse in={expanded} unmountOnExit>
                <Box sx={{ pt: 1.5 }}>
                  {node.memberVisibility && (
                    <Typography
                      variant="caption"
                      component="p"
                      sx={{ color: "text.secondary", mb: 1 }}
                    >
                      Lista visible para:{" "}
                      {memberVisibilityLabels[
                        node.memberVisibility
                      ].label.toLowerCase()}
                    </Typography>
                  )}
                  {renderPeople(node)}
                </Box>
              </Collapse>
            </Box>
            <IconButton
              aria-label={`${expanded ? "Ocultar" : "Ver"} personas de ${node.name}`}
              aria-expanded={expanded}
              onClick={() => setOpen(expanded ? null : node.id)}
            >
              {expanded ? <ExpandLessIcon /> : <ExpandMoreIcon />}
            </IconButton>
          </Box>
        );
      })}
    </ListCard>
  );
};

// A figure of the node after its icon; the label is for screen readers.
const Detail = ({
  icon,
  label,
  children,
}: Readonly<{
  icon: React.ReactNode;
  label?: string;
  children: React.ReactNode;
}>) => (
  <Box
    sx={{
      display: "flex",
      alignItems: "center",
      gap: 0.75,
      color: "text.secondary",
      "& svg": { fontSize: 16 },
    }}
  >
    {icon}
    <Typography variant="body2">
      {label && (
        <Box component="span" sx={visuallyHidden}>
          {label}:{" "}
        </Box>
      )}
      {children}
    </Typography>
  </Box>
);
