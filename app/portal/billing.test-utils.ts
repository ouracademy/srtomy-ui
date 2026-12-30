import type { BillingResponse } from "@/app/(api)/generated/aPIOvejafiel.schemas";

// A free church that used up its plan. The amounts are made up: the portal
// only writes what the API answers.
export const billingOf = (
  over: Partial<BillingResponse> = {},
): BillingResponse => ({
  plan: "FREE",
  maxPeople: 50,
  maxLocations: 1,
  currency: "PEN",
  plans: [
    {
      plan: "FREE",
      name: "Gratis",
      maxPeople: 50,
      maxLocations: 1,
      monthlyPrice: 0,
      yearlyPrice: 0,
      includedFeatures: [],
    },
    {
      plan: "BASIC",
      name: "Básico",
      maxPeople: 150,
      maxLocations: 1,
      monthlyPrice: 12,
      yearlyPrice: 120,
      includedFeatures: ["CHURCH_FEATURES"],
    },
    {
      plan: "COMPLETE",
      name: "Completo",
      monthlyPrice: 34,
      yearlyPrice: 340,
      includedFeatures: ["CHURCH_FEATURES", "EXCEL_EXPORT"],
    },
  ],
  ...over,
});
