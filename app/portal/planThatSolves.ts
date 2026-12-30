import type {
  BillingResponse,
  PlanResponse,
} from "@/app/(api)/generated/aPIOvejafiel.schemas";

const capacity = {
  "limit.people": "maxPeople",
  "limit.locations": "maxLocations",
} as const;

// The plan to name for the `code` of a 402: the first one after the church's, in
// the order of the API, that allows more (`limit.*`) or includes the feature
// (`feature.*`). None for a code the portal does not know, or that no plan
// solves, such as the church's own WhatsApp number.
export const planThatSolves = (
  billing: BillingResponse,
  code: string | undefined,
): PlanResponse | undefined => {
  const plans = billing.plans ?? [];
  const higher = plans.slice(
    plans.findIndex((plan) => plan.plan === billing.plan) + 1,
  );

  if (code === "limit.people" || code === "limit.locations") {
    const field = capacity[code];
    const current = billing[field];
    // A plan with no maximum comes without the number (null in the API).
    return current == null
      ? undefined
      : higher.find((plan) => (plan[field] ?? Infinity) > current);
  }
  if (!code?.startsWith("feature.")) return undefined;
  const feature = code.slice("feature.".length).toUpperCase();
  return higher.find((plan) => {
    // Plain strings: the code may name a feature the spec does not list yet.
    const included: readonly string[] = plan.includedFeatures ?? [];
    return included.includes(feature);
  });
};
