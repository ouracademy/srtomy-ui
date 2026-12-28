"use client";

import AccountTreeOutlinedIcon from "@mui/icons-material/AccountTreeOutlined";
import AddIcon from "@mui/icons-material/Add";
import CheckIcon from "@mui/icons-material/Check";
import ChurchOutlinedIcon from "@mui/icons-material/ChurchOutlined";
import GroupsOutlinedIcon from "@mui/icons-material/GroupsOutlined";
import PlaceOutlinedIcon from "@mui/icons-material/PlaceOutlined";
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Typography,
} from "@mui/material";
import type { SvgIconComponent } from "@mui/icons-material";
import NextLink from "next/link";
import * as React from "react";
import { usePermissions } from "../(hooks)/usePermissions";
import {
  buildForest,
  churchOf,
  flatten,
  nodeTypeLabels,
  type OrganizationNode,
} from "@/app/(components)/organizationTree";
import { DialogCloseButton } from "@/app/(components)/DialogCloseButton";
import { SearchField } from "@/app/(components)/SearchField";

const typeIcons: Record<string, SvgIconComponent> = {
  CHURCH: ChurchOutlinedIcon,
  LOCATION: PlaceOutlinedIcon,
  GROUP: GroupsOutlinedIcon,
  MINISTRY: AccountTreeOutlinedIcon,
};

const TypeIcon = ({ type }: Readonly<{ type?: string }>) =>
  React.createElement(typeIcons[type ?? ""] ?? GroupsOutlinedIcon, {
    fontSize: "small",
  });

type OrganizationPickerProps = Readonly<{
  open: boolean;
  onClose: () => void;
  nodes: OrganizationNode[];
  currentId?: string;
}>;

// Like GCP's resource picker: every church the user belongs to, with its
// locations, ministries and groups nested. Ancestors the user can only see as a
// breadcrumb are listed but cannot be opened.
export const OrganizationPicker = ({
  open,
  onClose,
  nodes,
  currentId,
}: OrganizationPickerProps) => {
  const [search, setSearch] = React.useState("");
  const church = currentId ? churchOf(nodes, currentId) : undefined;
  const { can } = usePermissions(church?.id);

  const term = search.trim().toLocaleLowerCase("es");
  const rows = flatten(buildForest(nodes)).filter(
    (node) => !term || (node.name ?? "").toLocaleLowerCase("es").includes(term),
  );

  return (
    <Dialog open={open} onClose={onClose} fullWidth>
      <DialogCloseButton onClick={onClose} />
      <DialogTitle sx={{ pr: 6 }}>¿Dónde quieres trabajar?</DialogTitle>
      <DialogContent>
        <SearchField
          label="Buscar"
          placeholder="Buscar sede, grupo o ministerio"
          value={search}
          onChange={setSearch}
        />
        <List aria-label="Iglesias, sedes y grupos">
          {rows.map((node) => (
            <ListItemButton
              key={node.id}
              component={NextLink}
              href={`/portal/${node.id}`}
              onClick={onClose}
              disabled={!node.accessible}
              selected={node.id === currentId}
              aria-current={node.id === currentId ? "true" : undefined}
              sx={{
                gap: 1.5,
                minHeight: 52,
                borderRadius: "10px",
                pl: 1.5 + (term ? 0 : node.depth * 3),
              }}
            >
              <ListItemIcon sx={{ minWidth: 0, color: "inherit" }}>
                <TypeIcon type={node.type} />
              </ListItemIcon>
              <ListItemText
                primary={node.name}
                secondary={nodeTypeLabels[node.type ?? ""]}
              />
              {node.id === currentId && <CheckIcon fontSize="small" />}
            </ListItemButton>
          ))}
          {rows.length === 0 && (
            <Typography
              sx={{
                color: "text.secondary",
                p: 2,
              }}
            >
              No hay resultados
            </Typography>
          )}
        </List>
      </DialogContent>
      <DialogActions sx={{ flexWrap: "wrap", gap: 1 }}>
        {church && can("org.create_child") && (
          <Button
            component={NextLink}
            href={`/portal/${church.id}/location/new`}
            onClick={onClose}
            startIcon={<AddIcon />}
          >
            Agregar sede en {church.name}
          </Button>
        )}
        {/* <Button
          component={NextLink}
          href="/portal?nueva=1"
          onClick={onClose}
          startIcon={<AddIcon />}
        >
          Agregar otra iglesia
        </Button> */}
      </DialogActions>
    </Dialog>
  );
};
