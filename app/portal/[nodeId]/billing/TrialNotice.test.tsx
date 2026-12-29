import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { BillingResponse } from "@/app/(api)/generated/aPIOvejafiel.schemas";
import { BillingView } from "./BillingView";

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
});

const trial: BillingResponse = {
  churchId: "c1",
  plan: "COMPLETE",
  status: "TRIAL",
  people: 12,
  locations: 1,
  currency: "PEN",
  endsOn: "2027-01-05",
  daysLeft: 12,
  plans: [{ plan: "COMPLETE", name: "Completo", monthlyPrice: 99 }],
};

const show = (over: Partial<BillingResponse> = {}) =>
  render(<BillingView billing={{ ...trial, ...over }} />);

const notice = () => screen.getByRole("status");

// What the API leaves out arrives as null, whatever the generated type says.
const missing = null as unknown as undefined;

describe("BillingView during the trial", () => {
  it.each([
    [
      15,
      "Estás probando el plan Completo: te quedan 15 días. Termina el 5 de enero.",
    ],
    [
      2,
      "Estás probando el plan Completo: te quedan 2 días. Termina el 5 de enero.",
    ],
    [1, "Hoy es el último día de tu prueba del plan Completo."],
    [0, "Tu prueba terminó."],
  ])("with %s days left says it", (daysLeft, text) => {
    show({ daysLeft });

    expect(notice().textContent).toBe(text);
  });

  it("goes above the current plan", () => {
    show();

    expect(
      notice().compareDocumentPosition(
        screen.getByLabelText("Tu plan actual"),
      ) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("takes the name of the plan from what the API sends", () => {
    show({ plans: [{ plan: "COMPLETE", name: "Total" }] });

    expect(notice()).toHaveTextContent("Estás probando el plan Total:");
  });

  it.each(["FREE", "ACTIVE"] as const)("says nothing in %s", (status) => {
    show({ status });

    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  // West and east of Lima: the day is the one the API sent.
  it.each(["Pacific/Honolulu", "America/Los_Angeles", "Asia/Tokyo"])(
    "keeps the last day in the time zone %s",
    (zone) => {
      vi.stubEnv("TZ", zone);
      show({ endsOn: "2027-01-01" });

      expect(notice()).toHaveTextContent("Termina el 1 de enero.");
    },
  );

  it.each([
    [
      { endsOn: missing },
      "Estás probando el plan Completo: te quedan 12 días.",
    ],
    [
      { daysLeft: missing },
      "Estás probando el plan Completo. Termina el 5 de enero.",
    ],
    [
      { daysLeft: missing, endsOn: missing },
      "Estás probando el plan Completo.",
    ],
  ])("says only what it knows with %o", (over, text) => {
    show(over);

    expect(notice().textContent).toBe(text);
  });
});
