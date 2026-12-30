import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { BillingResponse } from "@/app/(api)/generated/aPIOvejafiel.schemas";
import { BillingView } from "./BillingView";

afterEach(cleanup);

// Made-up names: the portal writes what the API answers.
const features: NonNullable<BillingResponse["features"]> = [
  { feature: "EXCEL_EXPORT", name: "Exportar listas", included: false },
  { feature: "CHURCH_FEATURES", name: "Cosas de iglesia", included: false },
  { feature: "OWN_NUMBER", name: "Número propio", included: false },
];

const billing: BillingResponse = {
  plan: "FREE",
  status: "FREE",
  plans: [
    { plan: "FREE", name: "Gratis", includedFeatures: [] },
    { plan: "BASIC", name: "Básico", includedFeatures: ["CHURCH_FEATURES"] },
    {
      plan: "COMPLETE",
      name: "Completo",
      includedFeatures: ["CHURCH_FEATURES", "EXCEL_EXPORT"],
    },
  ],
  features,
};

const usable = () =>
  within(screen.getByRole("region", { name: "Tu iglesia puede usar" }));

const card = (name: string) => {
  const article = screen.getByRole("heading", { name }).closest("article");
  if (!article) throw new Error(`No card for the plan ${name}`);
  return within(article);
};

// The line of a feature, with the words that say whether it is in.
const line = (where: ReturnType<typeof within>, name: string) => {
  const item = where.getByText(name).closest("li");
  if (!item) throw new Error(`No line for ${name}`);
  return item;
};

const expectLines = (
  where: ReturnType<typeof within>,
  expected: Record<string, "Incluida" | "No incluida">,
) => {
  for (const [name, state] of Object.entries(expected)) {
    expect(within(line(where, name)).getByText(state)).toBeInTheDocument();
  }
};

describe("the paid features on «Plan y pagos»", () => {
  it("marks on each plan the features it includes", () => {
    render(<BillingView billing={billing} />);

    expectLines(card("Gratis"), {
      "Exportar listas": "No incluida",
      "Cosas de iglesia": "No incluida",
      "Número propio": "No incluida",
    });
    expectLines(card("Básico"), {
      "Exportar listas": "No incluida",
      "Cosas de iglesia": "Incluida",
      "Número propio": "No incluida",
    });
    expectLines(card("Completo"), {
      "Exportar listas": "Incluida",
      "Cosas de iglesia": "Incluida",
      "Número propio": "No incluida",
    });
  });

  it("lists what the church may use today, whatever the card of its plan says", () => {
    render(
      <BillingView
        billing={{
          ...billing,
          plan: "COMPLETE",
          status: "TRIAL",
          features: features.map((feature) => ({
            ...feature,
            included: feature.feature !== "OWN_NUMBER",
          })),
        }}
      />,
    );

    expectLines(usable(), {
      "Exportar listas": "Incluida",
      "Cosas de iglesia": "Incluida",
      "Número propio": "No incluida",
    });
    expectLines(card("Completo"), { "Exportar listas": "Incluida" });
  });

  it("hides the icon from screen readers and leaves them the text", () => {
    render(<BillingView billing={billing} />);

    const item = line(usable(), "Número propio");
    const icon = item.querySelector("svg");
    expect(icon).toHaveAttribute("aria-hidden", "true");
    expect(item).toHaveTextContent("Número propioNo incluida");
  });

  it("omits a key of a plan that the API gives no name to", () => {
    render(
      <BillingView
        billing={{
          ...billing,
          features: [features[0] ?? {}, { feature: "OWN_NUMBER" }],
        }}
      />,
    );

    expect(screen.queryByText("Cosas de iglesia")).not.toBeInTheDocument();
    expect(screen.queryByText(/CHURCH_FEATURES|OWN_NUMBER/)).toBeNull();
    expectLines(card("Completo"), { "Exportar listas": "Incluida" });
  });

  it.each([[], undefined])(
    "shows no section and no feature line without features (%s)",
    (empty) => {
      render(<BillingView billing={{ ...billing, features: empty }} />);

      expect(screen.queryByRole("region", { name: /puede usar/ })).toBeNull();
      expect(screen.queryByText(/incluida/i)).toBeNull();
      expect(screen.getAllByRole("article")).toHaveLength(3);
    },
  );

  it("marks every feature as not included on a plan that sends no list", () => {
    render(
      <BillingView
        billing={{ ...billing, plans: [{ plan: "BASIC", name: "Básico" }] }}
      />,
    );

    expectLines(card("Básico"), {
      "Exportar listas": "No incluida",
      "Cosas de iglesia": "No incluida",
    });
  });
});
