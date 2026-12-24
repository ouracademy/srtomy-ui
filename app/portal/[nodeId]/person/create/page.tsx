"use client";

import {
  postOrganizationsByIdPositions,
  postPeople,
} from "@/app/(api)/generated";
import { resolvePositionIds } from "../positionSelection";
import { useRouter } from "next/navigation";
import {
  PersonForm,
  toPersonPayload,
} from "@/app/portal/[nodeId]/person/PersonForm";
import React from "react";
import { Box } from "@mui/material";
import { SnackbarContext } from "@/app/(components)/SnackbarContext";
import { returnToFrom } from "@/app/returnTo";
import { useIsShownByPlanDialog } from "@/app/portal/useIsShownByPlanDialog";
import { withPersonParam } from "./withPersonParam";
import type { RouteProps } from "@/app/(components)/routeParams";

export default function CreatePerson(props: Readonly<RouteProps<"nodeId">>) {
  const router = useRouter();
  const alert = React.useContext(SnackbarContext);
  const isShownByPlanDialog = useIsShownByPlanDialog();
  const params = React.use(props.params);
  const { nodeId } = params;

  return (
    <Box sx={{ maxWidth: 800, mx: "auto" }}>
      <PersonForm
        initialValues={{
          firstName: "",
          lastName: "",
          phoneNumber: "+51",
          email: "",
          memberState: "VISITOR",
          positions: [],
        }}
        submit={async (data) => {
          const positionIds = await resolvePositionIds(data.positions, (name) =>
            postOrganizationsByIdPositions(nodeId, { name }),
          );
          const personId = await postPeople(
            toPersonPayload(data, nodeId, positionIds),
          ).catch((error: unknown) => {
            if (isShownByPlanDialog(error)) return undefined;
            throw error;
          });
          if (personId === undefined) return;
          alert.showMessage("Guardado exitosamente");
          // `?next=` sends the user back to what asked for the person (the
          // invitation dialog), with the new person in `persona`.
          const next = new URLSearchParams(globalThis.location.search).get(
            "next",
          );
          router.push(
            next
              ? withPersonParam(
                  returnToFrom({ returnTo: next }, `/portal/${nodeId}/person`),
                  personId,
                )
              : `/portal/${nodeId}/person`,
          );
        }}
        nodeId={nodeId}
        suggestMatches
      />
    </Box>
  );
}
