"use client";

import React from "react";
import DeleteOutlined from "@mui/icons-material/DeleteOutlined";
import MoreVert from "@mui/icons-material/MoreVert";
import VisibilityOutlined from "@mui/icons-material/VisibilityOutlined";
import { Box, IconButton, ListItemIcon, Menu, MenuItem } from "@mui/material";
import Link from "next/link";
import type { PersonResponse } from "@/app/(api)/generated/aPIOvejafiel.schemas";
import { ListRow } from "@/app/(components)/ListCard";
import { MemberStateTag } from "./MemberStateTag";
import { PersonAvatar } from "./PersonAvatar";
import type { PersonToDelete } from "./DeletePersonDialog";

// One line, cut short on a narrow screen.
const Truncated = ({ children }: Readonly<{ children: string }>) => (
  <Box
    component="span"
    sx={{
      display: "block",
      overflow: "hidden",
      textOverflow: "ellipsis",
      whiteSpace: "nowrap",
    }}
  >
    {children}
  </Box>
);

type PersonRowProps = Readonly<{
  person: PersonResponse;
  nodeId: string;
  // Without the permission the menu only offers to see the person.
  canDelete: boolean;
  // The signed-in user: their avatar has the color of the one in the header.
  isYou?: boolean;
  onDelete: (person: PersonToDelete) => void;
}>;

// One person of the list: avatar, name, email and state. The whole row opens
// the person; the menu at the end has the other actions.
export const PersonRow = ({
  person,
  nodeId,
  canDelete,
  isYou = false,
  onDelete,
}: PersonRowProps) => {
  const [anchor, setAnchor] = React.useState<HTMLElement | null>(null);
  const name = person.fullName?.trim() || "Sin nombre";
  const href = `/portal/${nodeId}/person/${person.id}`;
  const email = person.email?.trim();
  const close = () => setAnchor(null);

  return (
    <>
      <ListRow
        href={href}
        leading={<PersonAvatar person={person} isYou={isYou} />}
        primary={<Truncated>{name}</Truncated>}
        secondary={<Truncated>{email || "Sin correo registrado"}</Truncated>}
        trailing={
          <>
            {person.memberState && (
              <MemberStateTag state={person.memberState} />
            )}
            <IconButton
              aria-label={`Acciones para ${name}`}
              aria-haspopup="menu"
              aria-expanded={anchor ? true : undefined}
              onClick={(event) => setAnchor(event.currentTarget)}
              sx={{ color: "text.secondary" }}
            >
              <MoreVert />
            </IconButton>
          </>
        }
      />
      <Menu anchorEl={anchor} open={Boolean(anchor)} onClose={close}>
        <MenuItem component={Link} href={href} onClick={close}>
          <ListItemIcon>
            <VisibilityOutlined fontSize="small" />
          </ListItemIcon>
          Ver persona
        </MenuItem>
        {canDelete && (
          <MenuItem
            onClick={() => {
              close();
              onDelete({
                id: String(person.id),
                name: person.fullName ?? "Esta persona",
              });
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
    </>
  );
};
