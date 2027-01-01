import { Alert } from "@mui/material";
import { nextPlanText, trialText } from "./billingFormat";

export const TrialNotice = ({
  planName,
  daysLeft,
  endsOn,
  next,
}: Readonly<{
  planName?: string;
  daysLeft?: number;
  endsOn?: string;
  next?: { planName?: string; startsOn: string };
}>) => (
  // It is there since the page loads: a status, not an alert that interrupts.
  <Alert severity="info" role="status">
    {trialText(planName, daysLeft, endsOn)}
    {next && ` ${nextPlanText(next.planName, next.startsOn)}`}
  </Alert>
);
