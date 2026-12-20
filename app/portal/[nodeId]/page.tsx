"use client";

import React from "react";
import { GrowthDashboard } from "./dashboard/GrowthDashboard";
import type { RouteProps } from "@/app/(components)/routeParams";

// How the people of this node (and of the groups under it) are doing.
export default function PortalHome(props: Readonly<RouteProps<"nodeId">>) {
  const { nodeId } = React.use(props.params);
  return <GrowthDashboard nodeId={nodeId} />;
}
