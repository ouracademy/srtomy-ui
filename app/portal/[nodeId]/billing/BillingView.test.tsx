import { LinearProgress } from "@mui/material";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { BillingResponse } from "@/app/(api)/generated/aPIOvejafiel.schemas";
import { BillingView } from "./BillingView";
import { card } from "./planCard.test-utils";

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

  it("offers no payment button to who cannot pay", () => {
    render(<BillingView billing={free} />);

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});

// ouracademy/srtomy-ui#348
describe("BillingView, what can be paid", () => {
  const payment = { paying: undefined, onPay: vi.fn() };
  const view = (over: Partial<BillingResponse> = {}) =>
    render(<BillingView billing={{ ...free, ...over }} payment={payment} />);
  const buttonsOf = (plan: string) =>
    card(plan)
      .queryAllByRole("button")
      .map((button) => button.textContent);

  const pay = ["Pagar un mes", "Pagar un año"];
  const renew = ["Renovar un mes", "Renovar un año"];
  const paid = { status: "ACTIVE", paidUntil: "2027-01-28" } as const;

  it.each([
    ["on Gratis", {}, pay, pay],
    ["on trial", { plan: "COMPLETE", status: "TRIAL" }, pay, pay],
    [
      "on trial with a plan already paid",
      { plan: "COMPLETE", status: "TRIAL", paidUntil: "2027-02-28" },
      pay,
      pay,
    ],
    ["with Básico paid", { plan: "BASIC", ...paid }, renew, pay],
    ["with Completo paid", { plan: "COMPLETE", ...paid }, [], renew],
    [
      "on a plan linked by hand",
      { plan: "COMPLETE", status: "ACTIVE" },
      pay,
      pay,
    ],
  ] as const)("%s", (_, over, basic, complete) => {
    view(over);

    expect(buttonsOf("Gratis")).toEqual([]);
    expect(buttonsOf("Básico")).toEqual(basic);
    expect(buttonsOf("Completo")).toEqual(complete);
  });

  it.each([
    ["the day it is paid until", {}, "28 de enero"],
    [
      "the last of Completo, not the one of a Básico already paid",
      {
        paidUntil: "2027-02-28",
        nextPlan: "BASIC",
        nextPlanStartsOn: "2027-01-29",
      },
      "28 de enero",
    ],
    [
      "the end of a renewal of Completo that waits",
      {
        paidUntil: "2027-02-28",
        nextPlan: "COMPLETE",
        nextPlanStartsOn: "2027-01-29",
      },
      "28 de febrero",
    ],
  ] as const)("says when Básico can be paid: %s", (_, over, day) => {
    view({ plan: "COMPLETE", ...paid, ...over });

    expect(
      card("Básico").getByText(
        `Podrás pagar Básico cuando termine Completo, el ${day}`,
      ),
    ).toBeInTheDocument();
  });

  it.each([
    ["without yearly price", { monthlyPrice: 45 }, ["Pagar un mes"]],
    ["without price", { yearlyPrice: 450 }, []],
  ])("offers what a plan %s has", (_, prices, buttons) => {
    view({ plans: [{ plan: "BASIC", name: "Básico", ...prices }] });

    expect(buttonsOf("Básico")).toEqual(buttons);
  });

  it("paints the spinner of the current plan so it shows on the dark card", () => {
    render(
      <BillingView
        billing={{ ...free, plan: "BASIC", ...paid }}
        payment={{ ...payment, paying: { plan: "BASIC", months: 1 } }}
      />,
    );

    const spinner = card("Básico").getByRole("progressbar");
    // Not the see-through black MUI draws on a blocked button.
    expect(getComputedStyle(spinner.parentElement as Element).color).toBe(
      "rgb(255, 255, 255)",
    );
  });

  it("asks for the plan and the months of the button touched", async () => {
    view();

    await userEvent.click(
      card("Básico").getByRole("button", { name: "Pagar un año" }),
    );

    expect(payment.onPay).toHaveBeenCalledWith({ plan: "BASIC", months: 12 });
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

  it.each([
    ["BASIC", "El plan Básico empieza el 6 de enero."],
    [undefined, "Lo que pagaste empieza el 6 de enero."],
  ] as const)("says which paid plan starts after it (%s)", (nextPlan, text) => {
    render(
      <BillingView
        billing={{ ...trial, nextPlan, nextPlanStartsOn: "2027-01-06" }}
      />,
    );

    expect(screen.getByRole("status")).toHaveTextContent(text);
  });

  it.each(["FREE", "ACTIVE"] as const)("says nothing in %s", (status) => {
    render(<BillingView billing={{ ...trial, status }} />);

    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });
});

// ouracademy/srtomy-ui#337
describe("BillingView, what the church used this month", () => {
  const messages = "Mensajes del asistente este mes";
  const reminders = "Recordatorios por WhatsApp este mes";

  const bar = (name: string) => screen.getByRole("progressbar", { name });
  // The color of a bar as it is painted, to compare it with a bar asked to warn.
  const paint = (element: HTMLElement) =>
    getComputedStyle(element).backgroundColor;
  const warningPaint = () => {
    render(<LinearProgress aria-label="aviso" color="warning" />);
    return paint(bar("aviso"));
  };
  const withUsage = (over: Partial<BillingResponse>) =>
    render(
      <BillingView
        billing={{
          ...free,
          aiMessages: 0,
          maxAiMessages: 20,
          whatsappReminders: 0,
          maxWhatsappReminders: 0,
          ...over,
        }}
      />,
    );

  it.each([
    { used: 0, filled: "0", warns: false },
    { used: 3, filled: "15", warns: false },
    { used: 20, filled: "100", warns: true },
  ])(
    "counts $used assistant messages of 20 against the bar",
    ({ used, filled, warns }) => {
      withUsage({ aiMessages: used });

      expect(screen.getByLabelText("Tu plan actual")).toHaveTextContent(
        `${messages}${used}${used} de 20 mensajes`,
      );
      expect(bar(messages)).toHaveAttribute("aria-valuenow", filled);
      expect(paint(bar(messages)) === warningPaint()).toBe(warns);
    },
  );

  it.each([
    { used: 0, max: 0, filled: "0", warns: false },
    { used: 30, max: 0, filled: "100", warns: true },
    { used: 20, max: 50, filled: "40", warns: false },
    { used: 200, max: 150, filled: "100", warns: true },
  ])(
    "shows $used reminders of $max as they are, with a valid bar",
    ({ used, max, filled, warns }) => {
      withUsage({ whatsappReminders: used, maxWhatsappReminders: max });

      expect(
        screen.getByText(`${used} de ${max} recordatorios`),
      ).toBeInTheDocument();
      expect(bar(reminders)).toHaveAttribute("aria-valuenow", filled);
      expect(paint(bar(reminders)) === warningPaint()).toBe(warns);
      expect(screen.getByLabelText("Tu plan actual")).not.toHaveTextContent(
        /NaN|Infinity/,
      );
    },
  );

  it("fills the bar in the warning color when the use passes the limit", () => {
    withUsage({ aiMessages: 200, maxAiMessages: 150 });

    expect(screen.getByText("200 de 150 mensajes")).toBeInTheDocument();
    expect(paint(bar(messages))).toBe(warningPaint());
  });

  it("says nothing of a quota the API sends no limit for, never «Sin límite»", () => {
    render(<BillingView billing={free} />);

    const usage = screen.getByLabelText("Tu plan actual");
    expect(usage).not.toHaveTextContent(messages);
    expect(usage).not.toHaveTextContent(reminders);
    expect(usage).not.toHaveTextContent("Sin límite");
  });

  it.each([
    [0, "Sin recordatorios"],
    [1, "1 recordatorio por WhatsApp al mes"],
    [73, "73 recordatorios por WhatsApp al mes"],
  ])(
    "says in the card of a plan with %s reminders what the API sends",
    (whatsappReminders, line) => {
      withUsage({
        plans: [{ plan: "BASIC", name: "Básico", whatsappReminders }],
      });

      expect(card("Básico").getByText(line)).toBeInTheDocument();
    },
  );

  it("marks with a dash, not a tick, the plan without reminders", () => {
    withUsage({
      plans: [{ plan: "FREE", name: "Gratis", whatsappReminders: 0 }],
    });

    const line = within(card("Gratis").getByText("Sin recordatorios"));
    expect(line.getByTestId("RemoveIcon")).toBeInTheDocument();
    expect(line.queryByTestId("CheckIcon")).not.toBeInTheDocument();
  });

  it.each([undefined, null as unknown as undefined])(
    "writes no reminders line for a plan the API says nothing about (%s)",
    (whatsappReminders) => {
      withUsage({
        plans: [{ plan: "BASIC", name: "Básico", whatsappReminders }],
      });

      expect(
        card("Básico").queryByText(/recordatorio/i),
      ).not.toBeInTheDocument();
    },
  );
});
