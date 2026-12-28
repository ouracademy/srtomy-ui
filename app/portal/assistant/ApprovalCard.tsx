"use client";

import { Alert, Button, Stack, Typography } from "@mui/material";
import { isDeletion } from "./approval";

export type ApprovalPart = Readonly<{
  toolName: string;
  approval: Readonly<{
    id: string;
    approved?: boolean;
    requestReason?: string;
  }>;
}>;

type ApprovalCardProps = Readonly<{
  part: ApprovalPart;
  // Answers the request; the agent then runs the action or drops it.
  onRespond: (approvalId: string, approved: boolean) => void;
  // A request is in flight: once it is over there is nothing to wait for.
  busy: boolean;
}>;

// Shows what the assistant is about to change and waits for «Confirmar» or
// «Cancelar». Once answered, the buttons stay locked, with a spinner on the
// chosen one while the request is in flight. If it fails, the panel says why.
export const ApprovalCard = ({ part, onRespond, busy }: ApprovalCardProps) => {
  const { approval } = part;
  const deletion = isDeletion(part.toolName);
  const answered = approval.approved !== undefined;

  return (
    <Alert
      severity={deletion ? "error" : "info"}
      icon={false}
      role="group"
      aria-label={deletion ? "Confirmar eliminación" : "Confirmar acción"}
      variant="outlined"
      sx={{
        alignItems: "flex-start",
        width: "100%",
        borderRadius: "16px",
        borderColor: deletion ? "error.main" : "divider",
        bgcolor: deletion ? "error.soft" : "background.paper",
        color: "text.primary",
      }}
    >
      <Stack spacing={1.5}>
        {/* The server writes the whole action, a line per datum. */}
        <Typography variant="body2" sx={{ whiteSpace: "pre-line" }}>
          {approval.requestReason ?? "El asistente quiere hacer un cambio."}
        </Typography>
        <Stack direction="row" spacing={1}>
          <Button
            variant="contained"
            color={deletion ? "error" : "primary"}
            loading={busy && approval.approved === true}
            disabled={answered}
            onClick={() => onRespond(approval.id, true)}
          >
            Confirmar
          </Button>
          <Button
            variant="outlined"
            color="inherit"
            loading={busy && approval.approved === false}
            disabled={answered}
            onClick={() => onRespond(approval.id, false)}
          >
            Cancelar
          </Button>
        </Stack>
      </Stack>
    </Alert>
  );
};
