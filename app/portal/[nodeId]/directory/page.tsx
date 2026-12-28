"use client";

import { Box } from "@mui/material";
import React from "react";
import { useGetMeOrganizations } from "@/app/(api)/generated";
import { ChurchDirectory } from "@/app/(components)/directory/ChurchDirectory";
import Loading from "@/app/(components)/Loading";
import { PageHeader } from "@/app/(components)/PageHeader";
import { churchOf, withIds } from "@/app/(components)/organizationTree";
import type { RouteProps } from "@/app/(components)/routeParams";

// Directory of the church of the current node: what each group, ministry and
// location is, when it meets and who leads it. The people of a node show up
// when its visibility lets this user see them.
export default function DirectoryPage(props: Readonly<RouteProps<"nodeId">>) {
  const { nodeId } = React.use(props.params);
  const { data: mine } = useGetMeOrganizations();
  const church = churchOf(withIds(mine), nodeId);

  if (!church) return <Loading />;

  return (
    <Box>
      <PageHeader
        title="Directorio"
        subtitle={`Las sedes, grupos y ministerios de ${church.name}, con su equipo y sus personas. Cada uno decide quién ve su lista de personas.`}
      />
      <ChurchDirectory churchId={church.id} />
    </Box>
  );
}
