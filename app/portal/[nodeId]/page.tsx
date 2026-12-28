"use client";

import React from "react";
import { GrowthDashboard } from "./dashboard/GrowthDashboard";
import { HomeToday } from "./dashboard/HomeToday";
import type { RouteProps } from "@/app/(components)/routeParams";

// What today asks of whoever runs this node, and how its people (and those of
// the groups under it) are doing.
export default function PortalHome(props: Readonly<RouteProps<"nodeId">>) {
  const { nodeId } = React.use(props.params);
  return (
    <>
      <HomeToday nodeId={nodeId} />
      <GrowthDashboard nodeId={nodeId} />
    </>
  );
}
