import { format, parseISO } from "date-fns";
import { es } from "date-fns/locale";
import { z } from "zod";
import type {
  RecurrenceRequest,
  RecurrenceResponse,
} from "@/app/(api)/generated/aPIOvejafiel.schemas";

const FREQUENCIES = ["NONE", "DAILY", "WEEKLY", "MONTHLY", "YEARLY"] as const;

export type RepeatFrequency = (typeof FREQUENCIES)[number];

// How an event repeats, as the form edits it. "NONE" is an event that does
// not repeat.
export const recurrenceSchema = z
  .object({
    frequency: z.enum(FREQUENCIES),
    interval: z.number().int().min(1).max(99),
    // 0 = Sunday ... 6 = Saturday (same as Date#getDay and the API).
    daysOfWeek: z.array(z.number().int().min(0).max(6)),
    monthlyMode: z.enum(["DAY_OF_MONTH", "NTH_WEEKDAY"]),
    endType: z.enum(["NEVER", "UNTIL", "COUNT"]),
    until: z.date().nullable(),
    count: z.number().int().min(1).max(1000),
  })
  .superRefine((value, context) => {
    if (value.frequency === "WEEKLY" && value.daysOfWeek.length === 0) {
      context.addIssue({
        code: "custom",
        path: ["daysOfWeek"],
        message: "Elige al menos un día de la semana",
      });
    }
    if (
      value.frequency !== "NONE" &&
      value.endType === "UNTIL" &&
      !value.until
    ) {
      context.addIssue({
        code: "custom",
        path: ["until"],
        message: "Elige la fecha en la que termina",
      });
    }
  });

export type RecurrenceFormData = z.infer<typeof recurrenceSchema>;

export const noRecurrence = (): RecurrenceFormData => ({
  frequency: "NONE",
  interval: 1,
  daysOfWeek: [],
  monthlyMode: "DAY_OF_MONTH",
  endType: "NEVER",
  until: null,
  count: 10,
});

export type RecurrencePreset = "NONE" | "DAILY" | "WEEKLY" | "CUSTOM";

// Which of the simple choices (not repeating, every day, every week) the
// recurrence is; anything else needs the custom dialog. `date` is the day of
// the first occurrence, the weekday a weekly event repeats on by default.
export const recurrencePreset = (
  recurrence: RecurrenceFormData,
  date: Date,
): RecurrencePreset => {
  const { frequency, interval, endType, daysOfWeek } = recurrence;
  if (frequency === "NONE") return "NONE";
  if (interval !== 1 || endType !== "NEVER") return "CUSTOM";
  if (frequency === "DAILY") return "DAILY";
  if (
    frequency === "WEEKLY" &&
    (daysOfWeek.length === 0 ||
      (daysOfWeek.length === 1 && daysOfWeek[0] === date.getDay()))
  ) {
    return "WEEKLY";
  }
  return "CUSTOM";
};

const WEEKDAYS = [
  "domingo",
  "lunes",
  "martes",
  "miércoles",
  "jueves",
  "viernes",
  "sábado",
];

const ORDINALS = ["primer", "segundo", "tercer", "cuarto", "último"];

// "primer lunes", "último viernes": the fifth weekday of a month is the last.
export const nthWeekdayLabel = (date: Date): string => {
  const nth = Math.min(Math.floor((date.getDate() - 1) / 7), 4);
  return `${ORDINALS[nth]} ${WEEKDAYS[date.getDay()]}`;
};

const UNITS: Record<Exclude<RepeatFrequency, "NONE">, [string, string]> = {
  DAILY: ["día", "días"],
  WEEKLY: ["semana", "semanas"],
  MONTHLY: ["mes", "meses"],
  YEARLY: ["año", "años"],
};

export const unitLabel = (
  frequency: Exclude<RepeatFrequency, "NONE">,
  interval: number,
): string => UNITS[frequency][interval === 1 ? 0 : 1];

const joinWithY = (items: string[]): string =>
  items.length <= 1
    ? (items[0] ?? "")
    : `${items.slice(0, -1).join(", ")} y ${items.at(-1)}`;

