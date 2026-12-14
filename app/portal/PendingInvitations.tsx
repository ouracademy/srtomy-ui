"use client";

import LoadingButton from "@mui/lab/LoadingButton";
import {
  Alert,
  List,
  ListItem,
  ListItemText,
  Paper,
  Typography,
} from "@mui/material";
import React from "react";
import { primaryButtonSx } from "@/app/(components)/buttonStyles";
import {
  AcceptNameFields,
  hasBothNames,
} from "@/app/(components)/AcceptNameFields";
import {
  acceptReducer,
  initialAcceptFlow,
  sendsRequest,
  type AcceptEvent,
} from "@/app/(components)/acceptFlow";
import type { PersonName } from "@/app/(components)/userNames";
import type { InvitationResponse } from "@/app/(api)/generated/aPIOvejafiel.schemas";

type PendingInvitationsProps = Readonly<{
  invitations: InvitationResponse[];
  // Name to propose when an invitation needs one (from the sign-in profile).
  suggestedName?: PersonName;
  // Resolves with an error message when the invitation was refused. The name
  // is given only when the invitation needs it.
  accept: (
    invitation: InvitationResponse,
    name?: PersonName,
  ) => Promise<string | void>;
  // "Mi espacio" always shows the section; the portal home only when needed.
  showEmpty?: boolean;
}>;

// Invitations waiting for the email of the signed-in user, shown to someone
// who has no church yet (or any time they open the portal home).
export const PendingInvitations = ({
  invitations,
  suggestedName,
  accept,
  showEmpty = false,
}: PendingInvitationsProps) => {
  const [flow, dispatch] = React.useReducer(acceptReducer, initialAcceptFlow);
  const [refusal, setRefusal] = React.useState<string | null>(null);
  const [name, setName] = React.useState<PersonName | null>(null);
  const typedName = name ?? suggestedName ?? { firstName: "", lastName: "" };

  if (invitations.length === 0 && !showEmpty) return null;

  const run = async (invitation: InvitationResponse) => {
    const event: AcceptEvent = {
      type: "click",
      id: invitation.id ?? "",
      needsName: Boolean(invitation.needsName),
      hasName: hasBothNames(typedName),
    };
    dispatch(event);
    // The first click of an invitation that needs a name only opens the fields.
    if (!sendsRequest(flow, event)) return;
    try {
      setRefusal(
        (await accept(
          invitation,
          invitation.needsName ? typedName : undefined,
        )) ?? null,
      );
    } finally {
      dispatch({ type: "answered" });
    }
  };

  return (
    <Paper variant="outlined" sx={{ p: 2, mb: 3 }}>
      <Typography variant="h6" component="h2">
        Tienes invitaciones
      </Typography>
      {refusal && <Alert severity="error">{refusal}</Alert>}
      {invitations.length === 0 && (
        <Typography
          sx={{
            color: "text.secondary",
          }}
        >
          No tienes invitaciones pendientes.
        </Typography>
      )}
      <List>
        {invitations.map((invitation) => (
          <ListItem
            key={invitation.id}
            secondaryAction={
              <LoadingButton
                variant="contained"
                sx={primaryButtonSx}
                loading={flow.kind === "accepting" && flow.id === invitation.id}
                disabled={flow.kind === "accepting"}
                aria-label={`Aceptar la invitación a ${invitation.organizationName}`}
                onClick={() => run(invitation)}
              >
                Aceptar
              </LoadingButton>
            }
          >
            <ListItemText
              primary={invitation.organizationName}
              secondary={
                invitation.positionName
                  ? `Con el cargo ${invitation.positionName}`
                  : "Para usar la aplicación"
              }
            />
            {(flow.kind === "askingName" ||
              (flow.kind === "accepting" && flow.askedName)) &&
              flow.id === invitation.id && (
                <AcceptNameFields
                  value={typedName}
                  onChange={setName}
                  showErrors={
                    flow.kind === "askingName" && flow.triedWithoutName
                  }
                />
              )}
          </ListItem>
        ))}
      </List>
    </Paper>
  );
};
