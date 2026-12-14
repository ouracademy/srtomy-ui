// The phone fields start with the country code ("+51") so a number is never
// saved without it. The code alone, or a field with no digits after the "+",
// is not a number: no number is three digits long.
const noNumber = /^\+?\d{0,3}$/;

/**
 * The phone a form sends to the API: "" when there is no number, the number
 * otherwise. Every form that saves a phone goes through here, so a field left
 * untouched never saves its bare country code (issue #248).
 */
export const phoneToSend = (phone: string | undefined): string => {
  const trimmed = (phone ?? "").trim();
  return noNumber.test(trimmed.replaceAll(/\s+/g, "")) ? "" : trimmed;
};
