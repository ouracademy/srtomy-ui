import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { BillingResponse } from "@/app/(api)/generated/aPIOvejafiel.schemas";
import { BillingView } from "./BillingView";

afterEach(cleanup);

const plans: BillingResponse["plans"] = [
  {
    plan: "FREE",
    name: "Gratis",
    maxPeople: 50,
    maxLocations: 1,
    monthlyPrice: 0,
    yearlyPrice: 0,
  },
  {
    plan: "BASIC",
    name: "Básico",
    maxPeople: 150,
    maxLocations: 1,
    monthlyPrice: 45,
    yearlyPrice: 450,
  },
  {
    plan: "COMPLETE",
    name: "Completo",
    monthlyPrice: 99,
    yearlyPrice: 990,
  },
];

const free: BillingResponse = {
  churchId: "c1",
  plan: "FREE",
  status: "FREE",
  people: 50,
  locations: 1,
  maxPeople: 50,
  maxLocations: 1,
  currency: "PEN",
  plans,
};

describe("BillingView", () => {
  it("tells the plan of the church and what it uses against its limits", () => {
    render(<BillingView billing={free} />);

    expect(
      screen.getByRole("heading", { name: "Plan y pagos" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Tu plan actual: Gratis")).toBeInTheDocument();
    expect(
      screen.getByRole("progressbar", { name: "Personas" }),
    ).toHaveAttribute("aria-valuenow", "100");
    expect(screen.getByText("50 de 50 personas")).toBeInTheDocument();
    expect(screen.getByText("1 de 1 sede")).toBeInTheDocument();
  });

  it("shows the three plans with the prices the API sends, and marks the current one", () => {
    render(<BillingView billing={free} />);

    const cards = screen.getAllByRole("article");
    expect(cards).toHaveLength(3);
    expect(
      within(cards[0]!).getByRole("heading", { name: "Gratis" }),
    ).toBeInTheDocument();
    expect(within(cards[0]!).getByText("Tu plan")).toBeInTheDocument();
    expect(within(cards[1]!).getByText("S/ 45 al mes")).toBeInTheDocument();
    expect(within(cards[1]!).getByText("S/ 450 al año")).toBeInTheDocument();
    expect(
      within(cards[1]!).getByText("Hasta 150 personas"),
    ).toBeInTheDocument();
    expect(within(cards[2]!).getByText("S/ 99 al mes")).toBeInTheDocument();
    expect(within(cards[2]!).getByText("S/ 990 al año")).toBeInTheDocument();
    expect(
      within(cards[2]!).getByText("Personas sin límite"),
    ).toBeInTheDocument();
    expect(within(cards[1]!).queryByText("Tu plan")).not.toBeInTheDocument();
  });

  it("does not draw a bar for what has no maximum", () => {
    render(
      <BillingView
        billing={{
          ...free,
          plan: "COMPLETE",
          people: 400,
          locations: 3,
          maxPeople: undefined,
          maxLocations: undefined,
        }}
      />,
    );

    expect(screen.getByText("400 personas, sin límite")).toBeInTheDocument();
    expect(screen.getByText("3 sedes, sin límite")).toBeInTheDocument();
    expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
  });

  it("offers no payment button: this screen only reads", () => {
    render(<BillingView billing={free} />);

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
