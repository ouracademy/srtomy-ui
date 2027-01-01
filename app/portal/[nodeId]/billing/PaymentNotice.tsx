import { Alert, Button } from "@mui/material";
import type { BillingResponse } from "@/app/(api)/generated/aPIOvejafiel.schemas";
import { paidText } from "./billingFormat";
import type { ReturnNotice } from "./useCheckoutReturn";

const TEXTS = {
  checking: "Estamos revisando tu pago…",
  pending: "Estamos confirmando tu pago.",
  unpaid: "No se cobró nada y tu plan no cambió.",
  closed:
    "El pago no se completó y tu plan no cambió. Puedes intentarlo de nuevo.",
  failed: "No pudimos revisar tu pago.",
};

const SEVERITIES = {
  checking: "info",
  pending: "info",
  unpaid: "info",
  paid: "success",
  closed: "warning",
  failed: "warning",
} as const;

// What the person is told on coming back from the checkout.
export const PaymentNotice = ({
  notice,
  plans,
  checking,
  onCheckAgain,
}: Readonly<{
  notice: ReturnNotice;
  plans: BillingResponse["plans"];
  checking: boolean;
  onCheckAgain: () => void;
}>) => (
  // It answers what the person just did: a status, not an alert that interrupts.
  <Alert
    role="status"
    severity={SEVERITIES[notice.kind]}
    action={
      (notice.kind === "pending" || notice.kind === "failed") && (
        <Button color="inherit" loading={checking} onClick={onCheckAgain}>
          Revisar de nuevo
        </Button>
      )
    }
  >
    {notice.kind === "paid"
      ? paidText(
          notice.invoice,
          plans?.find(({ plan }) => plan === notice.invoice.plan)?.name,
        )
      : TEXTS[notice.kind]}
  </Alert>
);
