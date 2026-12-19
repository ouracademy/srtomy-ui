"use client";

import React from "react";
import { useGetOrganizationsByIdBilling } from "@/app/(api)/generated";
import Loading from "@/app/(components)/Loading";
import { NotFoundMessage } from "@/app/(components)/NotFoundMessage";
import { ResourceError } from "@/app/(components)/ResourceError";
import type { RouteProps } from "@/app/(components)/routeParams";
import { useFlag } from "@/app/portal/flags/FlagsProvider";
import { BillingView } from "./BillingView";

// «Plan y pagos»: behind the flag of plans and payments. With it off the
// route does not exist for the person and srtomy-api answers 404 anyway.
export default function BillingPage(props: RouteProps<"nodeId">) {
  const { nodeId } = React.use(props.params);
  const on = useFlag("release_plans_and_payments");
  const { data, error, isLoading } = useGetOrganizationsByIdBilling(nodeId, {
    swr: { enabled: on },
  });

  if (!on) return <NotFoundMessage />;
  if (isLoading) return <Loading />;
  if (!data) return <ResourceError error={error} />;
  return <BillingView billing={data} />;
}
