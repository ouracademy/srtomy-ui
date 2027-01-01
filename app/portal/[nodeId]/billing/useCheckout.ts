import React from "react";
import { usePostOrganizationsByIdBillingCheckout } from "@/app/(api)/generated";
import type { CheckoutResponse } from "@/app/(api)/generated/aPIOvejafiel.schemas";
import { apiErrorMessage } from "@/app/(components)/apiErrorMessage";
import { SnackbarContext } from "@/app/(components)/SnackbarContext";
import { isSafeCheckoutUrl } from "./checkoutUrl";
import { savePendingPayment } from "./pendingPayment";
import type { PayChoice } from "./planActions";

const failed = "No se pudo crear el pago";

export type Confirmation = Readonly<{
  choice: PayChoice;
  checkout: CheckoutResponse;
}>;

// Creating a payment and leaving for the checkout. `paying` is the button that
// was touched, from the touch until the browser leaves: it blocks the others.
export const useCheckout = (churchId: string) => {
  const alert = React.useContext(SnackbarContext);
  const { trigger } = usePostOrganizationsByIdBillingCheckout(churchId);
  const [paying, setPaying] = React.useState<PayChoice>();
  const [confirmation, setConfirmation] = React.useState<Confirmation>();

  // Coming back with «Atrás» can restore the page as it was left, blocked.
  React.useEffect(() => {
    const unblock = (event: PageTransitionEvent) => {
      if (event.persisted) setPaying(undefined);
    };
    globalThis.addEventListener("pageshow", unblock);
    return () => globalThis.removeEventListener("pageshow", unblock);
  }, []);

  const leave = ({ checkoutUrl, invoiceId }: CheckoutResponse) => {
    const { location } = globalThis;
    if (!checkoutUrl || !isSafeCheckoutUrl(checkoutUrl, location.origin)) {
      setPaying(undefined);
      alert.showMessage(failed);
      return;
    }
    if (invoiceId) savePendingPayment(churchId, invoiceId);
    location.assign(checkoutUrl);
  };

  return {
    paying,
    confirmation,
    pay: async (choice: PayChoice) => {
      setPaying(choice);
      try {
        const checkout = await trigger(choice);
        // A discount is shown before leaving.
        if (checkout.discount) setConfirmation({ choice, checkout });
        else leave(checkout);
      } catch (error) {
        setPaying(undefined);
        alert.showMessage(apiErrorMessage(error, failed));
      }
    },
    confirm: () => {
      if (!confirmation) return;
      setConfirmation(undefined);
      leave(confirmation.checkout);
    },
    cancel: () => {
      setConfirmation(undefined);
      setPaying(undefined);
    },
  };
};
