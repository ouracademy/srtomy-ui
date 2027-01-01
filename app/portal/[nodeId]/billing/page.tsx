"use client";

import React from "react";
import { useGetOrganizationsByIdBilling } from "@/app/(api)/generated";
import Loading from "@/app/(components)/Loading";
import { NotFoundMessage } from "@/app/(components)/NotFoundMessage";
import { ResourceError } from "@/app/(components)/ResourceError";
import type { RouteProps } from "@/app/(components)/routeParams";
import { usePermissions } from "@/app/(hooks)/usePermissions";
import { useFlag } from "@/app/portal/flags/FlagsProvider";
import { BillingView } from "./BillingView";
import { DiscountDialog } from "./DiscountDialog";
import { PaymentNotice } from "./PaymentNotice";
import { useCheckout } from "./useCheckout";
import { useCheckoutReturn } from "./useCheckoutReturn";

// «Plan y pagos»: behind the flag of plans and payments. With it off the
// route does not exist for the person and srtomy-api answers 404 anyway.
export default function BillingPage(props: RouteProps<"nodeId">) {
  const { nodeId } = React.use(props.params);
  const on = useFlag("release_plans_and_payments");
  const { data, error, isLoading, mutate } = useGetOrganizationsByIdBilling(
    nodeId,
    { swr: { enabled: on } },
  );
  // Who pays is asked about the church, whatever node is open.
  const churchId = on ? data?.churchId : undefined;
  const canPay = usePermissions(churchId).can("billing.manage");
  const checkout = useCheckout(churchId ?? "");
  const returned = useCheckoutReturn({
    churchId,
    canPay,
    // The answer of the sync is the plan, already up to date.
    onSynced: (billing) => void mutate(billing, { revalidate: false }),
  });

  if (!on) return <NotFoundMessage />;
  if (isLoading) return <Loading />;
  if (!data) return <ResourceError error={error} />;
  return (
    <>
      <BillingView
        billing={data}
        payment={
          canPay ? { paying: checkout.paying, onPay: checkout.pay } : undefined
        }
        notice={
          returned.notice && (
            <PaymentNotice
              notice={returned.notice}
              plans={data.plans}
              checking={returned.checking}
              onCheckAgain={returned.checkAgain}
            />
          )
        }
      />
      <DiscountDialog
        billing={data}
        confirmation={checkout.confirmation}
        onConfirm={checkout.confirm}
        onCancel={checkout.cancel}
      />
    </>
  );
}
