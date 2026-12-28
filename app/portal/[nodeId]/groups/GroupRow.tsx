"use client";

import React from "react";
import DeleteOutlined from "@mui/icons-material/DeleteOutlined";
import MoreVert from "@mui/icons-material/MoreVert";
import OpenInNew from "@mui/icons-material/OpenInNew";
import ScheduleOutlined from "@mui/icons-material/ScheduleOutlined";
import {
  Box,
  ButtonBase,
  IconButton,
  ListItemIcon,
  Menu,
  MenuItem,
  Typography,
} from "@mui/material";
import Link from "next/link";
import type { OrganizationResponse } from "@/app/(api)/generated/aPIOvejafiel.schemas";
import { IconTile } from "@/app/(components)/ListCard";
import { PlaceIcon } from "@/app/(components)/placeIcon";
import { StatusTag } from "@/app/(components)/StatusTag";
import { nodeTypeLabels } from "@/app/(components)/organizationTree";

export type GroupToDelete = { id: string; name: string };

type GroupRowProps = Readonly<{
  group: OrganizationResponse;
  // How many people it has, once known.
  people?: number;
  // Without the permission the menu only offers to open it.
  canDelete: boolean;
  onDelete: (group: GroupToDelete) => void;
}>;

// One child of the node as a card: icon, type, name, schedule (address for a
// sede) and people. The whole card opens it; its menu has the other actions.
export const GroupRow = ({
  group,
  people,
  canDelete,
  onDelete,
}: GroupRowProps) => {
  const [anchor, setAnchor] = React.useState<HTMLElement | null>(null);
  const name = group.name?.trim() || "Sin nombre";
  const href = `/portal/${group.id}/location`;
  const isLocation = group.type === "LOCATION";
  const detail = (isLocation ? group.address : group.schedule)?.trim();
  const missing = isLocation ? "Sin dirección registrada" : "Sin horario";
  const close = () => setAnchor(null);

  return (
    <Box component="li" sx={{ position: "relative", minWidth: 0 }}>
      <ButtonBase
        component={Link}
        href={href}
        sx={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "stretch",
          justifyContent: "flex-start",
          textAlign: "left",
          gap: 2.75,
          p: 3,
          border: 1,
          borderColor: "divider",
          borderRadius: "16px",
          "&:hover": { bgcolor: "mist" },
        }}
      >
        <Box
          component="span"
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            // Room for the menu button, which sits outside the link.
            pr: 5,
          }}
        >
          <IconTile>
            <PlaceIcon name={group.name} type={group.type} />
          </IconTile>
          {group.type && (
            <StatusTag>{nodeTypeLabels[group.type] ?? group.type}</StatusTag>
          )}
        </Box>
        <Box component="span" sx={{ minWidth: 0 }}>
          <Typography
            component="span"
            sx={{
              display: "block",
              fontWeight: 600,
              fontSize: 18,
              overflowWrap: "anywhere",
            }}
          >
            {name}
          </Typography>
          <Typography
            component="span"
            variant="body2"
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 0.75,
              mt: 0.5,
              color: "text.secondary",
              overflowWrap: "anywhere",
            }}
          >
            {!isLocation && (
              <ScheduleOutlined sx={{ fontSize: 16 }} aria-hidden />
            )}
            {detail || missing}
          </Typography>
        </Box>
        {people !== undefined && (
          <Typography component="span" variant="body2">
            <strong>{people}</strong> {people === 1 ? "persona" : "personas"}
          </Typography>
        )}
      </ButtonBase>
      <IconButton
        aria-label={`Acciones para ${name}`}
        aria-haspopup="menu"
        aria-expanded={anchor ? true : undefined}
        onClick={(event) => setAnchor(event.currentTarget)}
        sx={{
          position: "absolute",
          top: 22,
          right: 12,
          color: "text.secondary",
        }}
      >
        <MoreVert />
      </IconButton>
      <Menu anchorEl={anchor} open={Boolean(anchor)} onClose={close}>
        <MenuItem component={Link} href={href} onClick={close}>
          <ListItemIcon>
            <OpenInNew fontSize="small" />
          </ListItemIcon>
          Abrir
        </MenuItem>
        {canDelete && (
          <MenuItem
            onClick={() => {
              close();
              onDelete({ id: String(group.id), name });
            }}
            sx={{ color: "error.main" }}
          >
            <ListItemIcon sx={{ color: "inherit" }}>
              <DeleteOutlined fontSize="small" />
            </ListItemIcon>
            Eliminar
          </MenuItem>
        )}
      </Menu>
    </Box>
  );
};
