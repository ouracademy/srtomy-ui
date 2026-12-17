import { renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { EventDetailFormData } from "@/app/portal/[nodeId]/event/EventForm";
import { noRecurrence } from "@/app/(components)/recurrence";
import { noRegistration } from "@/app/(components)/registration";
import { SnackbarContext } from "@/app/(components)/SnackbarContext";
import { useSaveEvent } from "./useSaveEvent";

const api = vi.hoisted(() => ({ putEventsById: vi.fn() }));

vi.mock("@/app/(api)/generated", () => ({
  putEventsById: (...args: unknown[]) => api.putEventsById(...args),
}));
const NODE = "11111111-1111-1111-1111-111111111111";
const EVENT = "33333333-3333-3333-3333-333333333333";

beforeEach(() => {
  api.putEventsById
    .mockReset()
    .mockResolvedValue({ id: EVENT, keptEvents: 0, notifiedPeople: 2 });
});

const values: EventDetailFormData = {
  name: "Culto",
  date: new Date(2026, 1, 2),
  endDate: new Date(2026, 1, 2),
  startTime: new Date(2026, 1, 2, 15, 0),
  endTime: new Date(2026, 1, 2, 17, 0),
  address: "",
  description: "",
  recurrence: noRecurrence(),
  type: 0,
  speakers: [],
  registration: noRegistration(),
};

const setup = () => {
  const showMessage = vi.fn();
  const saved = vi.fn();
  const wrapper = ({ children }: Readonly<{ children: ReactNode }>) => (
    <SnackbarContext.Provider value={{ message: "", showMessage }}>
      {children}
    </SnackbarContext.Provider>
  );
  const { result } = renderHook(
    () =>
      useSaveEvent({
        nodeId: NODE,
        eventId: EVENT,
        initial: values,
        repeats: false,
        saved,
      }),
    { wrapper },
  );
  return { save: result.current, showMessage, saved };
};

describe("useSaveEvent", () => {
  it("saves the event with the option, tells what the API did and says it was saved", async () => {
    const { save, showMessage, saved } = setup();

    await save({ ...values, name: "Culto de oración" }, "THIS_EVENT");

    expect(api.putEventsById).toHaveBeenCalledWith(
      EVENT,
      expect.objectContaining({
        name: "Culto de oración",
        organizationId: NODE,
        option: "THIS_EVENT",
      }),
    );
    expect(showMessage).toHaveBeenCalledWith(
      "Evento actualizado. Se avisó por correo a 2 personas.",
    );
    expect(saved).toHaveBeenCalledOnce();
  });

  it("explains why it could not save and does not say it was saved", async () => {
    api.putEventsById.mockRejectedValue(new Error("boom"));
    const { save, showMessage, saved } = setup();

    await save(values, "THIS_EVENT");

    expect(showMessage).toHaveBeenCalledWith(
      "No se pudo guardar el evento. Intenta de nuevo.",
    );
    expect(saved).not.toHaveBeenCalled();
  });
});
