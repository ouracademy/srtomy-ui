"use client";

import AddIcon from "@mui/icons-material/Add";
import {
  Avatar,
  Box,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
  Button,
} from "@mui/material";
import React from "react";
import type { AccessEntryResponse } from "@/app/(api)/generated/aPIOvejafiel.schemas";
import { DialogDeleteConfirmation } from "@/app/(components)/DialogDeleteConfirmation";
import { EmptyState } from "@/app/(components)/EmptyState";
import { initials } from "@/app/(components)/initials";
import { ListCard, ListRow } from "@/app/(components)/ListCard";
import { SearchField } from "@/app/(components)/SearchField";
import { StatusTag } from "@/app/(components)/StatusTag";

// Where an access comes from, in words: a position (here or inherited) or
// being an Owner of the church.
export const originLabel = (entry: AccessEntryResponse) => {
  switch (entry.source) {
    case "POSITION":
      return entry.inherited
        ? `Cargo ${entry.positionName} en ${entry.organizationName}`
        : `Cargo ${entry.positionName}`;
    default:
      return "Propietario de la iglesia";
  }
};

// What an access allows: the role it comes from, or how many permissions a
// position gives (a position can mix several).
export const accessLabel = (entry: AccessEntryResponse) => {
  if (entry.roleName) return entry.roleName;
  const count = entry.permissionCount ?? 0;
  return `${count} ${count === 1 ? "permiso" : "permisos"}`;
};

type AccessListProps = Readonly<{
  entries: AccessEntryResponse[];
  // Marks the signed-in user's own row.
  currentUserId?: string;
}>;

type PersonAccess = Readonly<{
  userId?: string;
  email?: string;
  entries: AccessEntryResponse[];
}>;

/** One row per person: someone can have access from several places at once. */
export const groupByPerson = (entries: AccessEntryResponse[]) => {
  const people = new Map<string, AccessEntryResponse[]>();
  for (const entry of entries) {
    const key = entry.userId ?? entry.email ?? "";
    people.set(key, [...(people.get(key) ?? []), entry]);
  }
  return [...people.values()].map((own): PersonAccess => ({
    userId: own[0]?.userId,
    email: own[0]?.email,
    entries: own,
  }));
};

