import { addMonths, format, parseISO } from "date-fns";
import { es } from "date-fns/locale";
import { remindersPerMonth } from "@/app/(components)/remindersPerMonth";

// What a plan counts, by its plural, with the word for one of them.
const SINGULAR = {
  personas: "persona",
  sedes: "sede",
  mensajes: "mensaje",
  recordatorios: "recordatorio",
} as const;

export type Unit = keyof typeof SINGULAR;

export const pluralize = (count: number, one: string, many: string) =>
  count === 1 ? one : many;

const unitOf = (count: number, what: Unit) =>
  pluralize(count, SINGULAR[what], what);

const capitalize = (text: string) =>
  text.charAt(0).toUpperCase() + text.slice(1);

// «Hasta 150 personas» / «Personas sin límite», for the card of a plan. A
// plan with no maximum comes without the number (null in the API).
export const formatLimit = (max: number | undefined, what: Unit): string =>
  max == null
    ? `${capitalize(what)} sin límite`
    : `Hasta ${max} ${unitOf(max, what)}`;

// «50 de 50 personas» when the plan has a maximum; next to the count, «Sin límite» if not.
export const formatUsage = (
  used: number,
  max: number | undefined,
  what: Unit,
): string =>
  max == null ? "Sin límite" : `${used} de ${max} ${unitOf(max, what)}`;

// The WhatsApp reminders line of a plan card. 0 is a plan without them; a
// number the API does not send is not said.
export const formatReminders = (count: number | undefined) => {
  if (count == null) return undefined;
  if (count === 0) return "Sin recordatorios";
  return remindersPerMonth(count);
};

// How full the bar of a limit is, always from 0 to 100. The maximum can be 0
// (when the trial ends in the same month the API can answer 30 used of 0): full
// with any use, empty with none.
export const usagePercent = (used: number, max: number): number => {
  if (max === 0) return used > 0 ? 100 : 0;
  return Math.max(0, Math.min(100, Math.round((used / max) * 100)));
};

// A date without time is read as local midnight, so it is the same day in any
// time zone; `new Date` would read it as UTC and could show the day before.
// The year is said when the day is nearly a year away or more (a year paid):
// «28 de enero» alone would not tell which one.
export const formatDay = (date: string) => {
  const day = parseISO(date);
  const far = day >= addMonths(new Date(), 11);
  return format(day, far ? "d 'de' MMMM 'de' yyyy" : "d 'de' MMMM", {
    locale: es,
  });
};

// Today in Lima, yyyy-MM-dd: the calendar the API counts the days with.
const todayInLima = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "America/Lima" }).format(
    new Date(),
  );

// The days and the last day come counted by the API (with the calendar of
// Lima): the portal does no date arithmetic. What it does not send is not said,
// and a plan without a name is never called by its code.
export const trialText = (
  planName: string | undefined,
  daysLeft?: number,
  endsOn?: string,
): string => {
  const ofPlan = planName ? ` del plan ${planName}` : "";
  if (daysLeft === 1) return `Hoy es el último día de tu prueba${ofPlan}.`;
  if (daysLeft === 0) return "Tu prueba terminó.";
  const trying = planName
    ? `Estás probando el plan ${planName}`
    : "Estás en tu periodo de prueba";
  const left =
    daysLeft == null
      ? ""
      : `: te ${pluralize(daysLeft, "queda", "quedan")} ${daysLeft} ${pluralize(daysLeft, "día", "días")}`;
  const ends = endsOn ? ` Termina el ${formatDay(endsOn)}.` : "";
  return `${trying}${left}.${ends}`;
};

// The plan already paid that begins when the trial ends.
export const nextPlanText = (
  planName: string | undefined,
  startsOn: string,
): string => {
  const what = planName ? `El plan ${planName}` : "Lo que pagaste";
  return `${what} empieza el ${formatDay(startsOn)}.`;
};

// What a confirmed payment bought. One without period (a change of plan took
// its days) only says that it was confirmed. `today` is a date, yyyy-MM-dd.
export const paidText = (
  { periodStart, periodEnd }: { periodStart?: string; periodEnd?: string },
  planName: string | undefined,
  today = todayInLima(),
): string => {
  const confirmed = "Tu pago se confirmó.";
  if (!planName || !periodEnd) return confirmed;
  if (periodStart && periodStart > today) {
    return `${confirmed} ${planName} empieza el ${formatDay(periodStart)} y vale hasta el ${formatDay(periodEnd)}.`;
  }
  return `${confirmed} Tienes ${planName} hasta el ${formatDay(periodEnd)}.`;
};
