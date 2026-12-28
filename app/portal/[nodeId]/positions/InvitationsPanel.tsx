"use client";

import AddIcon from "@mui/icons-material/Add";
import {
  Alert,
  Box,
  Button,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import { format } from "date-fns";
import React from "react";
import type {
  InvitationResponse,
  PersonResponse,
  PositionSummaryResponse,
} from "@/app/(api)/generated/aPIOvejafiel.schemas";
import { primaryButtonSx } from "@/app/(components)/buttonStyles";
import { DialogDeleteConfirmation } from "@/app/(components)/DialogDeleteConfirmation";
import { EmptyState } from "@/app/(components)/EmptyState";
import { StatusTag } from "@/app/(components)/StatusTag";
import { InviteDialog } from "./InviteDialog";
import { toInvitationRequest } from "./invitationForm";

type InvitationsPanelProps = Readonly<{
  nodeId: string;
  invitations: InvitationResponse[];
  positions: PositionSummaryResponse[];
  // Person to invite right away (coming back from registering them).
  initialPerson?: PersonResponse;
  // Sends the invitation; resolves to false when the email could not be sent.
  onInvite: (
    request: ReturnType<typeof toInvitationRequest>,
  ) => Promise<boolean | void>;
  onRevoke: (id: string) => Promise<void>;
}>;

const emailStatusTags = {
  SENT: { label: "Enviado", tone: "success" },
  PENDING: { label: "En cola", tone: "warning" },
  FAILED: { label: "No salió", tone: "error" },
} as const;

// Whether the email with the link left. In the queue it is retried on its own.
const EmailStatusTag = ({ status }: Readonly<{ status?: string }>) => {
  const tag = emailStatusTags[status as keyof typeof emailStatusTags];
  return tag ? <StatusTag tone={tag.tone}>{tag.label}</StatusTag> : null;
};

// Invitations to use the app: who was invited, as what, and until when. An
// invitation links the invited person's account to a person of the church and
// gives them the position. The "Invitar" dialog asks for an email or a person. Inviting the same email again resends it.
export const InvitationsPanel = ({
  nodeId,
  invitations,
  positions,
  initialPerson,
  onInvite,
  onRevoke,
}: InvitationsPanelProps) => {
  const [inviting, setInviting] = React.useState(initialPerson !== undefined);
  const [notSent, setNotSent] = React.useState(false);
  const [revoking, setRevoking] = React.useState<InvitationResponse | null>(
    null,
  );

  const invite: typeof onInvite = async (request) => {
    const delivered = await onInvite(request);
    setNotSent(delivered === false);
    return delivered;
  };

  // Inviting the same email again replaces the invitation and queues a new email.
  const resend = async (invitation: InvitationResponse) => {
    try {
      await invite(
        toInvitationRequest({
          email: invitation.email ?? "",
          positionId: invitation.positionId ?? "",
          personId: invitation.personId ?? "",
        }),
      );
    } catch {
      // The caller already told the user why.
    }
  };

  return (
    <Stack spacing={2}>
      <Box
        sx={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 2,
        }}
      >
        <Typography sx={{ color: "text.secondary", flex: "1 1 320px" }}>
          Invite por correo a quien va a usar la aplicación. Al aceptar, queda
          vinculado a su ficha (o se crea una con su nombre) y recibe el cargo
          que elija aquí. Solo puede invitar con cargos cuyos permisos usted
          también tenga.
        </Typography>
        <Button
          variant="contained"
          sx={primaryButtonSx}
          startIcon={<AddIcon />}
          onClick={() => setInviting(true)}
        >
          Invitar
        </Button>
      </Box>
      <InviteDialog
        open={inviting}
        nodeId={nodeId}
        positions={positions}
        initialPerson={initialPerson}
        registerHref={`/portal/${nodeId}/person/create?next=${encodeURIComponent(
          `/portal/${nodeId}/positions?tab=invitaciones`,
        )}`}
        onClose={() => setInviting(false)}
        onInvite={invite}
      />
      {notSent && (
        <Alert severity="warning" onClose={() => setNotSent(false)}>
          La invitación se guardó, pero el correo no salió. Puede reenviarlo
          desde la tabla.
        </Alert>
      )}
      {invitations.length === 0 ? (
        <EmptyState title="No hay invitaciones pendientes." />
      ) : (
        <TableContainer component={Paper} variant="outlined" tabIndex={0}>
          <Table aria-label="Invitaciones pendientes" sx={{ minWidth: 820 }}>
            <TableHead>
              <TableRow>
                <TableCell>Correo</TableCell>
                <TableCell>Persona</TableCell>
                <TableCell>Cargo</TableCell>
                <TableCell>Vence</TableCell>
                <TableCell>Envío</TableCell>
                <TableCell align="right">Acciones</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {invitations.map((invitation) => (
                <TableRow key={invitation.id}>
                  <TableCell>{invitation.email}</TableCell>
                  <TableCell>{invitation.personName}</TableCell>
                  <TableCell>
                    {invitation.positionName ?? "Sin cargo"}
                  </TableCell>
                  <TableCell>
                    {invitation.status === "EXPIRED" ? (
                      <StatusTag tone="warning">Vencida</StatusTag>
                    ) : (
                      format(invitation.expiresAt ?? new Date(0), "dd/MM/yyyy")
                    )}
                  </TableCell>
                  <TableCell>
                    <EmailStatusTag status={invitation.emailStatus} />
                  </TableCell>
                  <TableCell align="right" sx={{ whiteSpace: "nowrap" }}>
                    {invitation.emailStatus !== "SENT" && (
                      <Button
                        variant="outlined"
                        sx={{ mr: 1 }}
                        aria-label={`Reenviar la invitación a ${invitation.email}`}
                        onClick={() => resend(invitation)}
                      >
                        Reenviar
                      </Button>
                    )}
                    <Button
                      variant="outlined"
                      aria-label={`Cancelar la invitación de ${invitation.email}`}
                      onClick={() => setRevoking(invitation)}
                    >
                      Cancelar
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
      <DialogDeleteConfirmation
        open={revoking !== null}
        close={() => setRevoking(null)}
        onDelete={async () => {
          await onRevoke(revoking?.id ?? "");
          setRevoking(null);
        }}
      />
    </Stack>
  );
};
