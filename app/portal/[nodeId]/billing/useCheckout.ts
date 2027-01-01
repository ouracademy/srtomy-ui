import React from "react";
import { usePostOrganizationsByIdBillingCheckout } from "@/app/(api)/generated";
import type { CheckoutResponse } from "@/app/(api)/generated/aPIOvejafiel.schemas";
import { apiErrorMessage } from "@/app/(components)/apiErrorMessage";
import { SnackbarContext } from "@/app/(components)/SnackbarContext";
import { isSafeCheckoutUrl } from "./checkoutUrl";
import { savePendingPayment } from "./pendingPayment";
import type { PayChoice } from "./planActions";

const failed = "No se pudo crear el pago";

export type Confirmation = Readonly<{ checkout: CheckoutResponse }>;

// Creating a payment and leaving for the checkout. `paying` is the button that
// was touched, from the touch until the browser leaves: it blocks the others.
export const useCheckout = (churchId: string) => {
  const alert = React.useContext(SnackbarContext);
  // The failure has its own message here: no toast of the portal on top.
  const { trigger } = usePostOrganizationsByIdBillingCheckout(churchId, {
    swr: { onError: () => undefined },
  });
  const [paying, setPaying] = React.useState<PayChoice>();
  const [confirmation, setConfirmation] = React.useState<Confirmation>();

  // False once the person went to another screen: a late answer stays there.
  const onScreen = React.useRef(true);
  React.useEffect(() => {
    onScreen.current = true;
    return () => {
      onScreen.current = false;
    };
  }, []);

  // A blocked button loses the focus: give it back once it can be used again.
  const touched = React.useRef<HTMLElement>(null);
  React.useEffect(() => {
    if (paying) return;
    // Not if the person already moved the focus somewhere else.
    if (document.activeElement === document.body) touched.current?.focus();
    touched.current = null;
  }, [paying]);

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
      touched.current = document.activeElement as HTMLElement | null;
      setPaying(choice);
      try {
        const checkout = await trigger(choice);
        if (!onScreen.current) return;
        // A discount is shown before leaving.
        if (checkout.discount) setConfirmation({ checkout });
        else leave(checkout);
      } catch (error) {
        if (!onScreen.current) return;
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
