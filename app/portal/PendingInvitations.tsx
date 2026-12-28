"use client";

import LoadingButton from "@mui/lab/LoadingButton";
import { Alert, Box, Stack, Typography } from "@mui/material";
import React from "react";
import { EmptyState } from "@/app/(components)/EmptyState";
import { RequiredFieldsNote } from "@/app/(components)/RequiredFieldsNote";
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

// Off the screen but still read aloud.
const hiddenSx = {
  position: "absolute",
  width: "1px",
  height: "1px",
  overflow: "hidden",
  clipPath: "inset(50%)",
  whiteSpace: "nowrap",
} as const;

// Invitations waiting for the email of the signed-in user, shown to someone
// who has no church yet (or any time they open the portal home).
export const PendingInvitations = ({
  invitations,
  suggestedName,
  accept,
  showEmpty = false,
}: PendingInvitationsProps) => {
  const headingId = React.useId();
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
    <Box
      component="section"
      aria-labelledby={headingId}
      // On the portal home it sits on top of the form, which needs the air.
      sx={{ mb: showEmpty ? 0 : 3 }}
    >
      {/* With invitations each notice speaks for itself: the title of the
          section is only for who moves through the headings. */}
      <Typography
        id={headingId}
        variant="h6"
        component="h2"
        sx={invitations.length === 0 ? { mb: 1.5 } : hiddenSx}
      >
        Tienes invitaciones
      </Typography>
      {refusal && (
        <Alert severity="error" sx={{ mb: 1.5 }}>
          {refusal}
        </Alert>
      )}
      {invitations.length === 0 && (
        <EmptyState title="No tienes invitaciones pendientes." />
      )}
      <Box
        component="ul"
        sx={{
          listStyle: "none",
          m: 0,
          p: 0,
          display: "flex",
          flexDirection: "column",
          gap: 1.5,
        }}
      >
        {invitations.map((invitation) => (
          <Box
            component="li"
            key={invitation.id}
            sx={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 1.5,
              bgcolor: "yellow.soft",
              borderRadius: "16px",
              px: { xs: 2.5, sm: 3 },
              py: 2.5,
            }}
          >
            <Box sx={{ flex: "1 1 240px", minWidth: 0 }}>
              <Typography sx={{ fontWeight: 600, fontSize: 17 }}>
                Te invitaron a {invitation.organizationName}
              </Typography>
              <Typography variant="body2">
                {invitation.positionName
                  ? `Con el cargo ${invitation.positionName}`
                  : "Para usar la aplicación"}
              </Typography>
            </Box>
            <LoadingButton
              variant="contained"
              sx={primaryButtonSx}
              loading={flow.kind === "accepting" && flow.id === invitation.id}
              disabled={flow.kind === "accepting"}
              aria-label={`Aceptar invitación a ${invitation.organizationName}`}
              onClick={() => run(invitation)}
            >
              Aceptar invitación
            </LoadingButton>
            {(flow.kind === "askingName" ||
              (flow.kind === "accepting" && flow.askedName)) &&
              flow.id === invitation.id && (
                <Stack
                  spacing={1.5}
                  sx={{
                    flexBasis: "100%",
                    bgcolor: "background.paper",
                    borderRadius: "12px",
                    p: 2,
                  }}
                >
                  <RequiredFieldsNote />
                  <AcceptNameFields
                    value={typedName}
                    onChange={setName}
                    showErrors={
                      flow.kind === "askingName" && flow.triedWithoutName
                    }
                  />
                </Stack>
              )}
          </Box>
        ))}
      </Box>
    </Box>
  );
};
