import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { expect, it, vi, type Mock } from "vitest";
import { SnackbarContext } from "@/app/(components)/SnackbarContext";
import { FlagsProvider } from "@/app/portal/flags/FlagsProvider";
import { planError } from "@/app/portal/planError.test-utils";

/** The test every export button of the portal shares: a 402 is told once. */
export function itLeavesAPlanLimitToItsDialog(
  button: ReactNode,
  request: Mock,
) {
  it.each([
    ["leaves a limit of the plan to its dialog", true, 0],
    ["says it could not export with the flag of plans off", false, 1],
  ])("%s", async (_, plansOn, messages) => {
    const showMessage = vi.fn();
    request.mockRejectedValue(planError("Sin cupo"));
    render(
      <FlagsProvider values={{ release_plans_and_payments: plansOn }}>
        <SnackbarContext.Provider value={{ message: "", showMessage }}>
          {button}
        </SnackbarContext.Provider>
      </FlagsProvider>,
    );
    const exportButton = screen.getByRole("button", {
      name: "Exportar a Excel",
    });

    await userEvent.click(exportButton);

    await waitFor(() => expect(request).toHaveBeenCalled());
    await waitFor(() => expect(exportButton).toBeEnabled());
    expect(showMessage).toHaveBeenCalledTimes(messages);
  });
}
