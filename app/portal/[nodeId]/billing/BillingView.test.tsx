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

// The card of a plan, found by its name: the order is the one of the API.
const card = (name: string) => {
  const article = screen.getByRole("heading", { name }).closest("article");
  if (!article) throw new Error(`No card for the plan ${name}`);
  return within(article);
};

describe("BillingView", () => {
  it("tells the plan of the church and what it uses against its limits", () => {
    render(<BillingView billing={free} />);

    expect(
      screen.getByRole("heading", { name: "Plan y pagos" }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Tu plan actual")).toHaveTextContent(
      "Tu planGratis",
    );
    expect(
      screen.getByRole("progressbar", { name: "Personas" }),
    ).toHaveAttribute("aria-valuenow", "100");
    expect(screen.getByText("50 de 50 personas")).toBeInTheDocument();
    expect(screen.getByText("1 de 1 sede")).toBeInTheDocument();
  });

  it("shows the three plans with the prices the API sends, and marks the current one", () => {
    render(<BillingView billing={free} />);

    expect(screen.getAllByRole("article")).toHaveLength(3);
    expect(card("Gratis").getByText("Tu plan")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Básico" }).closest("article"),
    ).toHaveTextContent("S/ 45 al mes");
    expect(card("Básico").getByText("S/ 450 al año")).toBeInTheDocument();
    expect(card("Básico").getByText("Hasta 150 personas")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Completo" }).closest("article"),
    ).toHaveTextContent("S/ 99 al mes");
    expect(card("Completo").getByText("S/ 990 al año")).toBeInTheDocument();
    expect(
      card("Completo").getByText("Personas sin límite"),
    ).toBeInTheDocument();
    expect(card("Básico").queryByText("Tu plan")).not.toBeInTheDocument();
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

    const usage = screen.getByLabelText("Tu plan actual");
    expect(usage).toHaveTextContent("Personas400Sin límite");
    expect(usage).toHaveTextContent("Sedes3Sin límite");
    expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
  });

  const only = (over: NonNullable<BillingResponse["plans"]>[number]) =>
    render(<BillingView billing={{ ...free, plans: [over] }} />);
  it("calls free a plan that costs 0 a month", () => {
    only({ plan: "FREE", name: "Semilla", monthlyPrice: 0, yearlyPrice: 0 });

    expect(card("Semilla").getByText("Gratis")).toBeInTheDocument();
    expect(card("Semilla").queryByText(/S\//)).not.toBeInTheDocument();
  });

  // The API sends null for what a plan does not have.
  it.each([undefined, null as unknown as undefined])(
    "shows neither «Gratis» nor a price for a plan without monthly price (%s)",
    (monthlyPrice) => {
      only({ plan: "BASIC", name: "Básico", monthlyPrice, yearlyPrice: 450 });

      expect(card("Básico").queryByText("Gratis")).not.toBeInTheDocument();
      expect(card("Básico").queryByText(/S\//)).not.toBeInTheDocument();
    },
  );

  it.each([undefined, null as unknown as undefined])(
    "writes no yearly line for a plan without yearly price (%s)",
    (yearlyPrice) => {
      only({ plan: "BASIC", name: "Básico", monthlyPrice: 45, yearlyPrice });

      expect(
        screen.getByRole("heading", { name: "Básico" }).closest("article"),
      ).toHaveTextContent("S/ 45 al mes");
      expect(card("Básico").queryByText(/al año/)).not.toBeInTheDocument();
    },
  );

  it.each([
    { used: 0, max: 0, filled: "0" },
    { used: 30, max: 0, filled: "100" },
    { used: 60, max: 50, filled: "100" },
  ])("draws a valid bar with $used used of $max", ({ used, max, filled }) => {
    render(<BillingView billing={{ ...free, people: used, maxPeople: max }} />);

    expect(
      screen.getByRole("progressbar", { name: "Personas" }),
    ).toHaveAttribute("aria-valuenow", filled);
  });

  it("offers no payment button: this screen only reads", () => {
    render(<BillingView billing={free} />);

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});

describe("BillingView during the trial", () => {
  const trial: BillingResponse = {
    ...free,
    plan: "COMPLETE",
    status: "TRIAL",
    endsOn: "2027-01-05",
    daysLeft: 12,
  };

  it("puts the notice above the current plan", () => {
    render(<BillingView billing={trial} />);

    expect(
      screen
        .getByRole("status")
        .compareDocumentPosition(screen.getByLabelText("Tu plan actual")) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("takes the name of the plan from what the API sends", () => {
    render(
      <BillingView
        billing={{ ...trial, plans: [{ plan: "COMPLETE", name: "Total" }] }}
      />,
    );

    expect(screen.getByRole("status")).toHaveTextContent(
      "Estás probando el plan Total:",
    );
  });

  it("never shows the code of a plan the API sends no name for", () => {
    render(<BillingView billing={{ ...trial, plans: [] }} />);

    expect(screen.getByRole("status")).not.toHaveTextContent("COMPLETE");
  });

  it.each(["FREE", "ACTIVE"] as const)("says nothing in %s", (status) => {
    render(<BillingView billing={{ ...trial, status }} />);

    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });
});