// Who can do things in a node and why. Access is not handed out here: it comes
// from the permissions of the position each person holds, so the way to change
// it is the Cargos tab.
export const AccessList = ({ entries, currentUserId }: AccessListProps) => {
  const [filter, setFilter] = React.useState("");
  const text = filter.trim().toLocaleLowerCase("es");
  const people = groupByPerson(entries);
  const shown = text
    ? people.filter((person) =>
        [
          person.email,
          ...person.entries.flatMap((e) => [accessLabel(e), originLabel(e)]),
        ]
          .join(" ")
          .toLocaleLowerCase("es")
          .includes(text),
      )
    : people;

  return (
    <Stack spacing={2}>
      <Typography
        sx={{
          color: "text.secondary",
        }}
      >
        El acceso viene del cargo que tiene cada persona y vale para este lugar
        y para todo lo que cuelga de él. Para dar o quitar acceso, cambie los
        permisos del cargo o el cargo de la persona.
      </Typography>
      <SearchField
        label="Filtrar por correo, cargo o permisos"
        value={filter}
        onChange={setFilter}
      />
      {shown.length === 0 ? (
        <EmptyState
          title={
            entries.length === 0 ? "Aún no hay accesos." : "Sin resultados."
          }
        />
      ) : (
        <TableContainer component={Paper} variant="outlined" tabIndex={0}>
          <Table aria-label="Personas con acceso" sx={{ minWidth: 620 }}>
            <TableHead>
              <TableRow>
                <TableCell>Correo</TableCell>
                <TableCell>Acceso</TableCell>
                <TableCell>Origen</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {shown.map((person) => (
                <TableRow key={person.userId ?? person.email}>
                  <TableCell>
                    {person.email}
                    {currentUserId && person.userId === currentUserId && (
                      <Box component="span" sx={{ ml: 1 }}>
                        <StatusTag>Tú</StatusTag>
                      </Box>
                    )}
                  </TableCell>
                  <TableCell>
                    <Stack spacing={0.5}>
                      {person.entries.map((entry) => (
                        <Typography key={entryKey(entry)} variant="body2">
                          {accessLabel(entry)}
                        </Typography>
                      ))}
                    </Stack>
                  </TableCell>
                  <TableCell>
                    <Stack spacing={0.5}>
                      {person.entries.map((entry) => (
                        // A div, not the default <p>: the tag is a div and a div
                        // inside a paragraph breaks hydration.
                        <Typography
                          key={entryKey(entry)}
                          component="div"
                          variant="body2"
                        >
                          {originLabel(entry)}
                          {entry.inherited && entry.source === "DIRECT" && (
                            <Box component="span" sx={{ ml: 1 }}>
                              <StatusTag>
                                {`Heredado de ${entry.organizationName}`}
                              </StatusTag>
                            </Box>
                          )}
                        </Typography>
                      ))}
                    </Stack>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </Stack>
  );
};

// An Owner comes only with an email: its name part stands in for theirs.
const emailName = (email = "") =>
  (email.split("@")[0] ?? "").replaceAll(/[._-]+/g, " ");

const entryKey = (entry: AccessEntryResponse) =>
  `${entry.roleId}-${entry.organizationId}-${entry.positionName ?? entry.source}`;

type OwnersPanelProps = Readonly<{
  entries: AccessEntryResponse[];
  // Marks the signed-in user's own row.
  currentUserId?: string;
  canManage: boolean;
  onAddOwner: (email: string) => Promise<void>;
  onRemoveOwner: (bindingId: string) => Promise<void>;
}>;

// Owners control the whole church and do not depend on a position, so they are
// the one access added and removed directly.
export const OwnersPanel = ({
  entries,
  currentUserId,
  canManage,
  onAddOwner,
  onRemoveOwner,
}: OwnersPanelProps) => {
  const [email, setEmail] = React.useState("");
  const [adding, setAdding] = React.useState(false);
  const [removing, setRemoving] = React.useState<AccessEntryResponse | null>(
    null,
  );
  const owners = entries.filter((entry) => entry.source === "DIRECT");

  const addOwner = async () => {
    setAdding(true);
    try {
      await onAddOwner(email.trim());
      setEmail("");
    } finally {
      setAdding(false);
    }
  };

  return (
    <Stack spacing={2}>
      <Typography
        sx={{
          color: "text.secondary",
        }}
      >
        Los Propietarios controlan toda la iglesia y no dependen de un cargo. La
        iglesia siempre conserva al menos uno.
      </Typography>
      {owners.length > 0 && (
        <ListCard label="Propietarios">
          {owners.map((owner) => (
            <ListRow
              key={owner.bindingId}
              leading={
                <Avatar aria-hidden="true" sx={{ bgcolor: "primary.main" }}>
                  {initials(emailName(owner.email))}
                </Avatar>
              }
              primary={
                <Box component="span" sx={{ overflowWrap: "anywhere" }}>
                  {owner.email}
                </Box>
              }
              secondary={
                currentUserId && owner.userId === currentUserId ? "Tú" : null
              }
              trailing={
                canManage && (
                  <Button
                    variant="outlined"
                    aria-label={`Quitar Propietario ${owner.email}`}
                    onClick={() => setRemoving(owner)}
                  >
                    Quitar
                  </Button>
                )
              }
            />
          ))}
        </ListCard>
      )}
      {canManage && (
        <Box
          sx={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "flex-start",
            gap: 1,
          }}
        >
          <TextField
            label="Correo del nuevo Propietario"
            type="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            helperText="La persona debe haber iniciado sesión antes. Solo un Propietario puede agregar Propietarios."
            sx={{ flex: "1 1 240px" }}
          />
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            loading={adding}
            disabled={!email.trim()}
            onClick={addOwner}
            sx={{ minHeight: 56 }}
          >
            Agregar Propietario
          </Button>
        </Box>
      )}
      <DialogDeleteConfirmation
        open={removing !== null}
        close={() => setRemoving(null)}
        onDelete={async () => {
          await onRemoveOwner(removing?.bindingId ?? "");
          setRemoving(null);
        }}
      />
    </Stack>
  );
};
