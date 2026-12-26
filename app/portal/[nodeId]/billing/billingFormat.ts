// What a plan counts, by its plural, with the word for one of them.
const SINGULAR = { personas: "persona", sedes: "sede" } as const;

export type Unit = keyof typeof SINGULAR;

export const pluralize = (count: number, one: string, many: string) =>
  count === 1 ? one : many;

const unitOf = (count: number, what: Unit) =>
  pluralize(count, SINGULAR[what], what);

const capitalize = (text: string) =>
  text.charAt(0).toUpperCase() + text.slice(1);

// «Hasta 150 personas» / «Personas sin límite», for the card of a plan. A
// plan with no maximum comes without the number (null in the API).
export const formatLimit = (max: number | undefined, what: Unit): string =>
  max == null
    ? `${capitalize(what)} sin límite`
    : `Hasta ${max} ${unitOf(max, what)}`;

// «50 de 50 personas» when the plan has a maximum, «400 personas, sin límite» if not.
export const formatUsage = (
  used: number,
  max: number | undefined,
  what: Unit,
): string =>
  max == null
    ? `${used} ${unitOf(used, what)}, sin límite`
    : `${used} de ${max} ${unitOf(max, what)}`;

// How full the bar of a limit is, always from 0 to 100. The maximum can be 0
// (when the trial ends in the same month the API can answer 30 used of 0): full
// with any use, empty with none.
export const usagePercent = (used: number, max: number): number => {
  if (max === 0) return used > 0 ? 100 : 0;
  return Math.max(0, Math.min(100, Math.round((used / max) * 100)));
};
