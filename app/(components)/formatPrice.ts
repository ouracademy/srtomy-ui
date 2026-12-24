// Prices come from srtomy-api (`GET /billing`), never from the portal: this only
// writes them. Soles are «S/ 45»; another currency goes by its code.
export const formatPrice = (amount: number, currency: string): string => {
  const symbol = currency === "PEN" ? "S/" : currency;
  const value = Number.isInteger(amount)
    ? String(amount)
    : amount.toFixed(2).replace(".", ",");
  return `${symbol} ${value}`;
};
