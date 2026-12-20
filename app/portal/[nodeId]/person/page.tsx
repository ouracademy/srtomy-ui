"use client";

import React from "react";
import { PeopleLayout } from "./PeopleLayout";
import { PersonTable } from "./PersonTable";
import type { RouteProps } from "@/app/(components)/routeParams";

export default function PersonListPage(props: Readonly<RouteProps<"nodeId">>) {
  const params = React.use(props.params);
  const { nodeId } = params;

  return (
    <PeopleLayout nodeId={nodeId}>
      <PersonTable nodeId={nodeId} />
    </PeopleLayout>
  );
}
