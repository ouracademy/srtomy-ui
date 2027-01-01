// The payment the person left to make, kept in the tab to ask about it when they
// come back. An id, no personal data. Storage can be blocked: then the screen
// only shows the plan.
const key = (churchId: string) => `billing-checkout:${churchId}`;

export const savePendingPayment = (churchId: string, invoiceId: string) => {
  try {
    sessionStorage.setItem(key(churchId), invoiceId);
  } catch {
    // Paying does not depend on it.
  }
};

export const readPendingPayment = (churchId: string): string | undefined => {
  try {
    return sessionStorage.getItem(key(churchId)) ?? undefined;
  } catch {
    return undefined;
  }
};

export const forgetPendingPayment = (churchId: string) => {
  try {
    sessionStorage.removeItem(key(churchId));
  } catch {
    // Nothing was kept.
  }
};
