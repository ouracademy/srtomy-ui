import { Alert } from "@mui/material";
import { trialText } from "./billingFormat";

export const TrialNotice = ({
  planName,
  daysLeft,
  endsOn,
}: Readonly<{ planName?: string; daysLeft?: number; endsOn?: string }>) => (
  // It is there since the page loads: a status, not an alert that interrupts.
  <Alert severity="info" role="status">
    {trialText(planName, daysLeft, endsOn)}
  </Alert>
);
