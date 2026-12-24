import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SnackbarContext } from "@/app/(components)/SnackbarContext";
import { FlagsProvider } from "@/app/portal/flags/FlagsProvider";
import { planError } from "@/app/portal/planError.test-utils";
import { AttendanceTools } from "./AttendanceTools";

const addVisitor = vi.hoisted(() => vi.fn());
vi.mock("@/app/(api)/generated", () => ({
  postEventsByIdAttendanceVisitors: addVisitor,
  postEventsByIdAttendanceCheckIn: vi.fn(),
  putEventsByIdAttendanceGuests: vi.fn(),
}));
vi.mock("./QrCard", () => ({ QrCard: () => null }));
vi.mock("./ScanCard", () => ({ ScanCard: () => null }));

afterEach(cleanup);

const addRosa = async (on: boolean) => {
  addVisitor.mockRejectedValue(planError("El plan no da para más."));
  const showMessage = vi.fn();
  const user = userEvent.setup();
  render(
    <FlagsProvider values={{ release_plans_and_payments: on }}>
      <SnackbarContext.Provider value={{ message: "", showMessage }}>
        <AttendanceTools
          eventId="e1"
          title="Culto"
          guestCount={0}
          onChanged={vi.fn()}
        />
      </SnackbarContext.Provider>
    </FlagsProvider>,
  );
  await user.click(
    screen.getByRole("button", { name: "Agregar visitante con nombre" }),
  );
  await user.type(screen.getByLabelText(/Nombre del visitante/), "Rosa");
  await user.click(screen.getByRole("button", { name: "Agregar visitante" }));
  await waitFor(() => expect(addVisitor).toHaveBeenCalled());
  return showMessage;
};

describe("AttendanceTools at a limit of the plan", () => {
  it("leaves it to the dialog of the portal and keeps what was typed", async () => {
    const showMessage = await addRosa(true);

    expect(showMessage).not.toHaveBeenCalled();
    expect(screen.getByLabelText(/Nombre del visitante/)).toHaveValue("Rosa");
  });

  it("says why itself while the flag is off", async () => {
    const showMessage = await addRosa(false);

    await waitFor(() =>
      expect(showMessage).toHaveBeenCalledWith("El plan no da para más."),
    );
  });
});
