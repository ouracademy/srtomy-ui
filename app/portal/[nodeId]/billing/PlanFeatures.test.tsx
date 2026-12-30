import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { BillingResponse } from "@/app/(api)/generated/aPIOvejafiel.schemas";
import { BillingView } from "./BillingView";
import { card } from "./planCard.test-utils";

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

// The line of a feature, with the words that say whether it is in.
const line = (where: ReturnType<typeof within>, name: string) => {
  const item = where
    .getAllByRole("listitem")
    .find((each: HTMLElement) => within(each).queryByText(name));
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

  it("says it in words and keeps the icon from screen readers", () => {
    render(<BillingView billing={billing} />);

    expectLines(usable(), { "Número propio": "No incluida" });
    // The icon has no role nor text: its test id is the only way to it.
    expect(
      within(line(usable(), "Número propio")).getByTestId("CloseIcon"),
    ).toHaveAttribute("aria-hidden", "true");
  });

  it("writes no line for a feature that the API gives no name to", () => {
    render(
      <BillingView
        billing={{
          ...billing,
          features: [features[0] ?? {}, { feature: "OWN_NUMBER" }],
        }}
      />,
    );

    expect(usable().getAllByRole("listitem")).toHaveLength(1);
    // The two limits of the plan and the one feature with a name.
    expect(card("Completo").getAllByRole("listitem")).toHaveLength(3);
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

  // The API sends null for what a plan does not have.
  it.each([undefined, null as unknown as undefined])(
    "marks every feature as not included on a plan that sends no list (%s)",
    (includedFeatures) => {
      render(
        <BillingView
          billing={{
            ...billing,
            plans: [{ plan: "BASIC", name: "Básico", includedFeatures }],
          }}
        />,
      );

      expectLines(card("Básico"), {
        "Exportar listas": "No incluida",
        "Cosas de iglesia": "No incluida",
      });
    },
  );
});
