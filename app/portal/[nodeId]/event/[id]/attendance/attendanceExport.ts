import type {
  AttendanceSummaryResponse,
  Mark,
  PersonResponse,
} from "@/app/(api)/generated/aPIOvejafiel.schemas";
import type { SheetRows } from "@/app/(components)/xlsx";
import { markLabel, markTime } from "./attendanceMarks";

/**
 * The attendance as the tab shows it: the list (`AttendanceList`) with its
 * headers, how each person came in and when, and then the totals of
 * `AttendanceTotal`, so the file adds up to the same as the screen.
 */
export const attendanceRows = (
  people: readonly PersonResponse[],
  marks: readonly Mark[],
  summary: AttendanceSummaryResponse,
): SheetRows => {
  const marked = new Map(marks.map((mark) => [mark.personId, mark]));
  const count = (value?: number) => String(value ?? 0);
  return [
    ["Nombre", "Cómo entró", "Hora"],
    ...people.map((person) => {
      const mark = person.id ? marked.get(person.id) : undefined;
      return [
        person.fullName?.trim() || "Sin nombre",
        markLabel(mark),
        markTime(mark),
      ];
    }),
    [],
    ["Asistieron", count(summary.total)],
    ["En la lista", count(summary.people)],
    ["Solo con ticket", count(summary.ticketOnly)],
    ["Visitantes", count(summary.guests)],
  ];
};
