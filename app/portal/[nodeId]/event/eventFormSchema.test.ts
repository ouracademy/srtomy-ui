import { describe, expect, it } from "vitest";
import { eventFormSchema, type EventDetailFormData } from "./eventFormSchema";
import { noRecurrence } from "@/app/(components)/recurrence";
import { noRegistration } from "@/app/(components)/registration";

const values = (
  overrides: Partial<EventDetailFormData> = {},
): EventDetailFormData => ({
  name: "Culto de jóvenes",
  date: new Date(2026, 9, 23),
  endDate: new Date(2026, 9, 23),
  startTime: new Date(2026, 9, 23, 17, 0),
  endTime: new Date(2026, 9, 23, 18, 0),
  address: "",
  description: "",
  recurrence: noRecurrence(),
  type: 0,
  speakers: [],
  registration: noRegistration(),
  ...overrides,
});

const messages = (input: EventDetailFormData) => {
  const result = eventFormSchema.safeParse(input);
  return result.success ? [] : result.error.issues.map((i) => i.message);
};

describe("eventFormSchema", () => {
  it("accepts an event that ends after it starts", () => {
    expect(messages(values())).toEqual([]);
  });

  it("says in Spanish which date or time could not be read", () => {
    const invalid = new Date(Number.NaN);

    expect(messages(values({ date: invalid }))).toEqual([
      "Escribe una fecha válida",
    ]);
    expect(messages(values({ endDate: invalid }))).toEqual([
      "Escribe una fecha válida",
    ]);
    expect(messages(values({ startTime: invalid }))).toEqual([
      "Escribe una hora válida",
    ]);
    expect(messages(values({ endTime: invalid }))).toEqual([
      "Escribe una hora válida",
    ]);
  });

  it("asks for the title when it is blank", () => {
    expect(messages(values({ name: "   " }))).toContain(
      "Por favor ingrese el título",
    );
  });

  it("refuses an event that ends when it starts", () => {
    expect(
      messages(values({ endTime: new Date(2026, 9, 23, 17, 0) })),
    ).toContain("El evento debe terminar después de empezar");
  });
});
