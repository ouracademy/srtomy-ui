import { Button } from "@mui/material";
import React from "react";
import type { InvitationResponse } from "@/app/(api)/generated/aPIOvejafiel.schemas";
import { useChurchInvitesOnly } from "./useChurchInvitesOnly";

type Props = Readonly<{
  nodeId: string;
  invitation: InvitationResponse;
  onResend: () => void;
}>;

// Sending again is inviting again: it is offered to who may invite the person.
export const ResendButton = ({ nodeId, invitation, onResend }: Props) => {
  const { isPending, onlyChurch } = useChurchInvitesOnly(
    nodeId,
    invitation.personId,
  );
  if (isPending || onlyChurch) return null;

  return (
    <Button
      variant="outlined"
      sx={{ mr: 1 }}
      aria-label={`Reenviar la invitación a ${invitation.email}`}
      onClick={onResend}
    >
      Reenviar
    </Button>
  );
};
