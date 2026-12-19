// Prices come from srtomy-api (`GET /billing`), never from the portal: this only
// writes them. Soles are «S/ 45»; another currency goes by its code.
export const formatPrice = (amount: number, currency: string): string => {
  const symbol = currency === "PEN" ? "S/" : currency;
  const value = Number.isInteger(amount)
    ? String(amount)
    : amount.toFixed(2).replace(".", ",");
  return `${symbol} ${value}`;
};

const noun = (count: number, one: string, many: string) =>
  count === 1 ? one : many;

const capitalize = (text: string) =>
  text.charAt(0).toUpperCase() + text.slice(1);

// «Hasta 150 personas» / «Personas sin límite», for the card of a plan. A
// plan with no maximum comes without the number (null in the API).
export const formatLimit = (
  max: number | undefined,
  what: "personas" | "sedes",
): string => {
  if (max == null) return `${capitalize(what)} sin límite`;
  const word =
    what === "sedes"
      ? noun(max, "sede", "sedes")
      : noun(max, "persona", "personas");
  return `Hasta ${max} ${word}`;
};

// «50 de 50 personas» when the plan has a maximum, «400 personas, sin límite» if not.
export const formatUsage = (
  used: number,
  max: number | undefined,
  what: "personas" | "sedes",
): string => {
  const word =
    what === "sedes"
      ? noun(max ?? used, "sede", "sedes")
      : noun(max ?? used, "persona", "personas");
  return max == null
    ? `${used} ${word}, sin límite`
    : `${used} de ${max} ${word}`;
};
