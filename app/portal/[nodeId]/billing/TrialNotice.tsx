import { Alert } from "@mui/material";
import { format, parseISO } from "date-fns";
import { es } from "date-fns/locale";
import { pluralize } from "./billingFormat";

// A date without time is read as local midnight, so it is the same day in any
// time zone; `new Date` would read it as UTC and could show the day before.
const lastDay = (endsOn: string) =>
  format(parseISO(endsOn), "d 'de' MMMM", { locale: es });

// The days and the last day come counted by the API (with the calendar of
// Lima): the portal does no date arithmetic. What it does not send is not said.
const trialText = (planName: string, daysLeft?: number, endsOn?: string) => {
  if (daysLeft === 1)
    return `Hoy es el último día de tu prueba del plan ${planName}.`;
  if (daysLeft === 0) return "Tu prueba terminó.";
  const left =
    daysLeft == null
      ? ""
      : `: te ${pluralize(daysLeft, "queda", "quedan")} ${daysLeft} ${pluralize(daysLeft, "día", "días")}`;
  const ends = endsOn ? ` Termina el ${lastDay(endsOn)}.` : "";
  return `Estás probando el plan ${planName}${left}.${ends}`;
};

export const TrialNotice = ({
  planName,
  daysLeft,
  endsOn,
}: Readonly<{ planName: string; daysLeft?: number; endsOn?: string }>) => (
  // It is there since the page loads: a status, not an alert that interrupts.
  <Alert severity="info" role="status">
    {trialText(planName, daysLeft, endsOn)}
  </Alert>
);
