import { useSearchParams } from "next/navigation";
import React from "react";
import useSWR from "swr";
import {
  getOrganizationsByIdBillingInvoices,
  postOrganizationsByIdBillingSync,
} from "@/app/(api)/generated";
import type {
  BillingResponse,
  InvoiceResponse,
} from "@/app/(api)/generated/aPIOvejafiel.schemas";
import { releasePaymentReturn } from "@/app/paymentReturn";
import { forgetPendingPayment, readPendingPayment } from "./pendingPayment";

export type ReturnNotice =
  | { kind: "checking" | "pending" | "unpaid" | "closed" | "failed" }
  | { kind: "paid"; invoice: InvoiceResponse };

type Returned = "completado" | "cancelado";

const asReturned = (pago: string | null): Returned | undefined =>
  pago === "completado" || pago === "cancelado" ? pago : undefined;

// What the API says of the payment the person left to make. The address only
// starts the question: the answer comes from the state of that payment.
const noticeOf = (
  invoice: InvoiceResponse | undefined,
  returned: Returned,
): ReturnNotice | null => {
  // Nothing saved (an address typed by hand, another browser): no payment to
  // speak of, only what the address says about having cancelled.
  if (!invoice) return returned === "cancelado" ? { kind: "unpaid" } : null;
  if (invoice.status === "PAID") return { kind: "paid", invoice };
  if (invoice.status === "PENDING") {
    return { kind: returned === "completado" ? "pending" : "unpaid" };
  }
  return { kind: "closed" };
};

// Coming back from the checkout: confirms the pending payments once and
// refreshes the plan with the answer. Once the payment is settled, `pago` leaves
// the address so a reload does not repeat the notice; while it is pending or
// could not be read, it stays so a reload asks again.
export const useCheckoutReturn = ({
  churchId,
  canPay,
  onSynced,
}: Readonly<{
  churchId: string | undefined;
  canPay: boolean;
  onSynced: (billing: BillingResponse) => void;
}>) => {
  const pago = useSearchParams().get("pago");
  const [returned] = React.useState(() => asReturned(pago));
  const active = Boolean(returned && churchId && canPay);

  // The portal got here: nothing left to bring the person to.
  React.useEffect(releasePaymentReturn, []);
  // The payment asked about, kept for when SWR reads again.
  const asked = React.useRef<string>(undefined);

  // SWR asks once, also when React mounts the screen twice.
  const { data, error, isValidating, mutate } = useSWR(
    active ? ["billing-return", churchId, returned] : null,
    async () => {
      const church = churchId as string;
      onSynced(await postOrganizationsByIdBillingSync(church));
      const id = asked.current ?? readPendingPayment(church);
      asked.current = id;
      const invoices = id
        ? await getOrganizationsByIdBillingInvoices(church)
        : [];
      const invoice = invoices.find((each) => each.id === id);
      if (invoice?.status !== "PENDING") forgetPendingPayment(church);
      return noticeOf(invoice, returned as Returned);
    },
    {
      // The notice says it failed: no toast of the portal on top.
      onError: () => undefined,
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      shouldRetryOnError: false,
    },
  );

  const settled = !error && data !== undefined && data?.kind !== "pending";
  React.useEffect(() => {
    if (!settled) return;
    const url = new URL(globalThis.location.href);
    url.searchParams.delete("pago");
    globalThis.history.replaceState(null, "", url);
  }, [settled]);

  let notice: ReturnNotice | null = null;
  if (active) {
    if (error) notice = { kind: "failed" };
    else notice = data === undefined ? { kind: "checking" } : data;
  }
  return { notice, checking: isValidating, checkAgain: () => void mutate() };
};
