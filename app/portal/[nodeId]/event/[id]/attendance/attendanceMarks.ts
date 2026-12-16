import type {
  Mark,
  MarkSource,
} from "@/app/(api)/generated/aPIOvejafiel.schemas";

// How each person came in, as the attendance list and its export say it.
export const howTheyCame: Record<
  MarkSource,
  { label: string; bg: string; fg: string }
> = {
  MANUAL: { label: "En la lista", bg: "#DBEAFE", fg: "#1E3A8A" },
  QR_EVENT: { label: "Con el QR", bg: "#DBEAFE", fg: "#1E3A8A" },
  QR_TICKET: { label: "Con ticket", bg: "#EDE9FE", fg: "#4C1D95" },
};
export const notYet = { label: "Aún no", bg: "#F1F5F9", fg: "#334155" };

/** How a person came in, or «Aún no» while they are not marked. */
export const markLabel = (mark?: Mark) =>
  mark?.source ? howTheyCame[mark.source].label : notYet.label;

/** The hour of a mark, or «Sin hora» when there is none. */
export const markTime = (mark?: Mark) =>
  mark?.markedAt
    ? new Date(mark.markedAt).toLocaleTimeString("es-PE", {
        hour: "2-digit",
        minute: "2-digit",
      })
    : "Sin hora";
