import { describe, expect, it } from "vitest";
import { billingOf } from "./billing.test-utils";
import { planThatSolves } from "./planThatSolves";

const solved = (billing: Parameters<typeof billingOf>[0], code?: string) =>
  planThatSolves(billingOf(billing), code)?.plan;

describe("planThatSolves", () => {
  it("names the next plan that allows more people", () => {
    expect(solved({}, "limit.people")).toBe("BASIC");
  });

  it("skips a plan that allows no more locations", () => {
    expect(solved({}, "limit.locations")).toBe("COMPLETE");
  });

  it("names the first plan that includes the feature", () => {
    expect(solved({}, "feature.church_features")).toBe("BASIC");
    expect(solved({}, "feature.excel_export")).toBe("COMPLETE");
  });

  it("never names the current plan or a cheaper one", () => {
    expect(
      solved({ plan: "BASIC", maxPeople: 150 }, "feature.church_features"),
    ).toBe("COMPLETE");
    expect(
      solved({ plan: "COMPLETE", maxPeople: undefined }, "limit.people"),
    ).toBeUndefined();
  });

  it.each(["feature.own_number", "limit.ai", "something.else", undefined])(
    "names no plan for %s",
    (code) => {
      expect(solved({}, code)).toBeUndefined();
    },
  );
});
