"use client";

import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import EmailOutlinedIcon from "@mui/icons-material/EmailOutlined";
import { Box, Typography } from "@mui/material";
import { useGetOrganizationsByIdInvitations } from "@/app/(api)/generated";
import type { InvitationResponse } from "@/app/(api)/generated/aPIOvejafiel.schemas";
import { IconTile, ListCard, ListRow } from "@/app/(components)/ListCard";
import Loading from "@/app/(components)/Loading";
import { BlockError } from "./BlockError";

const invitees = (invitations: readonly InvitationResponse[]) => {
  const [first, ...rest] = invitations.map(
    (invitation) => invitation.personName || invitation.email,
  );
  return rest.length ? `${first} y ${rest.length} más` : (first ?? "");
};

const alerts = (invitations: readonly InvitationResponse[]) => {
  const expired = invitations.filter(({ status }) => status === "EXPIRED");
  const failed = invitations.filter(
    ({ status, emailStatus }) =>
      status !== "EXPIRED" && emailStatus === "FAILED",
  );
  const rows = [];
  if (failed.length > 0) {
    rows.push({
      color: "error" as const,
      title:
        failed.length === 1
          ? "1 invitación no salió"
          : `${failed.length} invitaciones no salieron`,
      detail: `Falló el correo a ${invitees(failed)}`,
    });
  }
  if (expired.length > 0) {
    rows.push({
      color: "warning" as const,
      title:
        expired.length === 1
          ? "1 invitación vencida"
          : `${expired.length} invitaciones vencidas`,
      detail: `Reenvía a ${invitees(expired)}`,
    });
  }
  return rows;
};

// Invitations that will not arrive unless someone sends them again. Nothing
// shows when there are none.
export const InvitationAlerts = ({ nodeId }: Readonly<{ nodeId: string }>) => {
  const { data, isLoading, mutate } =
    useGetOrganizationsByIdInvitations(nodeId);
  const rows = alerts(data ?? []);

  if (data && rows.length === 0) return null;

  return (
    <Box
      component="section"
      aria-labelledby="pending-heading"
      sx={{ flex: "1 1 320px", minWidth: 0 }}
    >
      <Typography
        id="pending-heading"
        variant="h6"
        component="h2"
        sx={{ mb: 1.5 }}
      >
        Te falta resolver
      </Typography>
      {isLoading && <Loading />}
      {!isLoading && !data && (
        <BlockError
          message="No se pudieron cargar las invitaciones."
          onRetry={() => void mutate()}
        />
      )}
      {rows.length > 0 && (
        <ListCard>
          {rows.map((row) => (
            <ListRow
              key={row.color}
              leading={
                <IconTile>
                  <EmailOutlinedIcon color={row.color} />
                </IconTile>
              }
              primary={row.title}
              secondary={row.detail}
              trailing={<ChevronRightIcon aria-hidden="true" />}
              href={`/portal/${nodeId}/positions?tab=invitaciones`}
            />
          ))}
        </ListCard>
      )}
    </Box>
  );
};
