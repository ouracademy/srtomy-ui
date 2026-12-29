import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { TrialNotice } from "./TrialNotice";

afterEach(cleanup);

describe("TrialNotice", () => {
  it("says the trial in a status, which does not interrupt", () => {
    render(
      <TrialNotice planName="Completo" daysLeft={12} endsOn="2027-01-05" />,
    );

    expect(screen.getByRole("status").textContent).toBe(
      "Estás probando el plan Completo: te quedan 12 días. Termina el 5 de enero.",
    );
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
