import { describe, expect, it } from "vitest";
import type { EventResponse } from "@/app/(api)/generated/aPIOvejafiel.schemas";
import { eventFormValues } from "./eventFormValues";

const event: EventResponse = {
  id: "e1",
  title: "Retiro",
  start: new Date(2026, 1, 2, 15, 0),
  end: new Date(2026, 1, 3, 17, 0),
  address: "Av. Lima 1",
  description: "Retiro de jóvenes",
  isACourse: true,
  speakers: [{ id: "s1", firstName: "Ana", lastName: "Mena" }],
};

describe("eventFormValues", () => {
  it("starts the form with the event as the API has it", () => {
    expect(eventFormValues(event)).toMatchObject({
      name: "Retiro",
      date: event.start,
      endDate: event.end,
      startTime: event.start,
      endTime: event.end,
      type: 1,
      address: "Av. Lima 1",
      description: "Retiro de jóvenes",
      speakers: [{ id: "s1", label: "Ana Mena" }],
    });
  });

  it("names a speaker as the API does, or by their first and last name", () => {
    const values = eventFormValues({
      ...event,
      speakers: [
        { id: "s1", fullName: "Ana María Mena", firstName: "Ana" },
        { id: "s2", firstName: "Luis" },
      ],
    });

    expect(values.speakers).toEqual([
      { id: "s1", label: "Ana María Mena" },
      { id: "s2", label: "Luis" },
    ]);
  });

  it("has no way of being entered unless it is part of another event", () => {
    const values = eventFormValues(event);

    expect(values.registrationMode).toBeUndefined();
    expect(values.requiresContainerRegistration).toBeUndefined();
  });

  it("says how a sub-event is entered, with the sign-up of its event unless told otherwise", () => {
    expect(
      eventFormValues({ ...event, parentEventId: "mega" }).registrationMode,
    ).toBe("INHERIT");
    expect(
      eventFormValues({
        ...event,
        parentEventId: "mega",
        registrationMode: "OWN",
        requiresContainerRegistration: true,
      }),
    ).toMatchObject({
      registrationMode: "OWN",
      requiresContainerRegistration: true,
    });
  });
});
