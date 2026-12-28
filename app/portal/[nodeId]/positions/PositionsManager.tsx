"use client";

import AddIcon from "@mui/icons-material/Add";
import BadgeOutlinedIcon from "@mui/icons-material/BadgeOutlined";
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";
import KeyboardArrowUpIcon from "@mui/icons-material/KeyboardArrowUp";
import {
  Autocomplete,
  Box,
  Button,
  ButtonBase,
  Collapse,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import React from "react";
import type {
  PermissionGroupResponse,
  PositionSuggestionResponse,
  PositionSummaryResponse,
} from "@/app/(api)/generated/aPIOvejafiel.schemas";
import { DialogCloseButton } from "@/app/(components)/DialogCloseButton";
import { DialogDeleteConfirmation } from "@/app/(components)/DialogDeleteConfirmation";
import { EmptyState } from "@/app/(components)/EmptyState";
import { IconTile, ListCard } from "@/app/(components)/ListCard";
import { PermissionPicker } from "@/app/(components)/PermissionPicker";
import { PermissionsInfo } from "@/app/(components)/PermissionsInfo";

type PositionsManagerProps = Readonly<{
  positions: PositionSummaryResponse[];
  suggestions: PositionSuggestionResponse[];
  catalog: PermissionGroupResponse[];
  canManage: boolean;
  // Marks the signed-in user among the people who hold a position.
  currentEmail?: string;
  onCreate: (name: string, permissions: string[]) => Promise<void>;
  onRename: (id: string, name: string) => Promise<void>;
  onSetPermissions: (id: string, permissions: string[]) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}>;

type Confirmation = Readonly<{
  title: string;
  message: string;
  confirmLabel: string;
  run: () => Promise<void>;
}>;

// The dialog that is open, if any. They are exclusive: renaming, deleting and
// confirming never show at the same time, so they share one value.
type Dialog =
  | { kind: "none" }
  | { kind: "rename"; position: PositionSummaryResponse }
  | { kind: "delete"; position: PositionSummaryResponse }
  | { kind: "confirm"; confirmation: Confirmation };

const pluralPermissions = (count: number) =>
  `${count} ${count === 1 ? "permiso" : "permisos"}`;

export const permissionsText = (count: number) =>
  count === 0 ? "Sin acceso a la app" : pluralPermissions(count);

// Only people with an account feel a change in what a position gives.
const withAccount = (position: PositionSummaryResponse) =>
  (position.holders ?? []).filter((holder) => holder.email).length;

const pluralPeople = (count: number) =>
  `${count} ${count === 1 ? "persona" : "personas"}`;

const accounts = (count: number) =>
  count === 1
    ? "1 persona con cuenta tiene"
    : `${count} personas con cuenta tienen`;

// Positions (cargos) of a church: names like "Pastor" or "Catequista" that each
// church words its own way. A position gives permissions in the app to whoever
// holds it (in their sede, grupo or ministerio and below); without permissions
// it is only a name, for people who do not use the app.
export const PositionsManager = ({
  positions,
  suggestions,
  catalog,
  canManage,
  currentEmail,
  onCreate,
  onRename,
  onSetPermissions,
  onDelete,
}: PositionsManagerProps) => {
  const [newName, setNewName] = React.useState("");
  const [newPermissions, setNewPermissions] = React.useState<string[]>([]);
  const [creating, setCreating] = React.useState(false);
  const [open, setOpen] = React.useState<string | null>(null);
  const [dialog, setDialog] = React.useState<Dialog>({ kind: "none" });
  const closeDialog = () => setDialog({ kind: "none" });

  const taken = new Set(
    positions.map((p) => (p.name ?? "").toLocaleLowerCase("es")),
  );
  const available = suggestions
    .map((s) => s.name ?? "")
    .filter((name) => !taken.has(name.toLocaleLowerCase("es")));

  // Typing a common name brings the permissions it usually gives, until some
  // were chosen.
  const typeName = (name: string) => {
    setNewName(name);
    const suggested = suggestions.find(
      (s) => (s.name ?? "").toLocaleLowerCase("es") === name.toLowerCase(),
    );
    if (suggested?.permissions && newPermissions.length === 0) {
      setNewPermissions(suggested.permissions);
    }
  };

  const create = async () => {
    if (!newName.trim()) return;
    setCreating(true);
    try {
      await onCreate(newName.trim(), newPermissions);
      setNewName("");
      setNewPermissions([]);
    } finally {
      setCreating(false);
    }
  };

  const savePermissions = (
    position: PositionSummaryResponse,
    permissions: string[],
  ) => {
    const apply = () => onSetPermissions(position.id ?? "", permissions);
    const affected = withAccount(position);
    if (!affected) return apply();
    setDialog({
      kind: "confirm",
      confirmation: {
        title: "Cambiar permisos del cargo",
        message: `${accounts(affected)} el cargo ${position.name}. Su acceso cambia de inmediato.`,
        confirmLabel: "Cambiar permisos",
        run: apply,
      },
    });
    return Promise.resolve();
  };

  const askDelete = (position: PositionSummaryResponse) => {
    const affected = withAccount(position);
    if ((position.effectivePermissions ?? []).length > 0 && affected) {
      setDialog({
        kind: "confirm",
        confirmation: {
          title: "Eliminar cargo",
          message: `${accounts(affected)} el cargo ${position.name}. Al eliminarlo perderán el acceso que les da.`,
          confirmLabel: "Eliminar",
          run: () => onDelete(position.id ?? ""),
        },
      });
      return;
    }
    setDialog({ kind: "delete", position });
  };

  return (
    <Stack spacing={2}>
      <Typography
        sx={{
          color: "text.secondary",
        }}
      >
        Nombre los cargos como los llaman en su iglesia. Sin permisos, el cargo
        es solo un nombre.
      </Typography>
      {canManage && (
        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
          <Autocomplete
            freeSolo
            options={available}
            inputValue={newName}
            onInputChange={(_event, value) => typeName(value)}
            sx={{ flex: "1 1 240px" }}
            renderInput={(params) => (
              <TextField
                {...params}
                label="Nuevo cargo"
                placeholder="Por ejemplo Catequista"
                required
              />
            )}
          />
          <TextField
            select
            label="Copiar permisos de"
            value=""
            onChange={(event) =>
              setNewPermissions(
                positions.find((p) => p.id === event.target.value)
                  ?.effectivePermissions ?? [],
              )
            }
            sx={{ flex: { xs: "1 1 100%", sm: "0 0 220px" } }}
          >
            {positions.map((position) => (
              <MenuItem key={position.id} value={position.id}>
                {position.name}
              </MenuItem>
            ))}
          </TextField>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            loading={creating}
            onClick={create}
          >
            Agregar cargo
          </Button>
        </Box>
      )}
      {canManage && newName.trim() && (
        <Typography
          variant="body2"
          sx={{
            color: "text.secondary",
          }}
        >
          Se creará con {permissionsText(newPermissions.length).toLowerCase()}.
          Podrá cambiarlos al abrir el cargo.
        </Typography>
      )}
      {positions.length === 0 ? (
        <EmptyState title="Aún no hay cargos." />
      ) : (
        <ListCard label="Cargos">
          {positions.map((position) => {
            const expanded = open === position.id;
            const summaryId = `cargo-${position.id}`;
            return (
              <li key={position.id}>
                <Box
                  sx={{ display: "flex", alignItems: "center", pr: { sm: 1 } }}
                >
                  <ButtonBase
                    aria-label={`${expanded ? "Cerrar" : "Abrir"} ${position.name}`}
                    aria-describedby={summaryId}
                    aria-expanded={expanded}
                    onClick={() =>
                      setOpen(expanded ? null : (position.id ?? null))
                    }
                    sx={{
                      flex: 1,
                      minWidth: 0,
                      minHeight: 68,
                      justifyContent: "flex-start",
                      textAlign: "left",
                      gap: 1.75,
                      pl: { xs: 1.75, sm: 2.5 },
                      pr: 1,
                      py: 1.5,
                      "&:hover": { bgcolor: "mist" },
                      // Inside the clipped card an outer ring would be cut off.
                      "&.Mui-focusVisible": {
                        outlineOffset: -3,
                        boxShadow: "none",
                      },
                    }}
                  >
                    <IconTile>
                      <BadgeOutlinedIcon />
                    </IconTile>
                    <Box
                      component="span"
                      id={summaryId}
                      sx={{
                        flex: 1,
                        minWidth: 0,
                        display: "flex",
                        // A phone has no room for the count beside the name.
                        flexDirection: { xs: "column", sm: "row" },
                        alignItems: { xs: "flex-start", sm: "center" },
                        columnGap: 1.5,
                      }}
                    >
                      <Box
                        component="span"
                        sx={{ flex: { sm: 1 }, minWidth: 0 }}
                      >
                        <Typography
                          component="span"
                          sx={{ display: "block", fontWeight: 600 }}
                        >
                          {position.name}
                        </Typography>
                        <Typography
                          component="span"
                          variant="body2"
                          sx={{ display: "block", color: "text.secondary" }}
                        >
                          {permissionsText(
                            (position.effectivePermissions ?? []).length,
                          )}
                        </Typography>
                      </Box>
                      <Typography
                        component="span"
                        variant="body2"
                        sx={{ color: "text.secondary", whiteSpace: "nowrap" }}
                      >
                        {pluralPeople((position.holders ?? []).length)}
                      </Typography>
                    </Box>
                    {expanded ? (
                      <KeyboardArrowUpIcon />
                    ) : (
                      <KeyboardArrowDownIcon />
                    )}
                  </ButtonBase>
                  <PermissionsInfo
                    name={position.name ?? ""}
                    permissions={position.effectivePermissions ?? []}
                  />
                </Box>
                <Collapse in={expanded} unmountOnExit>
                  <PositionDetail
                    // Remount when the saved permissions change.
                    key={(position.permissions ?? []).join(",")}
                    position={position}
                    catalog={catalog}
                    canManage={canManage}
                    currentEmail={currentEmail}
                    save={(permissions) =>
                      savePermissions(position, permissions)
                    }
                    askRename={() => setDialog({ kind: "rename", position })}
                    askDelete={() => askDelete(position)}
                  />
                </Collapse>
              </li>
            );
          })}
        </ListCard>
      )}
      {dialog.kind === "rename" && (
        <RenameDialog
          position={dialog.position}
          close={closeDialog}
          rename={(name) => onRename(dialog.position.id ?? "", name)}
        />
      )}
      <DialogDeleteConfirmation
        open={dialog.kind === "delete"}
        close={closeDialog}
        onDelete={async () => {
          if (dialog.kind !== "delete") return;
          await onDelete(dialog.position.id ?? "");
          closeDialog();
        }}
      />
      {dialog.kind === "confirm" && (
        <ConfirmDialog confirmation={dialog.confirmation} close={closeDialog} />
      )}
    </Stack>
  );
};

const PositionDetail = ({
  position,
  catalog,
  canManage,
  currentEmail,
  save,
  askRename,
  askDelete,
}: {
  position: PositionSummaryResponse;
  catalog: PermissionGroupResponse[];
  canManage: boolean;
  currentEmail?: string;
  save: (permissions: string[]) => Promise<void>;
  askRename: () => void;
  askDelete: () => void;
}) => {
  const saved = position.permissions ?? [];
  const [draft, setDraft] = React.useState(saved);
  const [saving, setSaving] = React.useState(false);
  // What the position gets from roles cannot be unchecked here.
  const locked = (position.effectivePermissions ?? []).filter(
    (permission) => !saved.includes(permission),
  );
  const changed =
    draft.length !== saved.length || draft.some((p) => !saved.includes(p));

  return (
    <Stack spacing={2} sx={{ px: { xs: 1.75, sm: 2.5 }, pt: 1, pb: 3 }}>
      <Typography
        variant="subtitle1"
        component="h2"
        sx={{
          fontWeight: 600,
        }}
      >
        Permisos de {position.name}
      </Typography>
      <PermissionPicker
        catalog={catalog}
        value={draft}
        onChange={setDraft}
        locked={locked}
        disabled={!canManage}
      />
      {canManage && (
        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
          <Button
            variant="contained"
            loading={saving}
            disabled={!changed}
            onClick={async () => {
              setSaving(true);
              try {
                await save(draft);
              } finally {
                setSaving(false);
              }
            }}
          >
            Guardar permisos
          </Button>
          <Button
            variant="outlined"
            aria-label={`Renombrar ${position.name}`}
            onClick={askRename}
          >
            Renombrar
          </Button>
          <Button
            variant="outlined"
            color="error"
            aria-label={`Eliminar ${position.name}`}
            onClick={askDelete}
          >
            Eliminar
          </Button>
        </Box>
      )}
      <Typography
        variant="subtitle1"
        component="h2"
        sx={{
          fontWeight: 600,
        }}
      >
        Personas con este cargo
      </Typography>
      {(position.holders ?? []).length === 0 ? (
        <Typography
          sx={{
            color: "text.secondary",
          }}
        >
          Nadie tiene este cargo.
        </Typography>
      ) : (
        <Stack component="ul" sx={{ m: 0, pl: 3 }} spacing={0.5}>
          {(position.holders ?? []).map((holder) => (
            <li key={`${holder.personId}-${holder.organizationName}`}>
              <Typography variant="body2">
                {holder.name} · {holder.organizationName} ·{" "}
                {holder.email ?? "sin cuenta"}
                {currentEmail && holder.email === currentEmail && " (tú)"}
              </Typography>
            </li>
          ))}
        </Stack>
      )}
    </Stack>
  );
};

const ConfirmDialog = ({
  confirmation,
  close,
}: {
  confirmation: Confirmation;
  close: () => void;
}) => {
  const [working, setWorking] = React.useState(false);
  return (
    <Dialog open onClose={close} fullWidth>
      <DialogCloseButton onClick={close} disabled={working} />
      <DialogTitle sx={{ pr: 6 }}>{confirmation.title}</DialogTitle>
      <DialogContent>
        <DialogContentText>{confirmation.message}</DialogContentText>
      </DialogContent>
      <DialogActions>
        <Button onClick={close} disabled={working}>
          Cancelar
        </Button>
        <Button
          variant="contained"
          loading={working}
          onClick={async () => {
            setWorking(true);
            try {
              await confirmation.run();
              close();
            } finally {
              setWorking(false);
            }
          }}
        >
          {confirmation.confirmLabel}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

const RenameDialog = ({
  position,
  close,
  rename,
}: {
  position: PositionSummaryResponse;
  close: () => void;
  rename: (name: string) => Promise<void>;
}) => {
  const [name, setName] = React.useState(position.name ?? "");
  const [saving, setSaving] = React.useState(false);
  return (
    <Dialog open onClose={close} fullWidth>
      <DialogCloseButton onClick={close} disabled={saving} />
      <DialogTitle sx={{ pr: 6 }}>Renombrar cargo</DialogTitle>
      <DialogContent>
        <TextField
          label="Nombre"
          required
          value={name}
          onChange={(event) => setName(event.target.value)}
          fullWidth
          sx={{ mt: 1 }}
        />
      </DialogContent>
      <DialogActions>
        <Button onClick={close} disabled={saving}>
          Cancelar
        </Button>
        <Button
          variant="contained"
          loading={saving}
          disabled={!name.trim()}
          onClick={async () => {
            setSaving(true);
            try {
              await rename(name.trim());
              close();
            } finally {
              setSaving(false);
            }
          }}
        >
          Guardar
        </Button>
      </DialogActions>
    </Dialog>
  );
};
