// Coming back from paying, Auth0 may ask to sign in again, and it always comes
// back to /portal. The address with the result of the payment is held from
// there until the portal gets to it.

// The path of the result of a payment, if that is what this address is.
export const paymentReturnOf = (path: string) => {
  const [pathname = "", search] = path.split("?");
  return pathname.endsWith("/billing") &&
    new URLSearchParams(search).has("pago")
    ? path
    : undefined;
};

let held: string | undefined;

export const holdPaymentReturn = (path: string) => {
  held = paymentReturnOf(path);
};

export const heldPaymentReturn = () => held;

export const releasePaymentReturn = () => {
  held = undefined;
};