// "Semanalmente el lunes y miércoles": how often an event that repeats does it.
const frequencySentence = (
  frequency: Exclude<RecurrenceFormData["frequency"], "NONE">,
  recurrence: RecurrenceFormData,
  date: Date,
): string => {
  const every = recurrence.interval === 1 ? undefined : recurrence.interval;
  switch (frequency) {
    case "DAILY":
      return every ? `Cada ${every} días` : "Todos los días";
    case "WEEKLY": {
      const days = recurrence.daysOfWeek.length
        ? [...recurrence.daysOfWeek].sort(
            (a, b) => ((a + 6) % 7) - ((b + 6) % 7),
          )
        : [date.getDay()];
      const names = days.map((day) => WEEKDAYS[day] ?? "");
      const base = every ? `Cada ${every} semanas` : "Semanalmente";
      return `${base} el ${joinWithY(names)}`;
    }
    case "MONTHLY": {
      const base = every ? `Cada ${every} meses` : "Mensualmente";
      return recurrence.monthlyMode === "NTH_WEEKDAY"
        ? `${base} el ${nthWeekdayLabel(date)}`
        : `${base} el día ${date.getDate()}`;
    }
    case "YEARLY": {
      const base = every ? `Cada ${every} años` : "Anualmente";
      return `${base} el ${format(date, "d 'de' MMMM", { locale: es })}`;
    }
  }
};

// How an event repeats and, apart, when that stops: "Semanalmente el lunes y
// miércoles" and "hasta el 14 de enero de 2026". `date` is the day of the first
// occurrence.
export const describeRecurrenceParts = (
  recurrence: RecurrenceFormData,
  date: Date,
): { rule: string; end?: string } => {
  const { frequency } = recurrence;
  if (frequency === "NONE") return { rule: "No se repite" };

  const sentence = frequencySentence(frequency, recurrence, date);

  switch (recurrence.endType) {
    case "UNTIL":
      return {
        rule: sentence,
        end: recurrence.until
          ? `hasta el ${format(recurrence.until, "d 'de' MMMM 'de' yyyy", { locale: es })}`
          : undefined,
      };
    case "COUNT":
      return {
        rule: sentence,
        end: `${recurrence.count} ${recurrence.count === 1 ? "vez" : "veces"}`,
      };
    case "NEVER":
      return { rule: sentence };
  }
};

// A sentence like Google Calendar's: "Semanalmente el lunes y miércoles, hasta
// el 14 de enero de 2026".
export const describeRecurrence = (
  recurrence: RecurrenceFormData,
  date: Date,
): string => {
  const { rule, end } = describeRecurrenceParts(recurrence, date);
  return end ? `${rule}, ${end}` : rule;
};

// The chosen weekdays, or the one of the first occurrence.
const weeklyDays = (recurrence: RecurrenceFormData, date: Date) =>
  recurrence.daysOfWeek.length ? recurrence.daysOfWeek : [date.getDay()];

// The body of POST /events for the recurrence; undefined for a single event.
export const toRecurrenceRequest = (
  recurrence: RecurrenceFormData,
  date: Date,
): RecurrenceRequest | undefined => {
  if (recurrence.frequency === "NONE") return undefined;
  return {
    frequency: recurrence.frequency,
    interval: recurrence.interval,
    daysOfWeek:
      recurrence.frequency === "WEEKLY"
        ? weeklyDays(recurrence, date)
        : undefined,
    monthlyMode:
      recurrence.frequency === "MONTHLY" ? recurrence.monthlyMode : undefined,
    endType: recurrence.endType,
    until:
      recurrence.endType === "UNTIL" && recurrence.until
        ? format(recurrence.until, "yyyy-MM-dd")
        : undefined,
    count: recurrence.endType === "COUNT" ? recurrence.count : undefined,
  };
};

// The recurrence the API returns for an event of a series; no recurrence means
// the event does not repeat.
export const fromRecurrenceResponse = (
  response: RecurrenceResponse | undefined,
): RecurrenceFormData => {
  if (!response?.frequency) return noRecurrence();
  return {
    frequency: response.frequency,
    interval: response.interval ?? 1,
    daysOfWeek: response.daysOfWeek ?? [],
    monthlyMode: response.monthlyMode ?? "DAY_OF_MONTH",
    endType: response.endType ?? "NEVER",
    until: response.until ? parseISO(response.until) : null,
    count: response.count ?? 10,
  };
};
