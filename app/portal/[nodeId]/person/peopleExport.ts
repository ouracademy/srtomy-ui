import type { PersonResponse } from "@/app/(api)/generated/aPIOvejafiel.schemas";
import { memberStateLabels } from "@/app/(components)/memberState";
import type { SheetRows } from "@/app/(components)/xlsx";

/**
 * The people as the list shows them (`PersonRow`): name, email and state,
 * with the list's headers. Nothing the list does not show.
 */
export const peopleRows = (people: readonly PersonResponse[]): SheetRows => [
  ["Nombre", "Correo", "Estado"],
  ...people.map((person) => [
    person.fullName?.trim() || "Sin nombre",
    person.email?.trim() ?? "",
    person.memberState ? memberStateLabels[person.memberState] : "",
  ]),
];
