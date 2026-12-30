// The heading of the dialog of a 402, from what stopped the person (`code`).
export const planLimitTitle = (code: string | undefined) => {
  if (code?.startsWith("limit.")) return "Llegaste al tope de tu plan";
  if (code?.startsWith("feature.")) return "Tu plan no incluye esta función";
  return "Tu plan no permite esto";
};
